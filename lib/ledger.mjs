import {cities} from "./cities.mjs"
function id(value) {
  if (!/^[1-9]\d{0,9}$/.test(String(value)) || Number(value) > 2147483647)
    throw new Error('Invalid ID')
  return Number(value)
}

function fields({name, amount}) {
  if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
      typeof amount !== 'string' || !/^\d{1,10}(\.\d{1,2})?$/.test(amount) || Number(amount) <= 0)
    throw new Error('Invalid name or amount')
  return [name.trim(), amount]
}

export function ledger(db, owner) {
  if (!owner) throw new Error('Sign in required')
  async function rows(sql, ...args) {
    return (await db.query(sql, [owner, ...args])).rows
  }
  async function write(...args) {
    const result = await rows(...args)
    if (!result.length) throw new Error('Record unavailable')
    return result
  }
  // Snapshot the original budget name even if the entire budget is removed.
  const archive = `WITH expired AS (
    DELETE FROM personal_expense_undo WHERE owner_id=$1 AND removed_at<=now()-interval '720 hours'
  ), removed AS (
    DELETE FROM expenses e USING budgets b WHERE e."budgetId"=b.id AND b."createdBy"=$1
      AND `
  const snapshot = ` RETURNING e.id,e."budgetId",b.name AS budget,e.name,e.amount,e."createdAt",e.paisa_category
  ), archived AS (
    INSERT INTO personal_expense_undo(owner_id,expense_id,budget_id,budget_name,purpose,amount,created_at,paisa_category)
    SELECT $1,id,"budgetId",budget,name,amount,"createdAt",paisa_category FROM removed RETURNING expense_id AS id
  ) `
  return {
    budgets(key) {
      return rows(`SELECT b.id,b.name,b.amount,b."Icon" AS icon,
        coalesce(sum(e.amount),0)::float8 AS "totalSpend", count(e.id)::int AS "totalItem"
        FROM budgets b LEFT JOIN expenses e ON e."budgetId"=b.id
        WHERE b."createdBy"=$1 AND ($2::int IS NULL OR b.id=$2)
        GROUP BY b.id ORDER BY b.id DESC`, key === undefined ? null : id(key))
    },
    expenses(key) {
      return rows(`SELECT e.*, b.name AS category,
        ARRAY(SELECT s.circle_id FROM shared_expenses s WHERE s.source_expense_id=e.id AND s.author=$1) AS shared FROM expenses e JOIN budgets b ON b.id=e."budgetId"
        WHERE b."createdBy"=$1 AND ($2::int IS NULL OR b.id=$2)
        ORDER BY e."createdAt" DESC,e.id DESC`, key === undefined ? null : id(key))
    },
    async incomeEntries() {
      const [entry] = await rows('SELECT data FROM mobile_ledgers WHERE owner_id=$1')
      const records = entry?.data?.records
      return Array.isArray(records) ? records.flatMap(record =>
        record?.mode === 0 && record.book === 0 && record.payer === 'You' &&
        Number.isSafeInteger(record.cost) && record.cost > 0 &&
        typeof record.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(record.date)
          ? [{day:record.date, paise:record.cost, category:'Income'}] : []) : []
    },
    saveBudget(data, key) {
      if (typeof data.icon !== 'string' || data.icon.length > 40) throw new Error('Invalid icon')
      const args = [...fields(data), data.icon]
      return key === undefined
        ? write('INSERT INTO budgets ("createdBy",name,amount,"Icon") VALUES ($1,$2,$3,$4) RETURNING id', ...args)
        : write('UPDATE budgets SET name=$2,amount=$3,"Icon"=$4 WHERE "createdBy"=$1 AND id=$5 RETURNING id', ...args, id(key))
    },
    removeBudget(key) {
      return write(archive+'b.id=$2'+snapshot+
        'DELETE FROM budgets WHERE "createdBy"=$1 AND id=$2 RETURNING id',id(key))
    },
    setCity(group,city) {
      if(city!==null && (typeof city!=='string'||!Object.hasOwn(cities,city)))throw Error('Invalid city')
      return write('UPDATE circle_members SET city=$3 WHERE member_id=$1 AND circle_id=$2 RETURNING city',id(group),city)
    },
    globe(group) {
      return rows(`SELECT m.city,m.nickname,m.member_id=$1 AS mine,coalesce(sum(s.amount),0) AS spent
        FROM circle_members m LEFT JOIN shared_expenses s ON s.circle_id=m.circle_id AND s.author=m.member_id
        WHERE m.circle_id=$2 AND m.city IS NOT NULL AND EXISTS (
          SELECT FROM circle_members WHERE circle_id=$2 AND member_id=$1)
        GROUP BY m.circle_id,m.member_id ORDER BY m.city,m.nickname`,id(group))
    },
    groupTotals() {
      return rows(`SELECT c.id,c.title,coalesce(sum(s.amount),0) AS total,
        coalesce(sum(s.amount) FILTER (WHERE s.author=$1),0) AS mine
        FROM circles c JOIN circle_members m ON m.circle_id=c.id AND m.member_id=$1
        LEFT JOIN shared_expenses s ON s.circle_id=c.id AND s.review->>'splitType' IS DISTINCT FROM 'settlement' GROUP BY c.id ORDER BY c.id DESC`)
    },
    destinations() {
      return rows(`SELECT c.id,c.title FROM circles c JOIN circle_members m ON c.id=m.circle_id
        WHERE m.member_id=$1 ORDER BY c.title,c.id`)
    },
    addExpense(key, data, group = null, createdAt = new Date().toISOString()) {
      return write(`WITH member AS (
          SELECT circle_id,nickname FROM circle_members WHERE member_id=$1 AND circle_id=$6::int
        ), saved AS (
          INSERT INTO expenses ("budgetId",name,amount,"createdAt")
          SELECT id,$3,$4::numeric,$5 FROM budgets WHERE "createdBy"=$1 AND id=$2
            AND ($6 IS NULL OR EXISTS (SELECT FROM member))
          RETURNING id,name,amount
        ), posted AS (
          INSERT INTO shared_expenses(circle_id,author,nickname,purpose,amount,source_expense_id)
          SELECT circle_id,$1,nickname,name,amount,id FROM saved CROSS JOIN member
        ) SELECT id FROM saved`, id(key), ...fields(data), createdAt, group === null ? null : id(group))
    },
    shareExpense(key, group) {
      return write(`INSERT INTO shared_expenses(circle_id,author,nickname,purpose,amount,source_expense_id)
        SELECT m.circle_id,$1,m.nickname,e.name,e.amount,e.id FROM expenses e
        JOIN budgets b ON b.id=e."budgetId" AND b."createdBy"=$1
        JOIN circle_members m ON m.member_id=$1 AND m.circle_id=$3
        WHERE e.id=$2 ON CONFLICT (source_expense_id,circle_id) DO NOTHING RETURNING id`,
        id(key),id(group))
    },
    removeExpense(key) {
      return write(archive+'e.id=$2'+snapshot+'SELECT id FROM archived',id(key))
    },
    personalBin(){
      return rows(`SELECT u.token,u.expense_id AS expense,u.purpose,u.amount,u.created_at,b.id,
        coalesce(b.name,u.budget_name) AS title,true AS personal,
        to_char(u.removed_at AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD HH24:MI') AS deleted
        FROM personal_expense_undo u LEFT JOIN budgets b ON b.id=u.budget_id AND b."createdBy"=$1
        WHERE u.owner_id=$1 AND u.removed_at>now()-interval '720 hours'
        ORDER BY u.removed_at DESC,u.expense_id DESC`)
    },
    restorePersonal(token,budget){
      return write(`WITH picked AS (
        DELETE FROM personal_expense_undo u USING budgets b
        WHERE u.owner_id=$1 AND u.token=$2::uuid AND u.removed_at>now()-interval '720 hours'
          AND b.id=$3 AND b."createdBy"=$1
          AND (u.budget_id=b.id OR NOT EXISTS(SELECT FROM budgets WHERE id=u.budget_id))
        RETURNING u.*
      ) INSERT INTO expenses(id,"budgetId",name,amount,"createdAt",paisa_category)
        SELECT expense_id,$3,purpose,amount,created_at,paisa_category FROM picked RETURNING id`,token,id(budget))
    },
    purgePersonal(token){
      return write(`DELETE FROM personal_expense_undo WHERE owner_id=$1 AND token=$2::uuid
        AND removed_at>now()-interval '720 hours' RETURNING expense_id`,token)
    }
  }
}

function label(value, limit) {
  if (typeof value !== 'string' || !value.trim() || value.length > limit) throw new Error('Invalid label')
  return value.trim()
}

export function circles(db, user) {
  if (!user) throw new Error('Sign in required')
  async function query(sql, ...args) {
    return (await db.query(sql,[user,...args])).rows
  }
  async function change(sql,...args) {
    const [row] = await query(sql,...args)
    if (!row) throw new Error('Unavailable')
    return row
  }
  return {
    list() {
      return query(`SELECT c.id,title,owner_id=$1 AS creator,
        CASE WHEN owner_id=$1 AND expires>now() THEN invite END AS code
        FROM circles c JOIN circle_members m ON m.circle_id=c.id
        WHERE m.member_id=$1 ORDER BY c.id DESC`)
    },
    create(title,nick) {
      return change(`WITH created AS (
        INSERT INTO circles(owner_id,title) VALUES ($1,$2) RETURNING id)
        INSERT INTO circle_members SELECT id,$1,$3 FROM created RETURNING circle_id`,
        label(title,60),label(nick,40))
    },
    invite(group) {
      return change(`UPDATE circles SET invite=gen_random_uuid(),expires=now()+interval '24 hours'
        WHERE owner_id=$1 AND id=$2 RETURNING invite`,id(group))
    },
    join(code,nick) {
      return change(`WITH accepted AS (
        UPDATE circles SET invite=NULL,expires=NULL WHERE invite=$2::uuid AND expires>now()
        AND owner_id<>$1 RETURNING id)
        INSERT INTO circle_members SELECT id,$1,$3 FROM accepted RETURNING circle_id`,
        label(code,36),label(nick,40))
    },
    members(group) {
      return query(`SELECT m.member_id,m.nickname,m.member_id=$1 AS me FROM circle_members m
        JOIN circle_members viewer USING(circle_id) WHERE viewer.member_id=$1 AND m.circle_id=$2
        ORDER BY m.nickname`,id(group))
    },
    activity() {
      return query(`SELECT c.id,c.title,
        (SELECT count(*)::int FROM circle_members m WHERE m.circle_id=c.id) AS members,
        stats.total, stats.latest, stats.revision,
        COALESCE((SELECT json_agg(item ORDER BY item.id DESC) FROM (
          SELECT e.id,e.nickname,e.purpose,e.amount::text AS amount
          FROM shared_expenses e WHERE e.circle_id=c.id AND e.author<>$1
          ORDER BY e.id DESC LIMIT 20
        ) item),'[]'::json) AS events
        FROM circle_members viewer JOIN circles c ON viewer.circle_id=c.id
        CROSS JOIN LATERAL (
          SELECT count(*)::int AS total,max(id) AS latest, max(xmin::text::bigint) AS revision FROM shared_expenses WHERE circle_id=c.id
        ) stats WHERE viewer.member_id=$1 ORDER BY c.id`)
    },
    feed(group) {
      return query(`SELECT e.*,author=$1 AS mine FROM shared_expenses e
        JOIN circle_members viewer USING(circle_id) WHERE viewer.member_id=$1 AND e.circle_id=$2
        ORDER BY posted DESC,e.id DESC`,id(group))
    },
    share(group,data) {
      return change(`INSERT INTO shared_expenses(circle_id,author,nickname,purpose,amount)
        SELECT circle_id,member_id,nickname,$3,$4::numeric FROM circle_members
        WHERE member_id=$1 AND circle_id=$2 RETURNING id`,id(group),...fields(data))
    },
    unshare(group,key,version=null) {
      return change(`WITH expired AS (
        DELETE FROM group_expense_undo WHERE author=$1 AND removed_at<=now()-interval '720 hours'
      ), removed AS (
        DELETE FROM shared_expenses e WHERE e.author=$1 AND e.circle_id=$2 AND e.id=$3
          AND ($4::text IS NULL OR e.xmin::text=$4)
          AND EXISTS(SELECT FROM circle_members m WHERE m.circle_id=$2 AND m.member_id=$1)
        RETURNING *
      )
      INSERT INTO group_expense_undo(circle_id,author,expense_id,nickname,purpose,amount,posted,review,source_expense_id,paisa_category)
        SELECT circle_id,author,id,nickname,purpose,amount,posted,review,source_expense_id,paisa_category FROM removed
      RETURNING expense_id AS id`,id(group),id(key),version)
    },
    undoOptions(){
      return query(`SELECT u.circle_id AS id,c.title,u.expense_id AS expense,u.token,
       u.purpose,u.amount,coalesce(u.review->>'date',to_char(u.posted AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD')) AS day,
       u.review->'splits' AS splits,to_char(u.removed_at AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD HH24:MI') AS deleted
       FROM group_expense_undo u JOIN circles c ON c.id=u.circle_id
       JOIN circle_members m ON m.circle_id=u.circle_id AND m.member_id=u.author
       WHERE u.author=$1 AND u.removed_at>now()-interval '720 hours'
       ORDER BY u.removed_at DESC,u.expense_id DESC`)
    },
    purge(group,token){
      return change(`DELETE FROM group_expense_undo u
        WHERE u.author=$1 AND u.circle_id=$2 AND u.token=$3::uuid
        AND u.removed_at>now()-interval '720 hours'
        AND EXISTS(SELECT FROM circle_members m WHERE m.circle_id=$2 AND m.member_id=$1)
        RETURNING expense_id`,id(group),token)
    },
    restore(group,token){
      // Consume the exact reviewed deletion and restore it in one statement.
      // Any insert conflict rolls the removal back, including repeated shares.
      return change(`WITH picked AS (
        DELETE FROM group_expense_undo u WHERE u.author=$1 AND u.circle_id=$2 AND u.token=$3::uuid
        AND u.removed_at>now()-interval '720 hours'
        AND EXISTS(SELECT FROM circle_members m WHERE m.circle_id=$2 AND m.member_id=$1)
        AND (u.source_expense_id IS NULL OR EXISTS(
          SELECT FROM expenses e JOIN budgets b ON b.id=e."budgetId"
          WHERE e.id=u.source_expense_id AND b."createdBy"=$1 AND e.amount=u.amount AND e.name=u.purpose
          FOR SHARE OF e,b))
        AND NOT EXISTS(
          SELECT FROM jsonb_array_elements(coalesce(u.review->'paidBy','[]') || coalesce(u.review->'splits','[]')) x
          WHERE NOT EXISTS(SELECT FROM circle_members p WHERE p.circle_id=$2
            AND p.member_id=x->>'memberId' AND p.nickname=x->>'member' FOR SHARE))
        RETURNING *
      ) INSERT INTO shared_expenses(id,circle_id,author,nickname,purpose,amount,posted,review,source_expense_id,paisa_category)
        SELECT expense_id,circle_id,author,nickname,purpose,amount,posted,review,source_expense_id,paisa_category FROM picked
        RETURNING id`,id(group),token)
    },
    deleteGroup(group,confirmation) {
      return change(`WITH owned AS (
          SELECT id FROM circles WHERE owner_id=$1 AND id=$2 AND title=$3 FOR UPDATE
        ), cleared AS (
          DELETE FROM shared_expenses WHERE circle_id IN (SELECT id FROM owned)
        ), detached AS (
          DELETE FROM circle_members WHERE circle_id IN (SELECT id FROM owned)
        )
        DELETE FROM circles WHERE id IN (SELECT id FROM owned) RETURNING id`,
        id(group),label(confirmation,60))
    },
    remove(group,member) {
      return change(`DELETE FROM circle_members m USING circles c
        WHERE c.id=m.circle_id AND c.id=$2 AND c.owner_id=$1 AND m.member_id=$3 AND m.member_id<>$1
        RETURNING m.circle_id`,id(group),member)
    }
  }
}

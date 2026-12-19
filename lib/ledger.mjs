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
  return {
    budgets(key) {
      return rows(`SELECT b.id,b.name,b.amount,b."Icon" AS icon,
        coalesce(sum(e.amount),0)::float8 AS "totalSpend", count(e.id)::int AS "totalItem"
        FROM budgets b LEFT JOIN expenses e ON e."budgetId"=b.id
        WHERE b."createdBy"=$1 AND ($2::int IS NULL OR b.id=$2)
        GROUP BY b.id ORDER BY b.id DESC`, key === undefined ? null : id(key))
    },
    expenses(key) {
      return rows(`SELECT e.*, b.name AS category FROM expenses e JOIN budgets b ON b.id=e."budgetId"
        WHERE b."createdBy"=$1 AND ($2::int IS NULL OR b.id=$2)
        ORDER BY e."createdAt" DESC,e.id DESC`, key === undefined ? null : id(key))
    },
    saveBudget(data, key) {
      if (typeof data.icon !== 'string' || data.icon.length > 40) throw new Error('Invalid icon')
      const args = [...fields(data), data.icon]
      return key === undefined
        ? write('INSERT INTO budgets ("createdBy",name,amount,"Icon") VALUES ($1,$2,$3,$4) RETURNING id', ...args)
        : write('UPDATE budgets SET name=$2,amount=$3,"Icon"=$4 WHERE "createdBy"=$1 AND id=$5 RETURNING id', ...args, id(key))
    },
    removeBudget(key) {
      return write(`WITH removed AS (
        DELETE FROM expenses WHERE "budgetId" IN (SELECT id FROM budgets WHERE "createdBy"=$1 AND id=$2)
      ) DELETE FROM budgets WHERE "createdBy"=$1 AND id=$2 RETURNING id`, id(key))
    },
    addExpense(key, data) {
      return write(`INSERT INTO expenses ("budgetId",name,amount,"createdAt")
        SELECT id,$3,$4::numeric,$5 FROM budgets WHERE "createdBy"=$1 AND id=$2 RETURNING id`,
        id(key), ...fields(data), new Date().toISOString())
    },
    removeExpense(key) {
      return write(`DELETE FROM expenses e USING budgets b WHERE e."budgetId"=b.id
        AND b."createdBy"=$1 AND e.id=$2 RETURNING e.id`, id(key))
    }
  }
}

export function claims(db, {userId, orgId, orgRole}) {
  if (!userId || !orgId) throw new Error('Choose a team')
  const admin = orgRole === 'org:admin'
  return {
    admin,
    async list() {
      return (await db.query(`SELECT * FROM claims WHERE org=$1 AND (author=$2 OR $3::boolean)
        ORDER BY (status='pending') DESC, submitted DESC`, [orgId,userId,admin])).rows
    },
    async submit(data, email) {
      await db.query(`INSERT INTO claims(org,author,email,purpose,amount) VALUES ($1,$2,$3,$4,$5)`,
        [orgId,userId,email,...fields(data)])
    },
    async review(key, status, note) {
      if (!admin || !['approved','rejected'].includes(status) || typeof note !== 'string' ||
          note.length > 300 || (status === 'rejected' && !note.trim())) throw new Error('Invalid decision')
      const result = await db.query(`UPDATE claims SET status=$4, reviewer=$2, decided=now(), note=$5
        WHERE org=$1 AND author<>$2 AND id=$3 AND status='pending' RETURNING id`,
        [orgId,userId,id(key),status,note.trim()])
      if (!result.rows.length) throw new Error('Claim unavailable')
    }
  }
}

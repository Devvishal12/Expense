import {todayIST,validDate} from './expense-review.mjs'

export const budgetTemplates={
 monthly_essentials:[['Groceries',5000],['Transport',2000],['Utilities',3000]],
 group_trip:[['Stay',6000],['Travel',3000],['Food',3000]],
}
export function validBudgetPeriod(start,end){
 return start===undefined&&end===undefined||validDate(start)&&validDate(end)&&start<=end
}
const monthEnd=day=>new Date(Date.UTC(+day.slice(0,4),+day.slice(5,7),0)).toISOString().slice(0,10)
const iso=value=>typeof value==='string'?value.slice(0,10):value?.toISOString().slice(0,10)
export async function budgetPeriodSummary(db,owner,w,today=todayIST()){
 const month=[today.slice(0,7)+'-01',monthEnd(today)]
 let rows
 if(w.id){
  const {rows:[group]}=await db.query(`SELECT p.payload->'limits'->c.id::text AS limit,p.payload->'limitPeriods'->c.id::text AS period
   FROM circles c JOIN circle_members m ON m.circle_id=c.id LEFT JOIN website_paisa p ON p.owner_id=c.owner_id
   WHERE c.id=$2 AND m.member_id=$1`,[owner,w.id])
  if(!group)throw Error('Group unavailable.')
  const [start,end]=group.period?[group.period.start,group.period.end]:month
  const {rows:[{spent}]}=await db.query(`SELECT coalesce(sum(e.amount),0) AS spent FROM shared_expenses e
   JOIN circle_members m ON m.circle_id=e.circle_id AND m.member_id=$1
   WHERE e.circle_id=$2 AND e.review->>'splitType' IS DISTINCT FROM 'settlement'
   AND coalesce(e.review->>'date',to_char(e.posted AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD')) BETWEEN $3 AND $4`,[owner,w.id,start,end])
  rows=[{limit:Number(group.limit??0)/100,spent,start,end}]
 }else{
  ;({rows}=await db.query(`SELECT b.name,b.amount AS limit,coalesce(b.start_date,$2::date)::text AS start,
   coalesce(b.end_date,$3::date)::text AS end,coalesce(sum(e.amount) FILTER (
   WHERE (e."createdAt"::timestamptz AT TIME ZONE 'Asia/Kolkata')::date
    BETWEEN coalesce(b.start_date,$2::date) AND coalesce(b.end_date,$3::date)),0) AS spent
   FROM budgets b LEFT JOIN expenses e ON e."budgetId"=b.id WHERE b."createdBy"=$1 GROUP BY b.id ORDER BY b.id`,[owner,...month]))
 }
 const result={limit:0,spent:0,pace:0,periods:[]}
 for(const row of rows){
  const limit=Math.round(Number(row.limit)*100),spent=Math.round(Number(row.spent)*100)
  const days=today>row.end?0:(Date.parse(row.end)-Date.parse(today<row.start?row.start:today))/86400000+1
  result.limit+=limit;result.spent+=spent
  if(days>0&&limit>0)result.pace+=Math.floor(Math.max(0,limit-spent)/days)
  result.periods.push({name:row.name,start:row.start,end:row.end,limit,spent,days})
 }
 return result
}

export async function writeBudgetPeriod(db,owner,tool,p){
 if(p.group){
  const {rowCount}=await db.query(`SELECT c.id FROM circles c JOIN circle_members m ON m.circle_id=c.id
    WHERE c.id=$2 AND c.owner_id=$1 AND m.member_id=$1 FOR UPDATE OF c FOR SHARE OF m`,[owner,p.group])
  if(!rowCount)throw Error('Group changed or unavailable')
  await db.query('INSERT INTO website_paisa(owner_id) VALUES ($1) ON CONFLICT DO NOTHING',[owner])
  const {rows:[row]}=await db.query('SELECT payload FROM website_paisa WHERE owner_id=$1 FOR UPDATE',[owner])
  const doc=row.payload
  const current=doc.limits?.[p.group]??null
  if(tool==='create_budget'&&current!==null||tool==='update_budget'&&(current===null||current!==p.previous))throw Error('Group budget changed')
  const oldPeriod=doc.limitPeriods?.[p.group]??null
  if(tool==='update_budget'&&(oldPeriod?.start!==p.previousStart||oldPeriod?.end!==p.previousEnd))throw Error('Group budget period changed')
  doc.limits={...doc.limits,[p.group]:Math.round(Number(p.amount)*100)}
  if(p.start)doc.limitPeriods={...doc.limitPeriods,[p.group]:{start:p.start,end:p.end}}
  await db.query('UPDATE website_paisa SET payload=$2,revision=revision+1 WHERE owner_id=$1',[owner,JSON.stringify(doc)])
  return 'Set the group budget.'
 }
 if(tool==='apply_budget_template'||tool==='create_budget'){
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner])
  for(const [title,amount] of p.items||[[p.title,p.amount]]){
   const {rowCount}=await db.query(`INSERT INTO budgets("createdBy",name,amount,"Icon",start_date,end_date)
    SELECT $1::text,$2::text,$3::text,'💰',$4::date,$5::date WHERE NOT EXISTS(SELECT FROM budgets WHERE "createdBy"=$1::text AND lower(trim(name))=lower(trim($2::text)))`,
    [owner,title,String(amount),p.start??null,p.end??null])
   if(!rowCount)throw Error('A budget already uses '+title)
  }
  return tool==='create_budget'?'Created '+p.title+' budget.':'Applied the budget template.'
 }
 const {rows:[current]}=await db.query('SELECT name, amount, start_date, end_date FROM budgets WHERE "createdBy"=$1 AND id=$2 FOR UPDATE',[owner,p.id])
 if(!current||current.name.toLowerCase()!==p.title.toLowerCase()||current.amount!==p.previous||
  iso(current.start_date)!==p.previousStart||iso(current.end_date)!==p.previousEnd)throw Error('Budget changed')
 await db.query(`UPDATE budgets SET amount=$3,start_date=coalesce($4,start_date),end_date=coalesce($5,end_date)
  WHERE "createdBy"=$1 AND id=$2`,[owner,p.id,p.amount,p.start??null,p.end??null])
 return 'Updated '+current.name+' budget.'
}

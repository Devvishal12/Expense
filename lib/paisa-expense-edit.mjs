import {isDeepStrictEqual} from 'node:util'
import {resize,todayIST,validExpense} from './expense-review.mjs'
import {expenseCategories,reviewCategories} from './paisa-workspaces.mjs'

const key=text=>text.normalize('NFKC').trim().toLowerCase()
const dayOf=stamp=>new Date(Number(new Date(stamp))+19800000).toISOString().slice(0,10)
const stampOf=day=>day+'T06:30:00.000Z'
const money=value=>Number(value).toFixed(2)

async function item(db,owner,group,id,lock=false){
 if(group){
  const {rows:[row]}=await db.query(`SELECT e.id,e.purpose AS title,e.amount::text,e.posted AS stamp,e.paisa_category AS category,
   e.review,e.source_expense_id FROM shared_expenses e JOIN circle_members m ON m.circle_id=e.circle_id
   WHERE e.id=$2 AND e.circle_id=$3 AND m.member_id=$1 AND e.author=$1${lock?' FOR UPDATE OF e FOR SHARE OF m':''}`,[owner,id,group])
  return row&&{...row,stamp:new Date(row.stamp).toISOString()}
 }
 const {rows:[row]}=await db.query(`SELECT e.id,e.name AS title,e.amount::text,e."createdAt" AS stamp,e."budgetId" AS budget,
  coalesce(e.paisa_category,b.name) AS category FROM expenses e JOIN budgets b ON b.id=e."budgetId"
  WHERE e.id=$2 AND b."createdBy"=$1${lock?' FOR UPDATE OF e FOR SHARE OF b':''}`,[owner,id])
 return row
}

async function groupMembers(db,group,owner,lock=false){
 const {rows}=await db.query('SELECT member_id,nickname FROM circle_members WHERE circle_id=$1 ORDER BY member_id'+(lock?' FOR SHARE':''),[group])
 if(!rows.some(m=>m.member_id===owner))throw Error('Group membership is no longer available.')
 return rows
}

export async function prepareExpenseEdit(db,owner,source,destination,args){
 const row=await item(db,owner,source.id,args.id)
 if(!row||row.review?.splitType==='settlement')throw Error('This owned expense is unavailable for editing.')
 const move=source.id!==destination.id
 if(!move&&!args.title&&!args.amount&&!args.category&&!args.expense_date&&!args.destination_budget&&!args.paid_by&&!args.members&&!args.split_type)throw Error('Tell me what to change.')
 let links=[]
 if(!source.id){
  ;({rows:links}=await db.query('SELECT id,circle_id,author FROM shared_expenses WHERE source_expense_id=$1 ORDER BY id',[row.id]))
  if(links.length&&(!move||links.some(link=>link.circle_id!==destination.id||link.author!==owner)))throw Error('Unshare the other groups before changing this linked Personal expense.')
 }
 if(source.id&&row.source_expense_id&&(!move||!destination.id&&(args.title||args.amount||args.category||args.expense_date||args.destination_budget))){
  throw Error('Edit the linked Personal original separately, or move the group copy back without other edits.')
 }
 const title=args.title?.trim()??row.title
 const amount=args.amount??Number(row.amount)
 const date=args.expense_date??row.review?.date??dayOf(row.stamp)
 const category=args.category??row.category
 let review=null,budget=row.budget
 if(destination.id){
  const members=await groupMembers(db,destination.id,owner)
  const byId=id=>members.find(m=>m.member_id===id)
  const byName=name=>{
   if(/^(?:me|you|myself|मैं)$/iu.test(name.trim()))return byId(owner)
   const matches=members.filter(m=>key(m.nickname)===key(name))
   return matches.length===1?matches[0]:null
  }
  function party(member,field,value){
   if(!member)throw Error('Choose exact payer and participants who belong to the destination group.')
   return {member:member.nickname,memberId:member.member_id,[field]:value}
  }
  const paidBy=args.paid_by?[party(byName(args.paid_by),'amount',amount)]:
   row.review?.paidBy?.map(p=>party(byId(p.memberId),'amount',row.review.paidBy.length===1?amount:p.amount))||
   [party(byId(owner),'amount',amount)]
  const splitType=args.split_type??row.review?.splitType??'equal'
  const splits=args.members?args.members.map(p=>party(byName(p.member),'owes',p.owes??0)):
   row.review?.splits?.map(p=>party(byId(p.memberId),'owes',p.owes))||
   [party(byId(owner),'owes',amount)]
  const reviewedCategory=(args.category?reviewCategories[expenseCategories.indexOf(args.category)]:row.review?.category)||'Other'
  let entry={title,totalAmount:amount,currency:'INR',category:reviewedCategory,date,splitType,paidBy,splits,
   needsClarification:false,unrecognizedMembers:[]}
  if(splitType==='equal')entry=resize(entry,amount)
  if(!validExpense(entry,members.map(m=>m.nickname)))throw Error('Payer totals and split amounts must add up to the expense.')
  if(move||row.review||args.paid_by||args.members||args.split_type){
   review={category:entry.category,date,splitType,paidBy:entry.paidBy,splits:entry.splits}
  }
 }else{
  if(args.members||args.split_type)throw Error('Split amounts apply to shared groups only.')
  if(args.paid_by&&!/^(?:me|you|myself|मैं)$/iu.test(args.paid_by)&&key(args.paid_by)!==key(destination.name))throw Error('Personal expenses must be paid by you.')
  if(move&&!args.paid_by&&row.review?.paidBy.some(p=>p.memberId!==owner))throw Error('Confirm who paid. Only your own payment can move to Personal.')
  if(move&&row.source_expense_id)budget=undefined
  else if(move||args.destination_budget){
   const {rows}=await db.query('SELECT id,name FROM budgets WHERE "createdBy"=$1 ORDER BY id',[owner])
   const matches=rows.filter(b=>key(b.name)===key(args.destination_budget??category??''))
   budget=(matches.length===1?matches[0]:!args.destination_budget&&rows.length===1?rows[0]:null)?.id
   if(!budget)throw Error('Choose the exact destination Personal budget.')
  }
 }
 if(date>todayIST())throw Error('The expense date cannot be in the future.')
 const details=[title,'₹'+money(amount),category,date+' IST',destination.name].filter(Boolean).join(' · ')
 const split=review?'\nPaid by '+review.paidBy.map(p=>p.member+' ₹'+money(p.amount)).join(', ')+
  '\nSplit: '+review.splits.map(p=>p.member+' ₹'+money(p.owes)).join(', '):''
 const summary=(move?`Move #${row.id} from ${source.name} to ${destination.name}?`:`Edit #${row.id} in ${source.name}?`)+
  '\n'+details+split+(move&&!destination.id&&row.review?'\nThe group split will be removed.':'')
 return {payload:{source:source.id,destination:destination.id,snapshot:row,title,amount:money(amount),date,category,review,budget,
  stamp:args.expense_date?stampOf(date):row.stamp,links},summary}
}

export async function applyExpenseEdit(db,owner,p){
 const row=await item(db,owner,p.source,p.snapshot.id,true)
 const keys=['title','amount','stamp','category','budget','source_expense_id']
 if(!row||keys.some(k=>row[k]!==p.snapshot[k])||!isDeepStrictEqual(row.review,p.snapshot.review))throw Error('Expense changed after review.')
 const move=p.source!==p.destination
 if(p.source){
  const source=await groupMembers(db,p.source,owner,true)
  if(row.review?.paidBy.some(payer=>!source.some(m=>m.member_id===payer.memberId&&m.nickname===payer.member)))throw Error('Source payer membership changed.')
 }
 let links=[]
 if(!p.source){
  ;({rows:links}=await db.query('SELECT id,circle_id,author FROM shared_expenses WHERE source_expense_id=$1 ORDER BY id FOR UPDATE',[row.id]))
  if(!isDeepStrictEqual(links,p.links))throw Error('Linked shares changed after review.')
 }
 if(p.destination){
  const members=await groupMembers(db,p.destination,owner,true)
  const author=members.find(m=>m.member_id===owner)
  const parties=p.review?[...p.review.paidBy,...p.review.splits]:[]
  if(parties.some(p=>!members.some(m=>m.member_id===p.memberId&&m.nickname===p.member)))throw Error('Destination group members changed after review.')
  const existingId=p.source?row.id:links[0]?.id
  if(existingId){
   const updated=await db.query(`UPDATE shared_expenses SET circle_id=$3,nickname=$4,purpose=$5,amount=$6,posted=$7,review=$8,
    paisa_category=$9,source_expense_id=NULL WHERE id=$2 AND author=$1`,
    [owner,existingId,p.destination,author.nickname,p.title,p.amount,p.stamp,p.review,p.category])
   if(!updated.rowCount)throw Error('Shared expense changed.')
  }else{
   await db.query(`INSERT INTO shared_expenses(author,circle_id,nickname,purpose,amount,posted,review,paisa_category)
    VALUES($1,$2,$3,$4,$5,$6,$7,$8)`,[owner,p.destination,author.nickname,p.title,p.amount,p.stamp,p.review,p.category])
  }
  if(!p.source)await db.query('DELETE FROM expenses WHERE id=$1',[row.id])
 }else if(row.source_expense_id){
  if(!await item(db,owner,0,row.source_expense_id,true))throw Error('Original Personal expense is unavailable.')
  await db.query('DELETE FROM shared_expenses WHERE id=$1 AND author=$2',[row.id,owner])
 }else{
  const {rowCount}=await db.query('SELECT id FROM budgets WHERE "createdBy"=$1 AND id=$2 FOR SHARE',[owner,p.budget])
  if(!rowCount)throw Error('The destination Personal budget changed after review.')
  if(p.source){
   await db.query(`INSERT INTO expenses("budgetId",name,amount,"createdAt",paisa_category) VALUES($1,$2,$3,$4,$5)`,
    [p.budget,p.title,p.amount,p.stamp,p.category])
   await db.query('DELETE FROM shared_expenses WHERE id=$1 AND author=$2',[row.id,owner])
  }else{
   await db.query(`UPDATE expenses SET "budgetId"=$2,name=$3,amount=$4,"createdAt"=$5,paisa_category=$6 WHERE id=$1`,
    [row.id,p.budget,p.title,p.amount,p.stamp,p.category])
  }
 }
 return (move?'Moved ':'Updated ')+p.title+'.'
}

'use server'

import { auth } from '@clerk/nextjs/server'
import { database } from '@/lib/database'
import { ledger } from '@/lib/ledger.mjs'

async function account() {
  const { userId } = await auth()
  if (!userId) throw new Error('Sign in required')
  return ledger(database(), userId)
}

export async function budgets(...args) {
  return (await account()).budgets(...args)
}

export async function expenses(...args) {
  return (await account()).expenses(...args)
}

export async function saveBudget(...args) {
  return (await account()).saveBudget(...args)
}

export async function removeBudget(...args) {
  return (await account()).removeBudget(...args)
}

export async function addExpense(...args) {
  return (await account()).addExpense(...args)
}

export async function removeExpense(...args) {
  return (await account()).removeExpense(...args)
}

export async function destinations() {
  return (await account()).destinations()
}

export async function shareExpense(expense, group) {
  return (await account()).shareExpense(expense, group)
}

export async function groupTotals() {
  return (await account()).groupTotals()
}

export async function setCity(group,city){
  return (await account()).setCity(group,city)
}
export async function globe(group){
  return (await account()).globe(group)
}

// Recheck the exact expense and sharing shown in the voice review under locks.
export async function editSavedExpense(previous,amount,destination){
 const {userId}=await auth()
 if(!userId||!Number.isSafeInteger(previous?.id)||typeof amount!=='string'||
    !/^\d{1,10}(?:\.\d{1,2})?$/.test(amount)||+amount<=0||
    !(destination==='keep'||destination===null||Number.isSafeInteger(destination)))throw Error('Invalid edit')
 const db=await database().connect()
 try{
  await db.query('BEGIN')
  const {rows:[row]}=await db.query(`SELECT e.* FROM expenses e JOIN budgets b ON b.id=e."budgetId"
    WHERE e.id=$1 AND b."createdBy"=$2 FOR UPDATE OF e,b`,[previous.id,userId])
  if(!row||row.name!==previous.name||row.amount!==previous.amount||row.budgetId!==previous.budgetId||
     row.createdAt!==previous.createdAt)throw Error('Expense changed')
  const {rows:shares}=await db.query(`SELECT circle_id FROM shared_expenses
    WHERE source_expense_id=$1 AND author=$2 ORDER BY circle_id FOR UPDATE`,[row.id,userId])
  const ids=shares.map(s=>s.circle_id)
  if(JSON.stringify(ids)!==JSON.stringify([...previous.shared].sort((a,b)=>a-b)))throw Error('Sharing changed')
  const target=destination==='keep'?ids:destination===null?[]:[destination]
  const required=[...new Set([...ids,...target])]
  const members=await db.query('SELECT circle_id FROM circle_members WHERE member_id=$1 AND circle_id=ANY($2::int[]) FOR SHARE',[userId,required])
  if(members.rowCount!==required.length)throw Error('Membership changed')
  await db.query('UPDATE expenses SET amount=$1 WHERE id=$2',[amount,row.id])
  await db.query('DELETE FROM shared_expenses WHERE source_expense_id=$1 AND author=$2 AND NOT(circle_id=ANY($3::int[]))',[row.id,userId,target])
  await db.query('UPDATE shared_expenses SET amount=$1 WHERE source_expense_id=$2 AND author=$3',[amount,row.id,userId])
  if(destination!==null&&destination!=='keep'&&!ids.includes(destination)){
   await ledger(db,userId).shareExpense(row.id,destination)
  }
  await db.query('COMMIT')
 }catch(e){
  await db.query('ROLLBACK')
  throw e
 }finally{db.release()}
}

export async function voiceReviewData(){
 const user=await account()
 return Promise.all([user.expenses(),user.destinations()])
}

export async function saveReviewedExpense(group,entry){
 const {userId}=await auth()
 if(!userId||!Number.isSafeInteger(group))throw Error('Invalid group')
 const {validExpense}=await import('@/lib/expense-review.mjs')
 const db=await database().connect()
 try{
  await db.query('BEGIN')
  const {rows}=await db.query('SELECT member_id,nickname FROM circle_members WHERE circle_id=$1 FOR SHARE',[group])
  const author=rows.find(r=>r.member_id===userId)
  const names=rows.map(r=>r.nickname)
  if(!author||new Set(names.map(n=>n.trim().toLowerCase())).size!==names.length||!validExpense(entry,names))throw Error('Check members and amounts')
  const parties=(list,key)=>list.map(x=>({member:x.member,memberId:rows.find(r=>r.nickname===x.member).member_id,[key]:x[key]}))
  const review={category:entry.category,date:entry.date,splitType:entry.splitType,paidBy:parties(entry.paidBy,'amount'),splits:parties(entry.splits,'owes')}
  await db.query('INSERT INTO shared_expenses(circle_id,author,nickname,purpose,amount,review) VALUES ($1,$2,$3,$4,$5,$6)',
   [group,userId,author.nickname,entry.title.trim(),entry.totalAmount,review])
  await db.query('COMMIT')
 }catch(error){
  await db.query('ROLLBACK')
  throw error
 }finally{db.release()}
}

export async function voiceGroupMembers(group){
 const {userId}=await auth()
 if(!userId)throw Error('Sign in required')
 const {circles}=await import('@/lib/ledger.mjs')
 const rows=await circles(database(),userId).members(group)
 const me=rows.find(row=>row.me)
 if(!me)throw Error('Group unavailable')
 return {names:rows.map(row=>row.nickname),me:me.nickname}
}

'use server'
import {auth} from '@clerk/nextjs/server'
import {revalidatePath} from 'next/cache'
import {database} from '@/lib/database'
import {ledger} from '@/lib/ledger.mjs'
import {today} from '@/lib/paisa.mjs'
import {saveDueExpense} from '@/lib/website-alerts.mjs'
import {applyWebsiteChange} from '@/lib/website-paisa.mjs'

export async function websitePaisa(expected,op=null){
 const {userId}=await auth()
 if(!userId||userId!==expected)throw Error('Account changed')
 const db=await database().connect()
 try{
  if(op){
   await db.query('BEGIN')
   await db.query('INSERT INTO website_paisa(owner_id) VALUES ($1) ON CONFLICT DO NOTHING',[userId])
  }
  const {rows:[row]}=await db.query('SELECT payload,revision FROM website_paisa WHERE owner_id=$1'+(op?' FOR UPDATE':''),[userId])
  const doc=row?.payload??{notes:[],limits:{}}
  let revision=Number(row?.revision??0),result={}
  if(op){
   const admins=new Set()
   if(op.kind==='limit'||op.kind==='import'){
    const {rows}=await db.query(`SELECT c.id FROM circles c
     JOIN circle_members m ON m.circle_id=c.id
     WHERE c.owner_id=$1 AND m.member_id=$1 FOR SHARE OF c,m`,[userId])
    for(const r of rows)admins.add(String(r.id))
   }
   result=op.kind==='save-reminder-expense'
    ? await saveDueExpense(doc,op,ledger(db,userId),today())
    : applyWebsiteChange(doc,op,admins)
   if(!result.conflict){
    await db.query('UPDATE website_paisa SET payload=$2, revision=revision+1 WHERE owner_id=$1',[userId,JSON.stringify(doc)])
    revision++
   }
  }
  // Project only the owner's limit for each group this viewer still belongs to.
  const {rows:shared}=await db.query(`SELECT c.id,
    p.payload->'limits'->(c.id::text) AS amount
    FROM circle_members m JOIN circles c ON c.id=m.circle_id
    JOIN website_paisa p ON p.owner_id=c.owner_id
    WHERE m.member_id=$1`,[userId])
  const limits=Object.fromEntries(shared.filter(r=>Number.isSafeInteger(r.amount)&&r.amount>0).map(r=>[r.id,r.amount]))
  if(op)await db.query('COMMIT')
  if(result.expenseId)revalidatePath('/dashboard','layout')
  return {...result,revision,notes:doc.notes,goal:doc.goal??null,automation:doc.automation,limits}
 }catch(e){
  if(op)await db.query('ROLLBACK')
  throw e
 }finally{db.release()}
}

export async function voiceReminderData(){
 const {userId}=await auth()
 if(!userId)throw Error('Sign in required')
 const [settings,budgets]=await Promise.all([websitePaisa(userId),ledger(database(),userId).budgets()])
 return {reminders:settings.automation?.reminders??[],budgets:budgets.map(({id,name})=>({id,name}))}
}

export async function confirmVoiceReminder(draft){
 const {userId}=await auth()
 const {id,due,date,budget,amount,name}=draft
 return websitePaisa(userId,{kind:'save-reminder-expense',id,due,date,budget,amount,name})
}

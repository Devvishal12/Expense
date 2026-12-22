'use server'

import tips from '@/lib/tips.generated.json'
import {classify} from '@/lib/intent.mjs'
import {auth,currentUser} from '@clerk/nextjs/server'
import {revalidatePath} from 'next/cache'
import {database} from '@/lib/database'
import {ledger} from '@/lib/ledger.mjs'
import {explicitWorkspaceAdd,workspaceLookup} from '@/lib/voice-expense.mjs'
import {ledgerAnswer} from '@/lib/paisa-ledger.mjs'
import {allowQuestion,factsFor,localAnswer} from '@/lib/assistant.mjs'

export async function ask(question,period,day){
  const {userId}=await auth()
  if(!userId) throw new Error('Sign in required')
  if(typeof question!=='string'||!question.trim()||question.length>350||
    !['Weekly','Monthly','Yearly'].includes(period)||typeof day!=='string'||
    !/^20\d\d-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day)))return {error:'Check the date or question.'}
  const db=database()
  if(!await allowQuestion(db,userId))return {error:'Daily limit reached. Try again after midnight IST.'}
  if(/today|yesterday|\baaj\b|\bkal\b|\bcash\b|आज|कल|कैश|केसेस|नकद/i.test(question)){
    const result=await ledgerAnswer(db,userId,question)
    if(result)return {fallback:result}
  }
  const account=ledger(db,userId)
  const [budgets,expenses]=await Promise.all([account.budgets(),account.expenses()])
  const context=factsFor(budgets,expenses,period,day,question.trim())
  const fallback=localAnswer(context)
  const intent=classify(context.prompt)
  if(!['summary','save'].includes(intent))return {fallback}
  const scenario=!expenses.length?'start':
    budgets.some(b=>Number(b.totalSpend)>Number(b.amount))?'over':
    intent==='save'?'saving':
    context.rising?'rising':'steady'
  const language=/kitn|kharch|bach|kaise|batao|[\u0900-\u097f]/i.test(question)?'hi':'en'
  return {fallback,tip:tips[scenario]?.[language]}
}

export async function askLedger(question,scope=0,previous=''){
 const {userId}=await auth()
 if(!userId)throw Error('Sign in required')
 if(typeof question!=='string'||!question.trim()||question.length>600||
    !Number.isSafeInteger(scope)||scope<0||scope>2147483647||
    typeof previous!=='string'||previous.length>600)return null
 return ledgerAnswer(database(),userId,question,scope,previous)
}

export async function workspaceReply(question, scope=0, previous=''){
 const {userId}=await auth()
 if(!userId)throw Error('Sign in required')
 if(typeof question!=='string'||!question.trim()||question.length>600||
   !Number.isSafeInteger(scope)||scope<0||scope>2147483647||
   typeof previous!=='string'||previous.length>600)return null
 const db=database()
 const {workspaceContext,askWorkspaces,exactWorkspaceAnswer}=await import('@/lib/paisa-workspaces.mjs')
 const writable=explicitWorkspaceAdd(question)
 if(!writable&&!workspaceLookup(question)){
  const exact=await ledgerAnswer(db,userId,question,scope,previous)
  if(exact)return {answer:exact}
 }
 const profile=await currentUser().catch(()=>null)
 const names=[profile?.fullName,profile?.firstName,profile?.username].filter(Boolean)
 const context=await workspaceContext(db,userId,{name:names[0],aliases:names})
 if(!context.workspaces.some(w=>w.id===scope))return {error:'This workspace is no longer available.'}
 const exact=!writable&&exactWorkspaceAnswer(context,question,scope)
 if(!await allowQuestion(db,'workspace:'+userId))return exact?{answer:exact}:
  {error:'Paisa reached its daily Gemini limit. Try again after midnight IST.'}
 try{
  const result=await askWorkspaces({...context,selectedScope:scope},question,previous,writable)
  if(result)return result
 }catch{}
 if(exact)return {answer:exact}
 if(writable)return {error:'Gemini could not prepare the expense. Nothing was saved.',unavailable:true}
 const fallback=await ledgerAnswer(db,userId,question,scope,previous)
 return {answer:fallback||'Gemini could not look up that expense. Try again or check your transactions.'}
}

export async function confirmWorkspaceExpense(draft){
 const {userId}=await auth()
 if(!userId)throw Error('Sign in required')
 const {saveWorkspaceExpense}=await import('@/lib/paisa-workspaces.mjs')
 const receipt=await saveWorkspaceExpense(database(),userId,draft)
 revalidatePath('/dashboard','layout')
 return receipt
}

'use server'

import tips from '@/lib/tips.generated.json'
import {classify} from '@/lib/intent.mjs'
import {auth} from '@clerk/nextjs/server'
import {database} from '@/lib/database'
import {ledger} from '@/lib/ledger.mjs'
import {allowQuestion,factsFor,localAnswer} from '@/lib/assistant.mjs'

export async function ask(question,period,day){
  const {userId}=await auth()
  if(!userId) throw new Error('Sign in required')
  if(typeof question!=='string'||!question.trim()||question.length>350||
    !['Weekly','Monthly','Yearly'].includes(period)||typeof day!=='string'||
    !/^20\d\d-\d\d-\d\d$/.test(day)||!Number.isFinite(Date.parse(day)))return {error:'Check the date or question.'}
  const db=database()
  if(!await allowQuestion(db,userId))return {error:'Daily limit reached. Try again after midnight IST.'}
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

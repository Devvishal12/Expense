import {auth} from '@clerk/nextjs/server'
import {createHash} from 'node:crypto'
import {database} from '@/lib/database'
import {allowQuestion} from '@/lib/assistant.mjs'
import {validDate} from '@/lib/expense-review.mjs'
import {parseExpense} from '@/lib/gemini-parser.mjs'

const error=(message,status)=>Response.json({error:message},{status})
export async function POST(request){
 if(!request.headers.get('content-type')?.includes('application/json'))return error('Expected JSON.',415)
 const body=await request.json().catch(()=>null)
 const {text,currentDate,currentUser,groupMembers}=body||{}
 if(typeof text!=='string'||!text.trim()||text.length>800||!validDate(currentDate)||
  !Array.isArray(groupMembers)||groupMembers.length>50||!groupMembers.includes(currentUser)||
  !groupMembers.every(n=>typeof n==='string'&&n.trim()&&n.length<=40)||
  new Set(groupMembers.map(n=>n.trim().toLowerCase())).size!==groupMembers.length)
  return error('Use a valid date and distinct group names, up to 50 members.',400)
 if(!process.env.GEMINI_API_KEY)return error('Paisa AI is not configured.',503)
 try{
  const {userId}=await auth()
  const ip=request.headers.get('x-vercel-forwarded-for')||'local'
  const key=userId||'demo:'+createHash('sha256').update(new Date().toISOString().slice(0,10)+ip).digest('hex')
  if(!await allowQuestion(database(),key))return error('Daily AI limit reached. Try again tomorrow.',429)
  return Response.json(await parseExpense({text:text.trim(),currentDate,currentUser,groupMembers}))
 }catch(err){
  console.error('Paisa parser unavailable',Number(err.status)||502)
  return error('Paisa could not parse this entry. Please retry or use manual entry.',502)
 }
}

import {changeMobileGroup} from '@/lib/mobile-groups.mjs'
import {database} from '@/lib/database'
import {snapshot,apply,digest} from '@/lib/cloud.mjs'
import {randomBytes} from 'node:crypto'
import {clerkClient} from '@clerk/nextjs/server'
import {allowQuestion} from '@/lib/assistant.mjs'
import {ledgerAnswer} from '@/lib/paisa-ledger.mjs'
import {askWorkspaces, workspaceContext} from '@/lib/paisa-workspaces.mjs'
import {replyInWorkspace} from '@/lib/paisa-reply.mjs'
import {applyPaisaToolReview} from '@/lib/paisa-tools.mjs'
import {androidChallenge,androidGrantDigest,validAndroidChallenge} from '@/lib/android-login.mjs'
import {revalidatePath} from 'next/cache'
const origin='https://expense-mobile-vishal12.vercel.app'
const headers={'Access-Control-Allow-Origin':origin,'Access-Control-Allow-Headers':'Content-Type, X-Expense-Key','Access-Control-Allow-Methods':'POST, OPTIONS','Cache-Control':'no-store'}
export function OPTIONS(){return new Response(null,{headers,status:204})}
const reply=(data,status=200)=>Response.json(data,{headers,status})
export async function POST(request){
 if(request.headers.get('origin')&&request.headers.get('origin')!==origin)return reply({},403)
 const raw=request.headers.get('x-expense-key')||''
 if(!/^[\w-]{24,64}$/.test(raw))return reply({},401)
 const body=await request.json().catch(()=>null)
 if(!body)return reply({},400)
 const androidLogin=body.op==='android_login'
 if(androidLogin&&(!validAndroidChallenge(raw)||!validAndroidChallenge(body.verifier)))return reply({},400)
 const accessDigest=androidLogin?androidGrantDigest(raw,androidChallenge(body.verifier)):digest(raw)
 const sharedAsk=body.op==='paisa_ask'
 const asking=sharedAsk||body.op==='ask'
 const confirming=body.op==='paisa_confirm'
 const scope=body.scope??0
 const question=typeof body.question==='string'?body.question.trim():''
 const previous=body.previous??''
 if(asking&&(!question||question.length>600||typeof previous!=='string'||previous.length>600))return reply({},400)
 if(sharedAsk&&(!Number.isSafeInteger(scope)||scope<0||scope>2147483647))return reply({},400)
 if(confirming&&(typeof body.review!=='string'||!/^[-0-9a-f]{36}$/i.test(body.review)||
   (body.budget!=null&&!Number.isSafeInteger(body.budget))))return reply({},400)
 const pool=database()
 const db=await pool.connect()
 let paisaUser
 let committed=false
 try{
 await db.query('BEGIN')
 const pairing=body.op==='login'||androidLogin
 const {rows:[login]}=await db.query('SELECT * FROM mobile_access WHERE digest=$1 AND pairing=$2 AND expires>now() FOR UPDATE',[accessDigest,pairing])
 if(!login)throw {status:401}
 const user=login.owner_id
 if(pairing||Date.now()-login.checked.getTime()>60000){
 const session=await (await clerkClient()).sessions.getSession(login.sid)
 if(session.status!=='active'||session.userId!==user)throw {status:401}
 await db.query('UPDATE mobile_access SET checked=now() WHERE digest=$1',[login.digest])
 }
 let result
 if(pairing){
 const token=randomBytes(32).toString('base64url')
 await db.query("UPDATE mobile_access SET digest=$1,pairing=false,expires=now()+interval '7 days' WHERE digest=$2",[digest(token),login.digest])
 const profile=await (await clerkClient()).users.getUser(user)
 result={token,account:profile.primaryEmailAddress?.emailAddress||profile.username||user,...await snapshot(db,user)}
 }else if(confirming){
 try{
  const answer=await applyPaisaToolReview(db,user,body.review,body.budget)
  result={answer,...await snapshot(db,user)}
 }catch(error){
  if(error.code)throw error
  throw {status:409}
 }
 }else if(body.op==='group_action'){
  try{
   const groupResult=await changeMobileGroup(db,user,body)
   result={groupResult,...await snapshot(db,user)}
  }catch(error){
   if(error.code&&error.code!=='23505'&&error.code!=='22P02')throw error
   throw {status:409}
  }
 }else if(asking){
 paisaUser=user
 }else if(body.op==='logout'){
 await db.query('DELETE FROM mobile_access WHERE digest=$1',[login.digest]);result={}
 }else if(body.op==='read'){
 result=await snapshot(db,user)
 if(result.version===body.version&&result.feed===body.feed)result={same:true}
 }else result=await apply(db,user,body)
 await db.query('COMMIT')
 committed=true
 if(confirming||body.op==='group_action')revalidatePath('/dashboard','layout')
 if(!asking)return reply(result)
 }catch(e){
 if(!committed)await db.query('ROLLBACK')
 return reply({},[400,401,409,422].includes(e.status)?e.status:503)
 }finally{db.release()}
 try {
  if(sharedAsk){
   const result=await replyInWorkspace(pool,paisaUser,question,scope,previous,
    async()=>(await clerkClient()).users.getUser(paisaUser))
   const draft=result?.draft
   if(draft&&!draft.toolToken){
    const {rows:[review]}=await pool.query(
     "INSERT INTO paisa_tool_reviews(owner_id,tool,payload) VALUES ($1,'add_expense',$2) RETURNING token",
     [paisaUser,JSON.stringify(draft)])
    return reply({draft:{...draft,toolToken:review.token}})
   }
   return reply(result??{error:'Paisa could not answer that question.'})
  }
  if(!await allowQuestion(pool,'mobile-paisa:'+paisaUser))return reply({},429)
  const exact=await ledgerAnswer(pool,paisaUser,question,0,previous)
  if(exact)return reply({answer:exact,source:'ledger'})
  const context=await workspaceContext(pool,paisaUser)
  const result=await askWorkspaces({...context,selectedScope:0},question,previous,false)
  return typeof result?.answer==='string'&&result.answer.trim()
   ?reply({answer:result.answer,source:'gemini'})
   :reply({},503)
 }catch{return reply({},503)}
}

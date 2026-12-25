import {prepareLinkedDesktops, registerDesktop, manageDesktop} from '@/lib/linked-desktops.mjs'
import {NextResponse} from 'next/server'
import {auth,clerkClient} from '@clerk/nextjs/server'
import {cookies} from 'next/headers'
import {database} from '@/lib/database'
import {digest} from '@/lib/cloud.mjs'
import {qrId,qrKey,allowWebsiteQr,pruneWebsiteQrWindows,resumeWebsiteLink,startWebsiteLink,inspectOrApproveWebsiteLink,redeemWebsiteLink,completeWebsiteLink} from '@/lib/website-qr.mjs'

import {issueWebsiteSession,websiteSessionCookie,websiteSessionAge} from '@/lib/website-session.mjs'

const cookieName='expense_website_qr'
const path='/api/mobile/website-link'
const post=(data,status=200)=>NextResponse.json(data,{status,headers:{'Cache-Control':'no-store'}})
const cookieOptions={httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'strict',path}

export async function POST(request){
 if(!request.headers.get('content-type')?.includes('application/json'))return post({},415)
 const body=await request.json().catch(()=>null)
 const op=body?.op
 if(!['start','poll','complete','inspect','approve','devices','disconnect'].includes(op))return post({},400)
 const browser=op==='start'||op==='poll'||op==='complete'
 const origin=request.headers.get('origin')
 if(browser?origin!==new URL(request.url).origin:!!origin)return post({},403)
 if(!['start','devices'].includes(op)&&(typeof body.id!=='string'||!qrId.test(body.id)))return post({},400)
 const key=request.headers.get('x-expense-key')??''
 if(!browser&&!qrKey.test(key))return post({},401)
 let db,stage=op
 try{
  if(op==='start'){
   const pool=database()
   const existing=(await cookies()).get(cookieName)?.value
   if(qrKey.test(existing??'')){
    stage='resume'
    const link=await resumeWebsiteLink(pool,existing)
    if(link)return post(link)
   }
   const tag=digest(request.headers.get('x-vercel-forwarded-for')||'local')
   stage='rate-limit'
   const retryAfter=await allowWebsiteQr(pool,tag)
   if(retryAfter){
    const response=post({retryAfter},429)
    response.headers.set('Retry-After',String(retryAfter))
    return response
   }
   stage='create'
   const {secret,...link}=await startWebsiteLink(pool)
   await pruneWebsiteQrWindows(pool).catch(error=>{
    console.warn('Website QR quota cleanup failed',error?.code??'unknown')
   })
   const response=post(link)
   response.cookies.set(cookieName,secret,{...cookieOptions,maxAge:180})
   return response
  }
  const secret=browser?(await cookies()).get(cookieName)?.value:null
  if(browser&&!qrKey.test(secret??''))return post({},401)
  const clerk=await clerkClient()
  const active=async (owner,sid)=>{
   const session=await clerk.sessions.getSession(sid)
   return session.status==='active'&&session.userId===owner
  }
  const managing=op==='devices'||op==='disconnect'
  if(managing||op==='complete')await prepareLinkedDesktops(database())
  db=await database().connect()
  await db.query('BEGIN')
  if(managing){
   const result=await manageDesktop(db,clerk,{op,id:body.id,key})
   await db.query('COMMIT')
   return post(result)
  }
  if(op==='complete'){
   const {userId,sessionId}=await auth()
   if(!userId||!sessionId)throw {status:401}
   await completeWebsiteLink(db,{id:body.id,secret,user:userId},active)
   await registerDesktop(db,{id:body.id,userId,sessionId,
    agent:request.headers.get('user-agent')??'',age:websiteSessionAge})
   const proof=await issueWebsiteSession(process.env.CLERK_SECRET_KEY,userId,sessionId)
   await db.query('COMMIT')
   const response=post({linked:true})
   response.cookies.set(websiteSessionCookie,proof,{...cookieOptions,path:'/',sameSite:'lax',maxAge:websiteSessionAge})
   response.cookies.set(cookieName,'',{...cookieOptions,maxAge:0})
   return response
  }
  const result=browser?await redeemWebsiteLink(db,{id:body.id,secret},active,async userId=>{
   const issued=await clerk.signInTokens.createSignInToken({userId,expiresInSeconds:25})
   return issued.token
  }):await inspectOrApproveWebsiteLink(db,{op,id:body.id,key,match:body.match},active)
  await db.query('COMMIT')
  const response=post(result)
  return response
 }catch(error){
  if(db)await db.query('ROLLBACK').catch(()=>{})
  if(![401,404,409].includes(error.status))
   console.error('Website QR request failed',stage,error?.code??'unknown')
  return post({},[401,404,409].includes(error.status)?error.status:503)
 }finally{db?.release()}
}

export async function GET(){
 const {userId,sessionId}=await auth()
 if(!userId||!sessionId)return post({},401)
 try{
  const clerk=await clerkClient()
  const session=await clerk.sessions.getSession(sessionId)
  return post({},session.userId===userId&&session.status==='active'?200:401)
 }catch(error){
  return post({},error.status===404?401:503)
 }
}

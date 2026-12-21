'use server'
import {auth} from '@clerk/nextjs/server'
import {database} from '@/lib/database'
import {allowQuestion} from '@/lib/assistant.mjs'

// Only the short-lived, single-connection credential leaves the server.
export async function liveTicket(hi){
 const {userId}=await auth()
 const key=process.env.GEMINI_API_KEY
 if(!userId||!key||typeof hi!=='boolean')return {error:'configuration'}
 const db=database()
 if(!await allowQuestion(db,userId))return {error:'daily limit'}
 const {liveSetup}=await import('@/lib/live-setup.mjs')
 const setup=liveSetup(hi)
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(8500),cache:'no-store',
  headers:{'Content-Type':'application/json','x-goog-api-key':key},
  body:JSON.stringify({uses:1,expireTime:new Date(Date.now()+600000).toISOString(),bidiGenerateContentSetup:setup})
 })
 if(!response.ok)return {error:'token '+response.status}
 const {name}=await response.json()
 return {token:name,model:setup.model}
}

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
 if(!await allowQuestion(db,'live:'+userId))return {error:'daily limit'}
 const {liveSetup}=await import('@/lib/live-setup.mjs')
 const setup=liveSetup(hi)
 const response=await fetch('https://generativelanguage.googleapis.com/v1beta/auth_tokens',{
  method:'POST',redirect:'error',signal:AbortSignal.timeout(8500),cache:'no-store',
  headers:{'Content-Type':'application/json','x-goog-api-key':key},
  body:JSON.stringify({uses:1,expireTime:new Date(Date.now()+600000).toISOString(),bidiGenerateContentSetup:setup})
 })
 if(!response.ok)return {error:'token '+response.status}
 const {name}=await response.json()
 if(typeof name!=='string'||!name.startsWith('auth_tokens/'))return {error:'malformed token'}
 return {token:name,model:setup.model}
}

// Gemini reads a short, already-computed answer. Ledger access stays in Paisa.
export async function speakPaisa(text,lang){
 const {userId}=await auth()
 const key=process.env.GEMINI_API_KEY
 if(!userId||!key||typeof text!=='string'||!text.trim()||text.length>1400||
  !['hi-IN','en-IN'].includes(lang))return null
 if(!await allowQuestion(database(),'speech:'+userId))return null
 try{
  const {ttsRequest,ttsAudio}=await import('@/lib/paisa-tts.mjs')
  const body=JSON.stringify(ttsRequest(text,lang))
  for(const model of ['gemini-3.8-flash-lite-tts','gemini-3.8-flash-tts']){
   try{
    const response=await fetch('https://generativelanguage.googleapis.com/v1beta/models/'+model+':generateContent',{
     method:'POST',redirect:'error',signal:AbortSignal.timeout(6500),cache:'no-store',
     headers:{'Content-Type':'application/json','x-goog-api-key':key},
     body,
    })
    if(response.ok)return ttsAudio(await response.json())
    console.warn('Paisa speech failed',model,response.status)
   }catch(error){console.warn('Paisa speech error',model,error?.name||'failed')}
  }
  return null
 }catch{return null}
}

'use client'

import {useEffect,useRef,useState} from 'react'
import {useSignIn} from '@clerk/nextjs'
import {useRouter} from 'next/navigation'

async function linking(op,id,signal){
 const response=await fetch('/api/mobile/website-link',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,id}),signal,
 })
 if(!response.ok)throw Error(response.status===429?'Too many QR requests. Try again later.':'This QR expired or could not connect. Generate a new one.')
 return response.json()
}

export default function QrSignIn(){
 const {isLoaded,signIn,setActive}=useSignIn()
 const router=useRouter()
 const [qr,show]=useState(null),[status,report]=useState('')
 const request=useRef(null),working=useRef(false),started=useRef(false)
 useEffect(()=>()=>request.current?.abort(),[])
 async function start(){
  if(!isLoaded||working.current)return
  request.current?.abort()
  const controller=new AbortController()
  request.current=controller
  const {signal}=controller
  show(null);report('Generating QR…')
  try{
   const [{id,match,payload},QRCode]=await Promise.all([linking('start',undefined,signal),import('qrcode')])
   const image=await QRCode.toDataURL(payload,{width:224,margin:3,errorCorrectionLevel:'M'})
   if(signal.aborted)return
   show({match,image});report('Waiting for phone approval…')
   const deadline=Date.now()+180000
   while(!signal.aborted&&Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,2200))
    if(signal.aborted)return
    const {ticket}=await linking('poll',id,signal)
    if(!ticket)continue
    working.current=true
    show(null);report('Signing in…')
    const result=await signIn.create({strategy:'ticket',ticket})
    if(result.status!=='complete'||!result.createdSessionId)throw Error('Finish sign-in using the regular form below.')
    await setActive({session:result.createdSessionId})
    router.replace('/dashboard/groups')
    router.refresh()
    return
   }
   if(!signal.aborted){show(null);report('QR expired. Generate a new one.')}
  }catch(error){
   if(!signal.aborted){show(null);report(error instanceof Error?error.message:'Could not sign in with QR. Use the regular form below.')}
  }finally{working.current=false}
 }
 useEffect(()=>{
  if(!isLoaded||started.current)return
  started.current=true
  start()
 },[isLoaded])
 return <section className="tile qrCard flex w-full flex-col items-center gap-3 p-4 text-center lg:gap-2 lg:p-3.5">
  <h2 className="text-lg font-semibold">Sign in with your phone</h2>
  {qr&&<><img className="qrImage" width="224" height="224" alt="Expense sign-in QR code" src={qr.image}/>
   <strong className="matchNumber tabular-nums">Matching number {qr.match}</strong></>}
  <p aria-live="polite" className="text-sm">{status}</p>
  <button className="press min-h-11" disabled={!isLoaded||working.current} onClick={start}>{qr?'Generate a new QR':'Generate sign-in QR'}</button>
  <ol className="qrSteps">
   <li><b>1</b><span>Open the Expense Android app and sign in.</span></li>
   <li><b>2</b><span>Go to Linked devices and scan this QR.</span></li>
   <li><b>3</b><span>Check that both screens show the same number, then approve.</span></li>
  </ol>
  <p className="text-xs">Scanning not working? Use the email or phone form below.</p>
 </section>
}

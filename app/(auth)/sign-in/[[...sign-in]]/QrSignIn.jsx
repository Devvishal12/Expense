'use client'

import {useEffect,useRef,useState} from 'react'
import {useAuth,useClerk,useSignIn} from '@clerk/nextjs'

async function linking(op,id,signal){
 const response=await fetch('/api/mobile/website-link',{
  method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({op,id}),signal,
 })
 if(response.status===429){
  const seconds=Number(response.headers.get('Retry-After'))
  const minutes=Math.max(1,Math.ceil(seconds/60)||1)
  throw Error(`Too many QR requests. Try again in about ${minutes} minute${minutes===1?'':'s'}.`)
 }
 if(!response.ok)throw Error('This QR expired or could not connect. Generate a new one.')
 return response.json()
}

export default function QrSignIn(){
 const {isLoaded,signIn,setActive}=useSignIn()
 const {isSignedIn}=useAuth()
 const {signOut}=useClerk()
 const [qr,show]=useState(null),[status,report]=useState(''),[switchAccount,showSwitch]=useState(false)
 const [inProgress,setInProgress]=useState(false)
 const request=useRef(null),working=useRef(false),started=useRef(false)
 useEffect(()=>()=>request.current?.abort(),[])
 async function start(){
  if(!isLoaded||working.current)return
  working.current=true
  setInProgress(true)
  request.current?.abort()
  const controller=new AbortController()
  request.current=controller
  const {signal}=controller
  show(null);showSwitch(false);report('Generating QR…')
  try{
   const [{id,match,payload,expiresIn},QRCode]=await Promise.all([linking('start',undefined,signal),import('qrcode')])
   const image=await QRCode.toDataURL(payload,{width:224,margin:3,errorCorrectionLevel:'M'})
   if(signal.aborted)return
   show({match,image});report('Waiting for phone approval…')
   const deadline=Date.now()+expiresIn*1000
   while(!signal.aborted&&Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,2200))
    if(signal.aborted)return
    const {ticket}=await linking('poll',id,signal)
    if(!ticket)continue
    show(null);report('Signing in…')
    if(!isSignedIn){
     const result=await signIn.create({strategy:'ticket',ticket})
     if(result.status!=='complete'||!result.createdSessionId)throw Error('Could not finish QR sign-in. Generate a new QR code.')
     await setActive({session:result.createdSessionId})
    }
    try{await linking('complete',id,signal)}
    catch(error){
     if(!isSignedIn)throw error
     showSwitch(true)
     throw Error('The current browser account could not be linked. Sign out here, then scan again.')
    }
    window.location.replace('/dashboard/groups')
    return
   }
   if(!signal.aborted){show(null);report('QR expired. Generate a new one.')}
  }catch(error){
   if(!signal.aborted){show(null);report(error instanceof Error?error.message:'Could not sign in with QR. Generate a new QR code.')}
  }finally{working.current=false;if(!signal.aborted)setInProgress(false)}
 }
 useEffect(()=>{
  if(!isLoaded||started.current)return
  const timer=setTimeout(()=>{
   started.current=true
   start()
  },0)
  return ()=>clearTimeout(timer)
 },[isLoaded])
 return <section className="tile qrCard flex w-full flex-col items-center gap-3 p-4 text-center lg:gap-2 lg:p-3.5">
  <h2 className="text-lg font-semibold">Sign in with your phone</h2>
  {qr&&<><img className="qrImage" width="224" height="224" alt="Expense sign-in QR code" src={qr.image}/>
   <strong className="matchNumber tabular-nums">Matching number {qr.match}</strong></>}
  <p aria-live="polite" className="text-sm">{status}</p>
  {!inProgress&&<button className="press black min-h-11" disabled={!isLoaded} onClick={start}>Generate sign-in QR</button>}
  {switchAccount&&<button className="min-h-11" onClick={()=>signOut({redirectUrl:'/sign-in'})}>Sign out of this browser</button>}
  <ol className="qrSteps">
   <li><b>1</b><span>Open the Expense Android app and sign in.</span></li>
   <li><b>2</b><span>Go to Me → Linked devices → Scan QR.</span></li>
   <li><b>3</b><span>Check that both screens show the same number, then approve.</span></li>
  </ol>
 </section>
}

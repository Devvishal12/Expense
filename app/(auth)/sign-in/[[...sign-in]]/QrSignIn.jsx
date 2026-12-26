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
 if(!response.ok)throw Error('This QR expired or could not connect. Select Refresh QR.')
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
   show({match,image,expiresIn});report('Waiting for phone approval…')
   const deadline=Date.now()+expiresIn*1000
   while(!signal.aborted&&Date.now()<deadline){
    await new Promise(resolve=>setTimeout(resolve,2200))
    if(signal.aborted)return
    const {ticket}=await linking('poll',id,signal)
    if(!ticket)continue
    show(null);report('Signing in…')
    if(!isSignedIn){
     const result=await signIn.create({strategy:'ticket',ticket})
     if(result.status!=='complete'||!result.createdSessionId)throw Error('Could not finish QR sign-in. Select Refresh QR.')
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
   if(!signal.aborted){show(null);report('QR expired. Select Refresh QR.')}
  }catch(error){
   if(!signal.aborted){show(null);report(error instanceof Error?error.message:'Could not sign in with QR. Select Refresh QR.')}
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
 const steps = [
  'Open Expense on Android and sign in.',
  'Go to Me → Linked devices → Scan QR.',
  'Match the code on both screens, then approve.',
 ]

 return (
  <section className="signInPanel rounded-lg" aria-labelledby="qr-heading">
   <h2 id="qr-heading">Sign in with your phone</h2>
   <div className="signInQrFrame rounded-md" aria-busy={!qr && (!isLoaded || inProgress)}>
    {qr ? (
     <img width="224" height="224" alt="Expense sign-in QR code" src={qr.image} />
    ) : (
     <div className="signInQrPlaceholder" aria-hidden="true">
      <span/><span/><span/>
     </div>
    )}
   </div>
   {qr && (
    <div className="signInMatch">
     <div className="expiryTrack" aria-hidden="true"><i style={{animationDuration:qr.expiresIn+"s"}}/></div>
     <p>Matching code</p>
     <div className="signInDigits tabular-nums" role="group" aria-label={`Matching code: ${qr.match.split('').join(' ')}`}>
      {qr.match.split('').map((digit, index) => (
       <span key={index} className="rounded-md" aria-hidden="true">{digit}</span>
      ))}
     </div>
    </div>
   )}
   <p role="status" className="signInStatus tabular-nums">{status || 'Preparing QR…'}</p>
   {isLoaded && !inProgress && !qr && status && !switchAccount && (
    <button type="button" className="signInRefresh rounded-md" onClick={start}>Refresh QR</button>
   )}
   {switchAccount && (
    <button type="button" className="signInRefresh rounded-md" onClick={()=>signOut({redirectUrl:'/sign-in'})}>
     Sign out of this browser
    </button>
   )}
   <ol className="signInSteps list-none" role="list">
    {steps.map((step, index) => (
     <li key={step}><span aria-hidden="true" className="tabular-nums">{index + 1}</span><span>{step}</span></li>
    ))}
   </ol>
   <p className="signInNote">This browser stays signed out until you approve on your phone.</p>
  </section>
 )
}

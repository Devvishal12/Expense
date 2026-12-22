'use client'

import {useState,useRef} from 'react'
import {useClerk,useSession,useSignIn,useUser} from '@clerk/nextjs'
import {useRouter} from 'next/navigation'
import Link from 'next/link'

export default function MobileSignIn({initialMethod,finish,androidLink}){
 const {isLoaded,signIn,setActive}=useSignIn()
 const {isSignedIn,user}=useUser()
 const {session}=useSession()
 const {signOut}=useClerk()
 const router=useRouter()
 const [method,choose]=useState(initialMethod),[phone,setPhone]=useState('+91'),[code,setCode]=useState('')
 const [factor,setFactor]=useState(null),[busy,wait]=useState(false),[error,warn]=useState('')
 const running=useRef(false)

 async function switchAccount(nextMethod){
  if(!session?.id||running.current)return
  running.current=true
  wait(true);warn('')
  try{
   const restart='/mobile-sign-in?'+new URLSearchParams({...androidLink,method:nextMethod})
   await signOut({sessionId:session.id,redirectUrl:restart})
  }catch{
   warn('Could not switch accounts. Please try again.')
  }finally{running.current=false;wait(false)}
 }

 async function submit(e){
  e.preventDefault()
  if(!isLoaded||running.current)return
  running.current=true
  wait(true);warn('')
  try{
   if(method==='google'){
    await signIn.authenticateWithRedirect({
     strategy:'oauth_google',
     oidcPrompt:'select_account',
     redirectUrl:'/mobile-sign-in/callback?'+new URLSearchParams({finish}),
     redirectUrlComplete:finish,
    })
    return
   }
   if(factor){
    const verdict=await signIn.attemptFirstFactor({strategy:'phone_code',code:code.trim()})
    if(verdict.status!=='complete'||!verdict.createdSessionId){
     warn('This account needs an additional verification step. Check your account in Expense.')
     return
    }
    await setActive({session:verdict.createdSessionId})
    router.replace(finish)
    return
   }
   const number=phone.replace(/[\s()-]/g,'')
   if(!/^\+[1-9]\d{7,14}$/.test(number)){
    warn('Enter your phone number with the country code, such as +91.')
    return
   }
   const attempt=await signIn.create({identifier:number})
   const next=attempt.supportedFirstFactors?.find(option=>option.strategy==='phone_code')
   if(!next?.phoneNumberId){
    warn('SMS sign-in is unavailable for this account. Try Google or check your account.')
    return
   }
   await signIn.prepareFirstFactor({strategy:'phone_code',phoneNumberId:next.phoneNumberId})
   setFactor(next)
  }catch{
   warn(factor?'Could not verify the code. Check it and try again.':'Could not start sign-in. Check the details and try again.')
  }finally{running.current=false;wait(false)}
 }

 return <main className="paper mx-auto max-w-md px-4 py-10">
  <section className="tile grid gap-4 p-5">
   <h1 className="text-xl font-semibold">Sign in to Expense</h1>
   {isSignedIn?<><p>Your browser is signed in as {user?.primaryEmailAddress?.emailAddress||user?.primaryPhoneNumber?.phoneNumber||user?.fullName||'your Expense account'}.</p>
    <p>To sign in again, choose Google or Phone OTP. This signs out the current browser session.</p>
    <div className="flex flex-wrap gap-2">
     <button className={initialMethod==='google'?'press':'pill'} disabled={busy||!session} onClick={()=>switchAccount('google')}>Sign in with Google</button>
     <button className={initialMethod==='phone'?'press':'pill'} disabled={busy||!session} onClick={()=>switchAccount('phone')}>Sign in with phone OTP</button>
    </div>
    {!busy&&<Link className="pill" href={finish}>Continue with this account</Link>}</>:<>
    <div className="flex flex-wrap gap-2">
     <button className="pill" disabled={busy} aria-pressed={method==='google'} onClick={()=>{choose('google');warn('');setFactor(null);setCode('')}}>Google</button>
     <button className="pill" disabled={busy} aria-pressed={method==='phone'} onClick={()=>{choose('phone');warn('');setFactor(null);setCode('')}}>Phone OTP</button>
    </div>
    <form className="grid gap-3" onSubmit={submit}>
     {method==='phone'&&(factor?<label className="grid gap-1">SMS code
      <input className="field" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{4,10}" value={code} onChange={e=>setCode(e.target.value)}/>
     </label>:<label className="grid gap-1">Phone number with country code
      <input className="field" type="tel" required autoComplete="tel" value={phone} onChange={e=>setPhone(e.target.value)}/>
     </label>)}
     <button className="press" disabled={!isLoaded||busy}>{busy?'Please wait…':method==='google'?'Continue with Google':factor?'Verify SMS code':'Send SMS code'}</button>
     {factor&&<button type="button" disabled={busy} onClick={()=>{setFactor(null);setCode('');warn('')}}>Change phone number or request a new code</button>}
    </form>
   </>}
   {error&&<p role="alert">{error}</p>}
  </section>
 </main>
}

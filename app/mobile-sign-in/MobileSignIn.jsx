'use client'

import {useState,useRef} from 'react'
import {useClerk,useSession,useSignIn,useUser} from '@clerk/nextjs'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import PhoneAuthShell from './PhoneAuthShell'
import {mobileSignInError} from './sign-in-errors.mjs'

export default function MobileSignIn({initialMethod,finish,androidLink}){
 const {isLoaded,signIn,setActive}=useSignIn()
 const {isSignedIn,user}=useUser()
 const {session}=useSession()
 const {signOut}=useClerk()
 const router=useRouter()
 const [method,choose]=useState(initialMethod),[email,setEmail]=useState('')
 const [code,setCode]=useState('')
 const [codeSent,setCodeSent]=useState(false),[busy,wait]=useState(false),[error,warn]=useState('')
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
   if(codeSent){
    const verdict=await signIn.attemptFirstFactor({strategy:'email_code',code:code.trim()})
    if(verdict.status!=='complete'||!verdict.createdSessionId){
     warn('This account needs an additional verification step. Check your account in Expense.')
     return
    }
    await setActive({session:verdict.createdSessionId})
    router.replace(finish)
    return
   }
   const attempt=await signIn.create({identifier:email.trim()})
   const factor=attempt.supportedFirstFactors?.find(option=>option.strategy==='email_code')
   if(!factor?.emailAddressId){
    warn('Clerk did not offer Email OTP for this sign-in. Use Google or check that email verification codes are enabled for your Expense account.')
    return
   }
   await signIn.prepareFirstFactor({strategy:'email_code',emailAddressId:factor.emailAddressId})
   setCodeSent(true)
  }catch(error){
   warn(mobileSignInError(error,method==='google'?'google':codeSent?'verify':'send'))
  }finally{running.current=false;wait(false)}
 }

 return <PhoneAuthShell title="Sign in to Expense">
   {isSignedIn?<><p>Your browser is signed in as {user?.primaryEmailAddress?.emailAddress||user?.primaryPhoneNumber?.phoneNumber||user?.fullName||'your Expense account'}.</p>
    <p>To sign in again, choose Google or Email OTP. This signs out the current browser session.</p>
    <div className="flex flex-wrap gap-2">
     <button className={initialMethod==='google'?'press':'pill'} disabled={busy||!session} onClick={()=>switchAccount('google')}>Sign in with Google</button>
     <button className={initialMethod==='email'?'press':'pill'} disabled={busy||!session} onClick={()=>switchAccount('email')}>Sign in with Email OTP</button>
    </div>
    {!busy&&<Link className="pill" href={finish}>Continue with this account</Link>}</>:<>
    <div className="flex flex-wrap gap-2">
     <button className="pill" disabled={busy} aria-pressed={method==='google'} onClick={()=>{choose('google');warn('');setCodeSent(false);setCode('')}}>Google</button>
     <button className="pill" disabled={busy} aria-pressed={method==='email'} onClick={()=>{choose('email');warn('');setCodeSent(false);setCode('')}}>Email OTP</button>
    </div>
    <form className="grid gap-3" onSubmit={submit}>
     {method==='email'&&(codeSent?<label className="grid gap-1">Email code
      <input className="field" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{4,10}" value={code} onChange={e=>setCode(e.target.value)}/>
     </label>:<label className="grid gap-1">Email address
      <input className="field" type="email" required autoComplete="email" value={email} onChange={e=>setEmail(e.target.value)}/>
     </label>)}
     <button className="press" disabled={!isLoaded||busy}>{busy?'Please wait…':method==='google'?'Continue with Google':codeSent?'Verify email code':'Send email code'}</button>
     {codeSent&&<button type="button" disabled={busy} onClick={()=>{setCodeSent(false);setCode('');warn('')}}>Change email address or request a new code</button>}
    </form>
   </>}
   <div id="clerk-captcha"/>
   {error&&<p role="alert">{error}</p>}
 </PhoneAuthShell>
}

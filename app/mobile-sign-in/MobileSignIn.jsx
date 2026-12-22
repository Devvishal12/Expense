'use client'

import {useState,useRef} from 'react'
import {useClerk,useSession,useSignIn,useUser} from '@clerk/nextjs'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import PhoneAuthShell from './PhoneAuthShell'
import {mobileSignInError} from './sign-in-errors.mjs'
import {phoneIdentifier} from './phone-identifier.mjs'
import styles from './phone-auth.module.css'

export default function MobileSignIn({initialMethod,finish,androidLink}){
 const {isLoaded,signIn,setActive}=useSignIn()
 const {isSignedIn,user}=useUser()
 const {session}=useSession()
 const {signOut}=useClerk()
 const router=useRouter()
 const [method,choose]=useState(initialMethod),[country,setCountry]=useState('+91')
 const [phone,setPhone]=useState(''),[code,setCode]=useState('')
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
    const verdict=await signIn.attemptFirstFactor({strategy:'phone_code',code:code.trim()})
    if(verdict.status!=='complete'||!verdict.createdSessionId){
     warn('This account needs an additional verification step. Check your account in Expense.')
     return
    }
    await setActive({session:verdict.createdSessionId})
    router.replace(finish)
    return
   }
   const number=phoneIdentifier(country,phone)
   if(!number){
    warn('Enter the country code and phone number in their own fields.')
    return
   }
   const attempt=await signIn.create({identifier:number})
   const sms=attempt.supportedFirstFactors?.find(factor=>factor.strategy==='phone_code')
   if(!sms?.phoneNumberId){
    warn('Clerk did not offer SMS sign-in. Use Google or check that phone sign-in is enabled and the number is verified on the same account.')
    return
   }
   await signIn.prepareFirstFactor({strategy:'phone_code',phoneNumberId:sms.phoneNumberId})
   setCodeSent(true)
  }catch(error){
   warn(mobileSignInError(error,method==='google'?'google':codeSent?'verify':'send'))
  }finally{running.current=false;wait(false)}
 }

 return <PhoneAuthShell title="Sign in to Expense">
   {isSignedIn?<><p>Your browser is signed in as {user?.primaryEmailAddress?.emailAddress||user?.primaryPhoneNumber?.phoneNumber||user?.fullName||'your Expense account'}.</p>
    <p>To sign in again, choose Google or Phone OTP. This signs out the current browser session.</p>
    <div className="flex flex-wrap gap-2">
     <button className={initialMethod==='google'?'press':'pill'} disabled={busy||!session} onClick={()=>switchAccount('google')}>Sign in with Google</button>
     <button className={initialMethod==='phone'?'press':'pill'} disabled={busy||!session} onClick={()=>switchAccount('phone')}>Sign in with phone OTP</button>
    </div>
    {!busy&&<Link className="pill" href={finish}>Continue with this account</Link>}</>:<>
    <div className="flex flex-wrap gap-2">
     <button className="pill" disabled={busy} aria-pressed={method==='google'} onClick={()=>{choose('google');warn('');setCodeSent(false);setCode('')}}>Google</button>
     <button className="pill" disabled={busy} aria-pressed={method==='phone'} onClick={()=>{choose('phone');warn('');setCodeSent(false);setCode('')}}>Phone OTP</button>
    </div>
    <form className="grid gap-3" onSubmit={submit}>
     {method==='phone'&&(codeSent?<label className="grid gap-1">SMS code
      <input className="field" required autoComplete="one-time-code" inputMode="numeric" pattern="[0-9]{4,10}" value={code} onChange={e=>setCode(e.target.value)}/>
     </label>:<div className={styles.phoneFields}>
      <label>Country code
       <input className="field" type="tel" required autoComplete="tel-country-code" value={country} onChange={e=>setCountry(e.target.value)}/>
      </label>
      <label>Phone number
       <input className="field" type="tel" required autoComplete="tel-national" value={phone} onChange={e=>setPhone(e.target.value)}/>
      </label>
     </div>)}
     <button className="press" disabled={!isLoaded||busy}>{busy?'Please wait…':method==='google'?'Continue with Google':codeSent?'Verify SMS code':'Send SMS code'}</button>
     {codeSent&&<button type="button" disabled={busy} onClick={()=>{setCodeSent(false);setCode('');warn('')}}>Change phone number or request a new code</button>}
    </form>
   </>}
   <div id="clerk-captcha"/>
   {error&&<p role="alert">{error}</p>}
 </PhoneAuthShell>
}

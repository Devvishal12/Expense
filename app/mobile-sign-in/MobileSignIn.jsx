'use client'

import {useState,useRef} from 'react'
import {useSignIn,useUser} from '@clerk/nextjs'
import {useRouter} from 'next/navigation'
import Link from 'next/link'

export default function MobileSignIn({initialMethod,finish,direct}){
 const {isLoaded,signIn,setActive}=useSignIn()
 const {isSignedIn,user}=useUser()
 const router=useRouter()
 const [method,choose]=useState(initialMethod),[phone,setPhone]=useState('+91'),[code,setCode]=useState('')
 const [factor,setFactor]=useState(null),[busy,wait]=useState(false),[error,warn]=useState('')
 const running=useRef(false)

 async function submit(e){
  e.preventDefault()
  if(!isLoaded||running.current)return
  running.current=true
  wait(true);warn('')
  try{
   if(method==='google'){
    await signIn.authenticateWithRedirect({
     strategy:'oauth_google',
     redirectUrl:'/mobile-sign-in/callback?'+new URLSearchParams({finish}),
     redirectUrlComplete:finish,
    })
    return
   }
   if(factor){
    const verdict=await signIn.attemptFirstFactor({strategy:'phone_code',code:code.trim()})
    if(verdict.status!=='complete'||!verdict.createdSessionId){
     warn('This account needs an additional verification step. Continue with the regular sign-in page.')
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
    warn('SMS sign-in is unavailable for this account. Use Google or the regular sign-in page.')
    return
   }
   await signIn.prepareFirstFactor({strategy:'phone_code',phoneNumberId:next.phoneNumberId})
   setFactor(next)
  }catch{
   warn(factor?'Could not verify the code. Check it and try again.':'Could not start sign-in. Check the details or use the regular sign-in page.')
  }finally{running.current=false;wait(false)}
 }

 return <main className="paper mx-auto max-w-md px-4 py-10">
  <section className="tile grid gap-4 p-5">
   <h1 className="text-xl font-semibold">Sign in to Expense</h1>
   {isSignedIn?<><p>Signed in as {user?.primaryEmailAddress?.emailAddress||user?.primaryPhoneNumber?.phoneNumber||user?.fullName||'your Expense account'}.</p>
    <Link className="press" href={finish}>{direct?'Continue in Expense':'Connect this account to the app'}</Link></>:<>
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
    {error&&<p role="alert">{error}</p>}
    <Link href={'/sign-in?'+new URLSearchParams({redirect_url:finish})}>Open regular sign-in</Link>
   </>}
  </section>
 </main>
}

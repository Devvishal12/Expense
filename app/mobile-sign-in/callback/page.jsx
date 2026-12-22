import {AuthenticateWithRedirectCallback} from '@clerk/nextjs'
import {validAndroidChallenge} from '@/lib/android-login.mjs'
import {redirect} from 'next/navigation'
import PhoneAuthShell from '../PhoneAuthShell'

export default async function Callback({searchParams}){
 const {finish}=await searchParams
 let destination,register,restart
 if(typeof finish==='string'&&finish.startsWith('/mobile-sign-in/complete?')){
  const query=new URLSearchParams(finish.split('?')[1])
  const challenge=query.get('challenge'),app=query.get('app')
  if(validAndroidChallenge(challenge)&&(app==='expense'||app==='preview')){
   destination='/mobile-sign-in/complete?'+new URLSearchParams({challenge,app})
   register=`/mobile-sign-in/register/${app}/${challenge}`
   restart='/mobile-sign-in?'+new URLSearchParams({challenge,app,method:'google'})
  }
 }
 if(!destination)redirect('/sign-in')
 return <PhoneAuthShell title="Finishing Google sign-in">
  <div id="clerk-captcha"/>
  <AuthenticateWithRedirectCallback
   signInUrl={restart}
   signUpUrl={register}
   continueSignUpUrl={register}
   signInForceRedirectUrl={destination}
   signUpForceRedirectUrl={destination}
  />
 </PhoneAuthShell>
}

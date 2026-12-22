import {AuthenticateWithRedirectCallback} from '@clerk/nextjs'
import {validAndroidChallenge} from '@/lib/android-login.mjs'

export default async function Callback({searchParams}){
 const {finish}=await searchParams
 let destination='/dashboard/connect'
 if(typeof finish==='string'&&finish.startsWith('/mobile-sign-in/complete?')){
  const query=new URLSearchParams(finish.split('?')[1])
  const challenge=query.get('challenge'),app=query.get('app')
  if(validAndroidChallenge(challenge)&&(app==='expense'||app==='preview'))
   destination='/mobile-sign-in/complete?'+new URLSearchParams({challenge,app})
 }
 return <AuthenticateWithRedirectCallback signInForceRedirectUrl={destination} signUpForceRedirectUrl={destination}/>
}

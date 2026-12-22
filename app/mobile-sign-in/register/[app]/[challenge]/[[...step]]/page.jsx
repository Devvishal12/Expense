import {SignUp} from '@clerk/nextjs'
import {auth} from '@clerk/nextjs/server'
import {redirect} from 'next/navigation'
import {validAndroidChallenge} from '@/lib/android-login.mjs'
import PhoneAuthShell from '@/app/mobile-sign-in/PhoneAuthShell'

export default async function CompleteRegistration({params}){
 const {app,challenge}=await params
 if(!validAndroidChallenge(challenge)||(app!=='expense'&&app!=='preview'))
  redirect('/sign-in')
 const finish='/mobile-sign-in/complete?'+new URLSearchParams({challenge,app})
 const {userId}=await auth()
 if(userId)redirect(finish)
 const restart='/mobile-sign-in?'+new URLSearchParams({challenge,app,method:'google'})
 return <PhoneAuthShell title="Finish setting up Expense">
  <SignUp
   path={`/mobile-sign-in/register/${app}/${challenge}`}
   routing="path"
   signInUrl={restart}
   forceRedirectUrl={finish}
   signInForceRedirectUrl={finish}
   appearance={{elements:{rootBox:'w-full',cardBox:'w-full shadow-none'}}}
  />
 </PhoneAuthShell>
}

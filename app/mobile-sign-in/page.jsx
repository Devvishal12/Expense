import {validAndroidChallenge} from '@/lib/android-login.mjs'
import {redirect} from 'next/navigation'
import MobileSignIn from './MobileSignIn'
export default async function Page({searchParams}){
 const {method,challenge,app}=await searchParams
 const direct=validAndroidChallenge(challenge)&&(app==='expense'||app==='preview')
 if(!direct)redirect('/sign-in')
 const androidLink={challenge,app}
 const finish='/mobile-sign-in/complete?'+new URLSearchParams(androidLink)
 return <MobileSignIn finish={finish} androidLink={androidLink} initialMethod={method==='phone'||method==='email'?'email':'google'}/>
}

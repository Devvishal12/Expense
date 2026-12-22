import {validAndroidChallenge} from '@/lib/android-login.mjs'
import {redirect} from 'next/navigation'
import MobileSignIn from './MobileSignIn'
export default async function Page({searchParams}){
 const {method,challenge,app}=await searchParams
 const direct=validAndroidChallenge(challenge)&&(app==='expense'||app==='preview')
 if(!direct)redirect('/sign-in')
 const finish='/mobile-sign-in/complete?'+new URLSearchParams({challenge,app})
 return <MobileSignIn finish={finish} direct={direct} initialMethod={method==='phone'?'phone':'google'}/>
}

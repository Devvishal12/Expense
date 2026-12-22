import {auth} from '@clerk/nextjs/server'
import {redirect} from 'next/navigation'
import {validAndroidChallenge} from '@/lib/android-login.mjs'
import ReturnToExpense from './ReturnToExpense'

export default async function Complete({searchParams}){
 const {challenge,app}=await searchParams
 if(!validAndroidChallenge(challenge)||(app!=='expense'&&app!=='preview'))
  return <main className="paper p-6">Open Expense and start sign-in again.</main>
 const {userId}=await auth()
 if(!userId)redirect('/mobile-sign-in?'+new URLSearchParams({challenge,app}))
 return <ReturnToExpense challenge={challenge} app={app}/>
}

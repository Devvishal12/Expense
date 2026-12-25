'use client'
import {useEffect} from 'react'
import {useClerk} from '@clerk/nextjs'

export default function DesktopSessionMonitor(){
 const {signOut}=useClerk()
 useEffect(()=>{
  const check=async()=>{
   if(document.hidden)return
   try{
    const response=await fetch('/api/mobile/website-link',{cache:'no-store'})
    if(response.status===401)await signOut({redirectUrl:'/sign-in'})
   }catch{/* Retry on the next check. */}
  }
  const timer=setInterval(check,20000)
  document.addEventListener('visibilitychange',check)
  return ()=>{
   clearInterval(timer)
   document.removeEventListener('visibilitychange',check)
  }
 },[signOut])
 return null
}

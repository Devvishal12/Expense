'use client'
import {useEffect,useRef,useState} from 'react'
import {completeAndroidSignIn} from '@/app/mobile'

export default function ReturnToExpense({challenge,app}){
 const started=useRef(false)
 const [link,setLink]=useState('')
 const [error,setError]=useState(false)
 useEffect(()=>{
  if(started.current)return
  started.current=true
  completeAndroidSignIn(challenge).then(code=>{
   const packageId='com.devvishal12.expense_mobile'+(app==='preview'?'.uipreview':'')
   const target='intent://login?'+new URLSearchParams({code,challenge})+'#Intent;scheme=expense-auth;package='+packageId+';end'
   setLink(target)
   window.location.assign(target)
  }).catch(()=>setError(true))
 },[challenge,app])
 return <main className="paper mx-auto max-w-md px-4 py-10">
  <section className="tile grid gap-4 p-5">
   <h1 className="text-xl font-semibold">Return to Expense</h1>
   {error?<p role="alert">Sign-in could not finish. Start again in Expense.</p>:
    link?<a className="press" href={link}>Open Expense</a>:<p>Connecting your verified account…</p>}
  </section>
 </main>
}

'use client'
import {useState} from 'react'
import {useUser} from '@clerk/nextjs'
import {connect,disconnect} from '@/app/mobile'
export default function LinkDevice(){
 const {user}=useUser()
 const [code,set]=useState(''),[status,msg]=useState('')
 return <section className="box max-w-lg mx-auto space-y-5">
 <h2>Connect Expense</h2><p>{user?.primaryEmailAddress?.emailAddress||user?.username||user?.fullName}</p>
 <p>Only connect your own app. The code grants access to your finances, including edits and deletions. Never send it to anyone.</p>
 <button className="pill primaryPill" onClick={async()=>{try{set(await connect());msg('Paste this once in Expense within 3 minutes. Access lasts up to 7 days while this sign-in remains active.')}catch{msg('Sign in and try again.')}}}>Generate one-time code</button>
 {code&&<div><code className="select-all break-all">{code}</code> <button className="pill" onClick={async()=>{try{await navigator.clipboard.writeText(code);msg('Copied. Switch back to Expense and paste.')}catch{msg('Select the code and copy manually.')}}}>Copy code</button></div>}
 <p role="status">{status}</p>
 <a className="block text-blue-400" href="https://expense-mobile-vishal12.vercel.app/">Open Flutter Web ↗</a>
 <button className="pill" onClick={async()=>{await disconnect();set('');msg('All mobile sessions disconnected.')}}>Disconnect all devices</button>
 </section>
}

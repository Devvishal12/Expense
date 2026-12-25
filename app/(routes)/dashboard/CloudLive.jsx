'use client'
import {usePaisa} from './_components/Paisa'
import {useEffect,useState} from 'react'
import {useRouter} from 'next/navigation'
import Link from 'next/link'
import {accountView} from '@/app/mobile'

export default function CloudLive(){
 const router=useRouter()
 const {data,update:set}=usePaisa()
 useEffect(()=>{
 let stopped=false,last,busy=false
 async function read(){
 if(document.hidden||busy)return
 busy=true
 try{
 const {state,version,feed}=await accountView()
 if(stopped||last===version+feed)return
 set(state)
 if(last){window.dispatchEvent(new Event('ledger-refresh'));router.refresh()}
 last=version+feed
 }catch{}finally{busy=false}
 }
 read()
 const timer=setInterval(read,5000)
 return ()=>{stopped=true;clearInterval(timer)}
 },[router,set])
 return <div className="order-last mt-8 text-sm flex gap-4 justify-end">
 {data&&<details className="min-w-0 flex-1"><summary className="cursor-pointer">Synced books & accounts</summary>
 <div className="bento mt-3 space-y-2 max-h-72 overflow-auto break-words">
 {data.books.map(b=><p key={b.name}>{b.name} · {b.members.join(', ')}</p>)}
 {Object.entries(data.wallets).map(([name,v])=><p className="mono" key={name}>{name} · Opening ₹{(v/100).toFixed(2)}</p>)}
 {data.records.map((r,i)=><p className="mono border-b border-dotted py-2" key={i}>{r.date} · {data.books[r.book].name} · {['Income','Expense','Transfer','Settlement'][r.mode]} · {r.name} · {r.wallet} · ₹{(r.cost/100).toFixed(2)}</p>)}
 <a href="https://expense-mobile-vishal12.vercel.app/" className="text-blue-400">Manage in Flutter Web ↗</a></div></details>}
 <Link className="text-blue-400" href="/dashboard/connect">Connect mobile</Link></div>
}

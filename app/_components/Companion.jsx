'use client'
import {useEffect,useRef,useState} from 'react'
import {usePathname} from 'next/navigation'
import {useUser} from '@clerk/nextjs'
import Link from 'next/link'
import {X,ArrowUpRight} from 'lucide-react'
import {accountView} from '@/app/mobile'
import {today,total,cash} from '@/lib/paisa.mjs'
import './companion.css'

// Paisa is text-only. This floating panel answers typed spending questions
// from the account ledger and links to the full text chat on /ask.
function clamp(x,y){
 return {left:Math.max(6,Math.min(x,innerWidth-70)),top:Math.max(6,Math.min(y,innerHeight-70))}
}

export default function Companion({children}){
 const {user}=useUser(),path=usePathname()
 return <Host key={(user?.id||'guest')} path={path} signed={!!user}>{children}</Host>
}

function Host({children,path,signed}){
 const [pos,move]=useState(null),[open,show]=useState(false),[hi,language]=useState(false)
 const [message,say]=useState(''),[notice,warn]=useState(''),[busy,wait]=useState(false)
 const drag=useRef(null),request=useRef(0)
 const greeting=hi?'नमस्ते! मैं पैसा हूँ। मुझे खींचकर कहीं भी रख सकते हैं।':'Hi, I’m Paisa! Drag me anywhere or ask about your spending.'
 function close(){show(false);say('');warn('');request.current++;wait(false)}
 useEffect(()=>{
  function fit(){
   let p
   try{p=JSON.parse(localStorage.getItem('paisa-position'))}catch{}
   move(p&&Number.isFinite(p.left)&&Number.isFinite(p.top)?clamp(p.left,p.top):clamp(innerWidth-84,innerHeight-94))
  }
  fit()
  window.addEventListener('resize',fit)
  return ()=>window.removeEventListener('resize',fit)
 },[])
 useEffect(()=>{
  close()
  function escape(e){if(e.key==='Escape')close()}
  document.addEventListener('keydown',escape)
  return ()=>{document.removeEventListener('keydown',escape);request.current++}
 },[path])
 async function summary(week){
  warn('');wait(true)
  const id=++request.current
  try{
   const {state}=await accountView()
   if(id!==request.current)return
   const end=today(),start=week?today(Date.now()-6*86400000):end
   const amount=cash(total(state.records.filter(r=>r.mode===1&&r.payer==='You'&&r.date>=start&&r.date<=end)))
   say(hi?(week?'पिछले सात दिनों में':'आज')+' आपका निजी खर्च '+amount+' है।':'Your personal spending '+(week?'over the last seven days':'today')+' is '+amount+'.')
  }catch{if(id===request.current)warn('Unable to load spending. Try again.')}
  finally{if(id===request.current)wait(false)}
 }
 function place(x,y){
  const p=clamp(x,y);move(p)
  try{localStorage.setItem('paisa-position',JSON.stringify(p))}catch{}
 }
 return <>{children}
 {pos&&<div className="paisaFloat" style={pos}>
 <button aria-expanded={open} aria-label="Paisa helper" title="Open Paisa · Drag to move" className="floatCoin"
 onPointerDown={e=>{
 if(e.button!==0)return
 e.currentTarget.setPointerCapture(e.pointerId)
 drag.current={x:e.clientX,y:e.clientY,...pos}
 }}
 onPointerMove={e=>{
 const d=drag.current
 if(!d||!e.currentTarget.hasPointerCapture(e.pointerId))return
 const dx=e.clientX-d.x,dy=e.clientY-d.y
 if(Math.hypot(dx,dy)>5||d.moved){d.moved=true;show(false);move(clamp(d.left+dx,d.top+dy))}
 }}
 onPointerUp={e=>{const d=drag.current;if(d?.moved)place(d.left+e.clientX-d.x,d.top+e.clientY-d.y)}}
 onPointerCancel={()=>{drag.current=null}}
 onKeyDown={e=>{
 if(e.key.startsWith('Arrow')){e.preventDefault();place(pos.left+({ArrowLeft:-25,ArrowRight:25}[e.key]||0),pos.top+({ArrowUp:-25,ArrowDown:25}[e.key]||0))}
 }}
 onClick={e=>{if(!e.detail||!drag.current?.moved){if(open)close();else show(true)}drag.current=null}}>
 <img draggable="false" src="/paisa.svg" alt=""/><i/><span>✦</span>
 </button>
 {open&&<section className="talkPanel" aria-label="Paisa" style={{left:Math.max(8,Math.min(pos.left-110,innerWidth-304)),top:pos.top>innerHeight/2?'auto':pos.top+68,bottom:pos.top>innerHeight/2?innerHeight-pos.top+4:'auto',maxHeight:Math.max(pos.top,innerHeight-pos.top-64)-16}}>
 <header><strong>Paisa ✦</strong><button onClick={()=>{say('');warn('');language(!hi)}} disabled={busy}>{hi?'English':'हिन्दी'}</button><button aria-label="Close Paisa" onClick={close}><X size={17}/></button></header>
 <p aria-live="polite">{busy?'…':message||greeting}</p>
 {signed&&<div className="quick"><button disabled={busy} onClick={()=>summary(false)}>{hi?'आज का खर्च':'Today’s spend'}</button><button disabled={busy} onClick={()=>summary(true)}>{hi?'सात दिन':'Last 7 days'}</button></div>}
 <footer><Link href="/ask" onClick={close}>Ask Paisa <ArrowUpRight size={16}/></Link></footer>
 <small>Type your question in English, Hindi or Hinglish. Paisa replies in text.</small>
 </section>}
 {notice&&<button role="status" className="voiceError" onClick={()=>warn('')}>{notice} ×</button>}
 </div>}
 </>
}

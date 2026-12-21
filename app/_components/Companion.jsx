'use client'
import {paisaSpeech} from '@/lib/paisa-speech.mjs'
import {createContext,useContext,useEffect,useRef,useState} from 'react'
import {usePathname} from 'next/navigation'
import {useUser} from '@clerk/nextjs'
import LiveTalk from "./LiveTalk"
import Link from 'next/link'
import {Volume2,Square,X,ArrowUpRight} from 'lucide-react'
import {accountView} from '@/app/mobile'
import {today,total,cash} from '@/lib/paisa.mjs'
import './companion.css'
import {voicesFor,selectVoice} from '@/lib/voices.mjs'

const Voice=createContext(null)
export function VoiceLauncher(){
 const {launch,running}=useContext(Voice)
 return <button className="tag" disabled={running} onClick={launch}>🎙 Talk to Paisa</button>
}
export function Listen({answer}){
 const {active,talk,stop,running}=useContext(Voice)
 const playing=active===answer
 return <button disabled={running} className="listenPaisa" onClick={()=>playing?stop():talk(answer,/[अ-ह]/.test(answer)?'hi-IN':'en-IN')}>
 {playing?<Square size={14}/>:<Volume2 size={16}/>}{playing?'Stop':'Listen'}</button>
}
function clamp(x,y){
 return {left:Math.max(6,Math.min(x,innerWidth-70)),top:Math.max(6,Math.min(y,innerHeight-70))}
}
export default function Companion({children}){
 const {user}=useUser(),path=usePathname()
 return <Host key={(user?.id||'guest')} path={path} signed={!!user}>{children}</Host>
}
function Host({children,path,signed}){
 const [pos,move]=useState(null),[open,show]=useState(false),[hi,language]=useState(false)
 const [active,set]=useState(''),[message,say]=useState(''),[notice,warn]=useState(''),[busy,wait]=useState(false)
 const [catalog,voicesChanged]=useState([]),[choices,choose]=useState({})
 const locale=hi?'hi-IN':'en-IN'
 const list=voicesFor(catalog,locale)
 useEffect(()=>{
  const synth=window.speechSynthesis
  if(!synth)return
  function refresh(){voicesChanged([...synth.getVoices()])}
  refresh()
  try{choose(JSON.parse(localStorage.getItem('paisa-voices'))||{})}catch{}
  synth.addEventListener('voiceschanged',refresh)
  return ()=>synth.removeEventListener('voiceschanged',refresh)
 },[])
 function pick(uri){
  stop();warn('')
  const prefs={...choices,[locale]:uri}
  choose(prefs)
  try{localStorage.setItem('paisa-voices',JSON.stringify(prefs))}catch{}
 }
 const [liveSpeaking,animate]=useState(false)
 const [running,setRunning]=useState(false)
 const drag=useRef(null),voice=useRef(null),request=useRef(0),coin=useRef(null)
 const greeting=hi?'नमस्ते! मैं पैसा हूँ। मुझे खींचकर कहीं भी रख सकते हैं।':'Hi, I’m Paisa! Drag me anywhere or ask about your spending.'
 function stop(){
  if(voice.current){voice.current=null;window.speechSynthesis?.cancel()}
  set('')
 }
 function close(){show(false);stop();say('');warn('');request.current++;wait(false)}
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
  return ()=>{document.removeEventListener('keydown',escape);request.current++;if(voice.current)window.speechSynthesis?.cancel()}
 },[path])
 function talk(text,lang,done){
  stop();warn('')
  const engine=window.speechSynthesis
  if(!engine||!window.SpeechSynthesisUtterance){warn('Speech is unavailable in this browser.');done?.(false);return}
  const voices=engine.getVoices()
  const selected=selectVoice(voices,lang,choices[lang])
  if(!selected&&voices.length&&lang==='hi-IN'){warn('Install a Hindi voice on your device to hear Hindi.');done?.(false);return}
  const sound=new SpeechSynthesisUtterance(paisaSpeech(text,lang))
  sound.lang=selected?.lang||lang;sound.pitch=1;sound.rate=.96
  if(selected)sound.voice=selected
  voice.current=sound;set(text)
  sound.onend=sound.onerror=e=>{
   if(voice.current!==sound)return
   voice.current=null;set('')
   done?.(e.type==='end')
   if(e.type==='error')warn('Voice unavailable. Check your browser’s speech settings.')
  }
  engine.speak(sound)
 }
 async function summary(week){
  stop();warn('');wait(true)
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
 return <Voice.Provider value={{active,talk,stop,running,launch:()=>{show(true);language(true)}}}>{children}
 {pos&&<div className="paisaFloat" style={pos}>
 <button ref={coin} aria-expanded={open} aria-label="Paisa companion" title="Tap to talk · Drag to move" className="floatCoin" data-speaking={!!active||liveSpeaking}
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
 {open&&<section className="talkPanel" aria-label="Talk with Paisa" style={{left:Math.max(8,Math.min(pos.left-110,innerWidth-304)),top:pos.top>innerHeight/2?'auto':pos.top+68,bottom:pos.top>innerHeight/2?innerHeight-pos.top+4:'auto',maxHeight:Math.max(pos.top,innerHeight-pos.top-64)-16}}>
 <header><strong>Paisa ✦</strong><button onClick={()=>{stop();say('');warn('');language(!hi)}} disabled={busy||running}>{hi?'English':'हिन्दी'}</button><button aria-label="Close companion" onClick={close}><X size={17}/></button></header>
 {!running&&<div className="voicePicker">
 <select aria-label="Browser read-aloud voice" title="Browser read-aloud voice" value={list.some(v=>v.voiceURI===choices[locale])?choices[locale]:''} onChange={e=>pick(e.target.value)}>
 <option value="">{hi?'स्वचालित':'Auto'} · {list[0]?.name||'Device voice'}</option>
 {list.map(v=><option key={v.voiceURI} value={v.voiceURI}>{v.name} ({v.lang})</option>)}
 </select>
 <button onClick={()=>active?stop():talk(hi?'नमस्ते, मैं पैसा हूँ। बताइए, आज मैं आपकी क्या मदद कर सकती हूँ?':'Hi, I’m Paisa. How can I help you today?',locale)}>{active?'Stop':hi?'आवाज़ सुनें':'Preview'}</button>
 </div>}
 {signed&&!busy&&<LiveTalk animate={animate} hi={hi} stop={stop} running={running} setRunning={setRunning}/>}
 {!running&&<>
 <p aria-live="polite">{busy?'…':message||greeting}</p>
 {signed&&<div className="quick"><button disabled={busy} onClick={()=>summary(false)}>{hi?'आज का खर्च':'Today’s spend'}</button><button disabled={busy} onClick={()=>summary(true)}>{hi?'सात दिन':'Last 7 days'}</button></div>}
 <footer><button disabled={busy} onClick={()=>active?stop():talk(message||greeting,hi?'hi-IN':'en-IN')}><Volume2 size={17}/>{active?'Stop':hi?'सुनें':'Listen'}</button><Link href="/ask" onClick={close}>Ask Paisa <ArrowUpRight size={16}/></Link></footer>
 <small>The Listen button uses your browser’s read-aloud voice.</small></>}
 </section>}
 {notice&&<button role="status" className="voiceError" onClick={()=>warn('')}>{notice} ×</button>}
 </div>}
 </Voice.Provider>
}

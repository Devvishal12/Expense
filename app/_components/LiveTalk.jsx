'use client'
import {useEffect,useRef,useState} from 'react'
import {Mic,PhoneOff} from 'lucide-react'
import {connectLive} from './geminiLive'
import {converse} from '@/app/voice'
import {accountView} from '@/app/mobile'
import {cash,today,total} from '@/lib/paisa.mjs'

async function answer(q,session,hi){
 const data=(await accountView()).state
 if(session.ended)return
 const all=data.records.filter(r=>r.mode===1&&r.payer==='You')
 const end=today(), month=end.slice(0,7)
 const spend=filter=>total(all.filter(r=>filter(r.date)))
 const stats={today:spend(d=>d===end),yesterday:spend(d=>d===today(Date.now()-86400000)),week:spend(d=>d>=today(Date.now()-6*86400000)&&d<=end),month:spend(d=>d.startsWith(month)),all:total(all),budget:data.limits.reduce((a,b)=>a+b,0)}
 const summary=JSON.stringify(Object.fromEntries(Object.entries(stats).map(([k,v])=>[k,cash(v)])))
 const response=await converse(q,session.history.slice(-2300),summary,hi)
 if(response)return {text:response}
 const period=/yesterday|कल/i.test(q)?'yesterday':/week|सप्ताह|हफ्त|सात दिन/i.test(q)?'week':/month|महीन/i.test(q)?'month':/today|आज/i.test(q)?'today':null
 const value=period?cash(stats[period]):null
 const when={today:'आज',yesterday:'कल',week:'पिछले सात दिनों में',month:'इस महीने'}
 const text=period?(hi?when[period]+' आपका खर्च '+value+' है।':'Your spending for '+({week:'the last seven days',month:'this month'}[period]||period)+' is '+value+'.'):
 /budget|बजट/i.test(q)?(hi?'आपका कुल बजट '+cash(stats.budget)+' है।':'Your total budget is '+cash(stats.budget)+'.'):
 hi?'अभी मैं आज, कल, इस हफ्ते या महीने का खर्च बता सकती हूँ।':'I can check spending for today, yesterday, this week or this month.'
 return {text,local:true}
}

export default function LiveTalk({hi,talk,stop,running,setRunning,animate}){
 const [route,routeTo]=useState('')
 const current=useRef(null)
 const [phase,status]=useState(''),[heard,show]=useState(''),[reply,say]=useState(''),[error,warn]=useState(''),[local,fallback]=useState(false)
 function end(reason=''){
  const s=current.current
  if(s){s.ended=true;current.current=null;s.live?.close();animate(false);clearTimeout(s.timer);s.mic?.abort();stop()}
  setRunning(false);status('');warn(reason)
 }
 useEffect(()=>{
  function hide(){if(document.hidden)end()}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);end()}
 },[])
 function listen(s){
  if(s.ended)return
  status(hi?'सुन रही हूँ…':'Listening…')
  const mic=new s.Speech()
  s.mic=mic;mic.lang=hi?'hi-IN':'en-IN';mic.interimResults=true;mic.continuous=false
  let final=''
  mic.onresult=e=>{
   if(s.ended)return
   const r=e.results[e.results.length-1]
   show(r[0].transcript)
   if(r.isFinal){final=r[0].transcript.trim().slice(0,600);mic.stop()}
  }
  mic.onerror=e=>{
   if(!s.ended&&e.error!=='no-speech')end(e.error==='not-allowed'?'Allow microphone access to start.':'Microphone unavailable. Check your browser and connection.')
  }
  mic.onend=async()=>{
   if(s.ended)return
   s.mic=null
   if(!final){
    if(++s.silence>=3)return end('Paused after silence.')
    s.timer=setTimeout(()=>listen(s),350);return
   }
   s.silence=0
   if(/^(stop|end call|goodbye|bye|बस|रुक जाओ|बंद करो)[.!।]?$/i.test(final))return end()
   status(hi?'सोच रही हूँ…':'Thinking…')
   try{
    const result=await answer(final,s,hi)
    if(s.ended)return
    const {text,local}=result
    fallback(!!local);say(text)
    s.history=(s.history+'\nYou: '+final+'\nPaisa: '+text).slice(-2300)
    status('speaking')
    talk(text,hi?'hi-IN':'en-IN',ok=>{
     if(s.ended)return
     if(!ok)return end('Voice unavailable. Check installed voices.')
     s.timer=setTimeout(()=>listen(s),300)
    })
   }catch{if(!s.ended)end('Connection interrupted. Start again.')}
  }
  try{mic.start()}catch{end('Could not start microphone.')}
 }
 function start(browserOnly=false){
  stop();warn('');show('');say('');fallback(false)
  const s={ended:false,silence:0,history:''}
  current.current=s;setRunning(true)
  function backup(reason){
   if(s.ended)return
   s.live=null;animate(false)
   if(reason==='permission')return end('Allow microphone access to start.')
   s.Speech=window.SpeechRecognition||window.webkitSpeechRecognition
   if(!s.Speech||!window.speechSynthesis)return end('Browser voice unavailable. Try Chrome.')
   routeTo('Browser voice'+(reason?' · Live unavailable ('+reason+')':''))
   listen(s)
  }
  if(browserOnly||!window.AudioContext||!navigator.mediaDevices?.getUserMedia)return backup()
  routeTo('Gemini Live · Kore')
  status(hi?'जुड़ रही हूँ…':'Connecting…')
  const listening=()=>status(hi?'सुन रही हूँ…':'Listening…')
  try{
   s.live=connectLive(hi,{ready:listening,heard:show,reply:say,end,fail:backup,speaking:on=>{
    if(s.ended)return
    animate(on)
    if(on)status('speaking');else listening()
   }})
  }catch{backup('startup')}
 }
 return <div className="liveTalk">
 {running?<><small>{route}</small><strong role="status">{phase==='speaking'?(hi?'बोल रही हूँ…':'Speaking…'):phase}</strong>
 {heard&&<p>{heard}</p>}{reply&&<p>{reply}</p>}
 {local&&<small>Gemini unavailable · Basic spending mode</small>}
 {phase==='speaking'&&<button onClick={()=>{const s=current.current;if(s.live)return s.live.interrupt();clearTimeout(s.timer);stop();listen(s)}}>Interrupt &amp; speak</button>}
 <button onClick={()=>end()}><PhoneOff size={16}/>{hi?'बात बंद करें':'End conversation'}</button></>:<>
 <small>Gemini Live uses Kore’s voice. Starting shares microphone audio and personal spending totals with Google. If Live fails, browser speech and Gemini text take over.</small>
 <button onClick={()=>start()}><Mic size={17}/>{hi?'पैसा से बात करें':'Talk to Paisa'} · Live</button>
 <button onClick={()=>start(true)}>Use browser voice</button></>}
 {error&&<small role="alert">{error}</small>}
 </div>
}

'use client'
import {useEffect,useRef,useState} from 'react'
import {useRouter} from 'next/navigation'
import * as api from '@/app/actions'
import {undoIntent} from '@/lib/voice-undo.mjs'
import {voiceUndo} from './voiceUndo'
import {reminderIntent} from '@/lib/voice-reminder.mjs'
import {voiceReminder} from './voiceReminder'
import {deleteIntent} from '@/lib/voice-delete.mjs'
import {voiceDelete} from './voiceDelete'
import {savedSplitIntent} from '@/lib/saved-split.mjs'
import {splitIntent} from '@/lib/voice-split.mjs'
import {voiceSplit} from './voiceSplit'
import ExpenseReview from './ExpenseReview'
import {purchase,decision,review,editIntent,editPatch,editReview,edited,candidates,clean} from '@/lib/voice-expense.mjs'
import {Mic,PhoneOff} from 'lucide-react'
import {mixedDecision,orderedTurns} from '@/lib/live-input.mjs'
import {connectLive} from './geminiLive'
import {askLedger} from '@/app/assistant'
import {ledgerQuestion,readFeature} from '@/lib/paisa-questions.mjs'
import {converse} from '@/app/voice'
import {accountView} from '@/app/mobile'
import {cash,today,total} from '@/lib/paisa.mjs'

async function groundedAnswer(q,session){
 const intent=ledgerQuestion(q,session.lastLedger)
 if(!intent)return null
 const exact=await askLedger(q,0,session.lastLedger)
 if(exact&&!session.ended&&!intent.missingContext)session.lastLedger=intent.question
 return exact
}

async function answer(q,session,hi){
 const exact=await groundedAnswer(q,session)
 if(exact)return {text:exact,privateAnswer:true}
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
 const router=useRouter()
 const [draft,display]=useState(null)
 const [phase,status]=useState(''),[heard,show]=useState(''),[reply,say]=useState(''),[error,warn]=useState(''),[local,fallback]=useState(false)
 function end(reason=''){
  const s=current.current
  if(s){s.ended=true;current.current=null;s.live?.close();animate(false);clearTimeout(s.timer);s.mic?.abort();stop()}
  display(null);setRunning(false);status('');warn(reason)
 }
 useEffect(()=>{
  function hide(){if(document.hidden)end()}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);end()}
 },[])
 function promptReview(s,text){
  if(s.ended)return
  clearTimeout(s.timer)
  s.prompting=true
  say(text);status('speaking')
  talk(text,hi?'hi-IN':'en-IN',ok=>{
   if(s.ended)return
   s.prompting=false
   if(s.live)status(hi?'सुन रही हूँ…':'Listening…')
   else if(ok||s.draft)s.timer=setTimeout(()=>listen(s),350)
   else end('Voice unavailable.')
  })
 }
 function selectExpense(s,list,row){
  if(row.shared.some(id=>!list.groups.some(g=>g.id===id))){
   s.draft=null;display(null);promptReview(s,hi?'इस ग्रुप की सदस्यता बदल गई है।':'Group membership has changed.');return
  }
  const draft={original:row,name:row.name,amount:row.amount,budget:row.budgetId,group:'keep',groups:list.groups,budgets:[]}
  s.draft={...draft,...editPatch(list.command,draft)}
  display(s.draft)
  promptReview(s,editReview(s.draft,hi))
 }
 // Short-lived session snapshot for rapid follow-ups. The write still
 // locks and verifies the reviewed expense, shares and membership.
 function prepareReview(s){
  s.loadedAt=Date.now()
  s.data=api.voiceReviewData().catch(()=>null)
 }
 async function findSaved(s,q){
  s.saving=true
  try{
   const recent=Date.now()-s.loadedAt<20000?await s.data:null
   const [rows,groups]=recent||await api.voiceReviewData()
   if(s.ended)return
   s.reviewRows=rows
   const options=candidates(q,rows)
   if(!options.length){promptReview(s,hi?'ऐसा सेव किया हुआ खर्च नहीं मिला।':'No matching saved expense.');return}
   const list={options,groups,command:q}
   if(options.length===1)return selectExpense(s,list,options[0])
   s.draft=list;display(list)
   promptReview(s,(hi?'कौन सा खर्च? पहला, दूसरा या तीसरा बोलें। ':'Which expense? Say first, second or third. ')+options.slice(0,3).map((r,i)=>(i+1)+'. '+r.name+', ₹'+Number(r.amount)).join('. '))
  }catch{end('Could not load saved expenses. Nothing changed.')}
  finally{s.saving=false}
 }
 async function expense(s,q,action,seen=s.draft){
  if(s.ended||s.saving||(action&&seen!==s.draft))return true
  if(s.draft?.reminder||(!s.draft&&!action&&reminderIntent(q))){
   await voiceReminder(s,q,action,seen,{hi,display,promptReview,status,refresh(){
    window.dispatchEvent(new Event('ledger-refresh'))
    router.refresh()
   }})
   return true
  }
  const undo=s.draft?.undoing||(!action&&undoIntent(q))
  if(undo||s.draft?.deleting||(!action&&deleteIntent(q))){
   const handle=undo?voiceUndo:voiceDelete
   await handle(s,q,action,seen,{hi,display,promptReview,status,refresh(){
    window.dispatchEvent(new Event('ledger-refresh'))
    router.refresh()
   }})
   return true
  }
  if(!action&&s.draft?.date&&!s.draft.original&&splitIntent(q)){
   q=s.draft.name+' '+s.draft.amount+' '+q
   s.draft=null
   display(null)
  }
  if(s.draft?.split||(!s.draft&&(savedSplitIntent(q)||splitIntent(q)))){
   await voiceSplit(s,q,action,seen,{hi,display,promptReview,status,refresh(){
    window.dispatchEvent(new Event('ledger-refresh'))
    router.refresh()
   }})
   return true
  }
  if(!action&&(s.draft||editIntent(q)||purchase(q))&&mixedDecision(q)){
   if(s.draft&&!s.draft.options){
    s.draft={...s.draft,unclear:true}
    display(s.draft)
   }
   promptReview(s,hi?'दो बातें साथ सुनाई दीं। कुछ सेव नहीं हुआ। एक बार में एक बदलाव बताइए, फिर अलग से पुष्टि करें।':'I heard multiple commands. Nothing saved. Repeat one change, then confirm separately.')
   return true
  }
  if(!s.draft){
   if(editIntent(q)){await findSaved(s,q);return true}
   const parsed=purchase(q)
   if(!parsed)return false
   s.saving=true
   try{
    const [budgets,groups]=await Promise.all([api.budgets(),api.destinations()])
    if(s.ended)return true
    const options=budgets.filter(b=>parsed.match?.test(b.name))
    const budget=options.length===1?options[0].id:budgets.length===1?budgets[0].id:null
    s.draft={name:parsed.name,amount:parsed.amount,budgets,groups,budget,group:groups.length?undefined:null,date:today()}
   }catch{end('Could not load your budgets. Nothing saved.');return true}
   finally{s.saving=false}
  }else{
   const d=s.draft
   if(d.options&&action!=='cancel'&&!/^(cancel|no|नहीं|रद्द करो|nahi|कैंसिल)$/.test(clean(q))){
    const ordinal=['1|first|पहला|pehla','2|second|दूसरा|dusra','3|third|तीसरा|teesra'].findIndex(part=>new RegExp('^('+part+')( वाला| one)?$').test(clean(q)))
    const row=d.options.find(r=>r.id===action?.id)||d.options[ordinal]||d.options.find(r=>String(r.id)===clean(q).replace(/^(id|नंबर) /,''))
    if(row)selectExpense(s,d,row)
    else promptReview(s,hi?'खर्च चुनें या रद्द करें।':'Choose an expense or say cancel.')
    return true
   }
   let choice=action||decision(q,{...d,budgets:d.budgets||[],groups:d.groups||[]})
   if(d.original&&!choice)choice=editPatch(q,d)
   if(d.original&&choice==='save'&&!edited(d)){promptReview(s,editReview(d,hi));return true}
   if(choice==='cancel'){
    s.draft=null;display(null)
    promptReview(s,hi?'रद्द कर दिया।':'Cancelled. Nothing saved.')
    return true
   }
   if(choice==='save'&&seen!==d){
    promptReview(s,d.original?editReview(d,hi):review(d,hi))
    return true
   }
   if(choice==='save'&&!d.unclear&&d.budget&&d.group!==undefined){
    s.saving=true;s.draft=null;display(null)
    status(hi?'सेव हो रहा है…':'Saving…')
    try{
     if(d.original){
      await api.editSavedExpense(d.original,d.amount,d.group)
      const shared=d.group==="keep"?d.original.shared:d.group===null?[]:[d.group]
      const updated={...d.original,amount:d.amount,shared}
      s.loadedAt=Date.now()
      s.data=Promise.resolve([s.reviewRows.map(row=>row.id===updated.id?updated:row),d.groups])
      window.dispatchEvent(new Event('ledger-refresh'))
      router.refresh()
      promptReview(s,hi?'पुराना खर्च अपडेट हो गया।':'Saved expense updated.')
      return true
     }
     if(d.date!==today()){end('The day changed. Please repeat the expense.');return true}
     await api.addExpense(d.budget,{name:d.name,amount:d.amount},d.group)
     prepareReview(s)
     window.dispatchEvent(new Event('ledger-refresh'))
     router.refresh()
     promptReview(s,hi?(d.group?'खर्च सेव और शेयर हो गया।':'खर्च प्राइवेट सेव हो गया।'):(d.group?'Saved and shared.':'Saved privately.'))
    }catch{end('Save could not be verified. Check Transactions before retrying.')}
    finally{s.saving=false}
    return true
   }
   if(!choice){
    s.draft={...d,unclear:true}
    display(s.draft)
    promptReview(s,hi?'बदलाव समझ नहीं आया। सिर्फ सही रकम, बजट या ग्रुप का नाम फिर से बोलें।':'Please repeat just the correct amount, budget or group name. Nothing saved.')
    return true
   }
   if(typeof choice==='object')s.draft={...d,...choice,unclear:false}
  }
  display(s.draft)
  promptReview(s,s.draft.original?editReview(s.draft,hi):!s.draft.budgets.length?(hi?'पहले एक बजट बनाइए।':'Create a budget first.'):review(s.draft,hi))
  return true
 }
 function act(choice){
  const s=current.current
  if(!s?.draft||s.saving||s.draft!==draft)return
  clearTimeout(s.timer);stop();s.prompting=false
  if(s.mic){s.mic.onend=s.mic.onerror=s.mic.onresult=null;s.mic.abort();s.mic=null}
  s.live?.discard()
  s.enqueue('',choice,s.draft)
 }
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
   if(s.ended||e.error==='no-speech')return
   const message=e.error==='not-allowed'?'Allow microphone access to start.':
    e.error==='audio-capture'?'No microphone is available to the browser.':'Browser speech recognition is unavailable.'
   end([s.liveWarning,message].filter(Boolean).join(' '))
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
    if((s.draft||!readFeature(final))&&await expense(s,final))return
    const result=await answer(final,s,hi)
    if(s.ended)return
    const {text,local,privateAnswer}=result
    fallback(!!local);say(text)
    if(!privateAnswer)s.history=(s.history+'\nYou: '+final+'\nPaisa: '+text).slice(-2300)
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
  const s={ended:false,silence:0,history:'',lastLedger:''}
  s.enqueue=orderedTurns(async(q,action,seen)=>{
   if((action||seen||s.draft||!readFeature(q))&&await expense(s,q,action,seen))return true
   if(!action&&!seen&&!s.draft&&!s.saving&&ledgerQuestion(q,s.lastLedger)){
    const response=await groundedAnswer(q,s)
    if(response){promptReview(s,response);return true}
   }
   return false
  },()=>{if(!s.ended)end('Voice interrupted. Check Transactions.')})
  current.current=s;setRunning(true)
  function backup(reason){
   if(s.ended)return
   s.live=null;animate(false);stop();s.prompting=false
   if(reason==='permission')return end('Allow microphone access to start.')
   if(reason==='quota'){
    s.liveWarning=hi?'Gemini Live का quota खत्म हो गया है।':'Gemini Live quota exceeded.'
    warn(s.liveWarning)
   }
   s.Speech=window.SpeechRecognition||window.webkitSpeechRecognition
   if(!s.Speech||!window.speechSynthesis)return end([s.liveWarning,'Browser voice unavailable. Try Chrome.'].filter(Boolean).join(' '))
   routeTo('Browser voice'+(reason?' · Live unavailable ('+reason+')':''))
   listen(s)
  }
  if(browserOnly||!window.AudioContext||!navigator.mediaDevices?.getUserMedia)return backup()
  routeTo('Gemini Live · Kore')
  status(hi?'जुड़ रही हूँ…':'Connecting…')
  const listening=()=>status(hi?'सुन रही हूँ…':'Listening…')
  try{
   s.live=connectLive(hi,{ready:()=>{listening();prepareReview(s)},heard:q=>{
     if(s.prompting){stop();s.prompting=false;listening()}
     show(q)
    },reply:say,end,fail:backup,
    reviewing:q=>!!s.draft||s.saving||!!ledgerQuestion(q,s.lastLedger)||reminderIntent(q)||undoIntent(q)||deleteIntent(q)||savedSplitIntent(q)||splitIntent(q)||editIntent(q)||!!purchase(q),
    review:()=>s.draft||null,
    onTurn:(q,seen)=>s.enqueue(q,null,seen),speaking:on=>{
    if(s.ended||s.prompting)return
    animate(on)
    if(on)status('speaking');else listening()
   }})
  }catch{backup('startup')}
 }
 return <div className="liveTalk">
 {running?<><small>{route}</small><strong role="status">{phase==='speaking'?(hi?'बोल रही हूँ…':'Speaking…'):phase}</strong>
 {heard&&<p>{heard}</p>}{reply&&<p>{reply}</p>}
 <ExpenseReview draft={draft} act={act} hi={hi}/>
 {local&&<small>Gemini unavailable · Basic spending mode</small>}
 {phase==='speaking'&&<button onClick={()=>{const s=current.current;if(s.prompting){s.prompting=false;stop();if(s.live)status(hi?"सुन रही हूँ…":"Listening…");else listen(s);return}if(s.live)return s.live.interrupt();clearTimeout(s.timer);stop();listen(s)}}>Interrupt &amp; speak</button>}
 <button onClick={()=>end()}><PhoneOff size={16}/>{hi?'बात बंद करें':'End conversation'}</button></>:<>
 <small>Try “डिनर के 1800 रुपये रोहन के साथ बाँट दो” or “आज 200 रुपये का पेट्रोल डलवाया”. For a saved group split say “पिछला ग्रुप खर्च बदलो” or “Edit last expense”. Say “Undo” to review group expenses deleted in the last 30 days. Say “rent reminder review karo” to review a due reminder. Review prompts use your browser voice.</small>
 <small>Gemini Live uses Kore’s voice. Starting shares microphone audio and personal spending totals with Google. For splits, expense text and group member names go to Gemini. If Live fails, browser speech and Gemini text take over.</small>
 <button onClick={()=>start()}><Mic size={17}/>{hi?'पैसा से बात करें':'Talk to Paisa'} · Live</button>
 <button onClick={()=>start(true)}>Use browser voice</button></>}
 {error&&<small role="alert">{error}</small>}
 </div>
}

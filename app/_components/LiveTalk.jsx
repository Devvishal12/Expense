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
import {purchase,decision,review,editIntent,editPatch,editReview,edited,candidates,clean,newExpenseIntent,requestedGroup,expenseLocationQuestion,locatedExpense,expenseReceipt,explicitWorkspaceAdd,workspaceLookup} from '@/lib/voice-expense.mjs'
import {Mic,PhoneOff} from 'lucide-react'
import {mixedDecision,orderedTurns} from '@/lib/live-input.mjs'
import {connectLive} from './geminiLive'
import {workspaceReply,confirmWorkspaceExpense} from '@/app/assistant'
import {speakPaisa} from '@/app/voice'
import {ledgerQuestion,readFeature} from '@/lib/paisa-questions.mjs'
import {today} from '@/lib/paisa.mjs'

async function groundedAnswer(q,session){
 const intent=ledgerQuestion(q,session.lastLedger)
 const result=await workspaceReply(q,0,session.lastLedger)
 if(result?.answer&&!session.ended&&!intent?.missingContext)session.lastLedger=intent?.question??q
 return result?.answer??result?.error
}

function voiceHelp(q,hi){
 const hindi=hi||/[\u0900-\u097f]|\b(?:aaj|mera|kitna|kharch|batao)\b/i.test(q)
 return hindi
  ?'सवाल थोड़ा साफ़ बताओ। जैसे आज के खर्चों की लिस्ट, मेरे ग्रुप के नाम, या किसी ग्रुप का नाम लेकर पूछो उसमें कौन-कौन है।'
  :'Try asking “List today’s expenses”, “What are my group names?”, or ask who is in a group by name.'
}

export default function LiveTalk({hi,talk,stop,running,setRunning,animate}){
 const [route,routeTo]=useState('')
 const current=useRef(null)
 const router=useRouter()
 const [draft,display]=useState(null)
 const [phase,status]=useState(''),[heard,show]=useState(''),[reply,say]=useState(''),[error,warn]=useState('')
 function end(reason=''){
  const s=current.current
  if(s){s.ended=true;current.current=null;s.live?.close();s.audio?.pause();animate(false);clearTimeout(s.timer);s.mic?.abort();stop()}
  display(null);setRunning(false);status('');warn(reason)
 }
 useEffect(()=>{
  function hide(){if(document.hidden)end()}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);end()}
 },[])
 async function promptReview(s,text){
  if(s.ended)return
  clearTimeout(s.timer)
  s.prompting=true
  s.live?.pause(true)
  animate(true)
  say(text);status('speaking')
  const lang=hi||/[\u0900-\u097f]/u.test(text)?'hi-IN':'en-IN'
  const turn=Symbol()
  s.speechTurn=turn
  const active=()=>!s.ended&&s.speechTurn===turn
  function finish(ok){
   if(!active())return
   s.audio=null
   s.prompting=false
   s.live?.pause(false)
   animate(false)
   if(s.live)status(hi?'सुन रही हूँ…':'Listening…')
   else if(ok||s.draft)s.timer=setTimeout(()=>listen(s),350)
   else end('Voice unavailable.')
  }
  function browserVoice(){
   if(!active())return
   s.audio=null
   if(s.live)routeTo('Gemini Live transcription · Gemini speech unavailable · Browser voice')
   talk(text,lang,finish)
  }
  if(s.live){
   const speech=await speakPaisa(text,lang).catch(()=>null)
   if(!active())return
   if(speech){
    const audio=new Audio('data:'+speech.mime+';base64,'+speech.data)
    s.audio=audio
    audio.onended=()=>finish(true)
    audio.onerror=()=>{if(s.audio===audio)browserVoice()}
    try{
     await audio.play()
     if(active()&&s.audio===audio)routeTo('Gemini Live · Kore voice')
     return
    }catch{if(!active()||s.audio!==audio)return}
   }
  }
  browserVoice()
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
   const options=candidates(q,rows)
   if(!options.length){promptReview(s,hi?'ऐसा सेव किया हुआ खर्च नहीं मिला।':'No matching saved expense.');return}
   const list={options,groups,command:q}
   if(options.length===1)return selectExpense(s,list,options[0])
   s.draft=list;display(list)
   promptReview(s,(hi?'कौन सा खर्च? पहला, दूसरा या तीसरा बोलें। ':'Which expense? Say first, second or third. ')+options.slice(0,3).map((r,i)=>(i+1)+'. '+r.name+', ₹'+Number(r.amount)).join('. '))
  }catch{end('Could not load saved expenses. Nothing changed.')}
  finally{s.saving=false}
 }
 async function locate(s,q){
  const [rows,groups]=await api.voiceReviewData()
  if(s.ended)return true
  const {row,ambiguous}=locatedExpense(q,rows,s.lastSavedExpenseId)
  if(!row&&!ambiguous){
   const result=await workspaceReply(q,0,s.lastLedger)
   if(!s.ended&&result?.answer){promptReview(s,result.answer);return true}
  }
  promptReview(s,row?expenseReceipt(row,groups,hi):ambiguous?
   (hi?'इस रकम के कई खर्च मिले। खर्च का नाम भी बताइए।':'Several expenses match that amount. Tell me its name too.'):
   (hi?'वह खर्च नहीं मिला। नाम और रकम बताइए।':'I could not find that expense. Tell me its name and amount.'))
  return true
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
  if(!action&&explicitWorkspaceAdd(q)&&!mixedDecision(q)){
   s.draft=null
   display(null)
   s.saving=true
   try{
    const [result,groups]=await Promise.all([workspaceReply(q),api.destinations()])
    if(s.ended)return true
    if(result?.draft){
     s.draft={...result.draft,groups,date:today(),budget:result.draft.groupOnly?-1:result.draft.budget}
     display(s.draft)
     promptReview(s,review(s.draft,hi))
    }else if(!purchase(q)||!result?.unavailable||/paid by|भुगतान|ने दिया/i.test(q)){
     promptReview(s,result?.error??result?.answer??'Tell me the expense title, amount and workspace.')
     return true
    }
    if(result?.draft)return true
   }catch{promptReview(s,'Could not prepare the expense. Nothing was saved.');return true}
   finally{s.saving=false}
  }
  if(!action&&newExpenseIntent(q)){
   s.draft=null
   display(null)
   if(!purchase(q)){
    promptReview(s,hi?'नए खर्च का नाम और रकम बताइए।':'Tell me the new expense name and amount.')
    return true
   }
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
    const destination=requestedGroup(q,groups)
    const group=destination.specified?destination.id:groups.length?undefined:null
    s.draft={name:parsed.name,amount:parsed.amount,budgets,groups,budget,group,date:today()}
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
     if(d.groupOnly){
      const row=await confirmWorkspaceExpense(d)
      window.dispatchEvent(new Event('ledger-refresh'))
      router.refresh()
      promptReview(s,hi?`${row.name}, ₹${Number(row.amount)}, ${row.groupName} में सेव हुआ।`:
       `Saved ${row.name}, ₹${Number(row.amount)}, in ${row.groupName}.`)
      return true
     }
     let id=d.original?.id
     if(d.original){
      await api.editSavedExpense(d.original,d.amount,d.group)
     }else{
      if(d.date!==today()){end('The day changed. Please repeat the expense.');return true}
      const [saved]=await api.addExpense(d.budget,{name:d.name,amount:d.amount},d.group)
      id=saved?.id
     }
     window.dispatchEvent(new Event('ledger-refresh'))
     router.refresh()
     prepareReview(s)
     const fresh=await s.data
     if(!fresh)throw Error('Could not verify saved expense')
     const [rows,groups]=fresh
     const row=rows.find(r=>r.id===id)
     if(!row)throw Error('Saved expense not found')
     s.lastSavedExpenseId=id
     promptReview(s,expenseReceipt(row,groups,hi,d.original?'edit':'add'))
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
   if(typeof choice==='object'){
    if(d.groupOnly&&choice.group===null){
     promptReview(s,hi?'निजी खर्च के लिए पहले बजट बनाएँ।':'Create a personal budget before saving privately.')
     return true
    }
    s.draft={...d,...choice,unclear:false}
   }
  }
  display(s.draft)
  promptReview(s,s.draft.original?editReview(s.draft,hi):!s.draft.budgets.length&&!s.draft.groupOnly?(hi?'पहले एक बजट बनाइए।':'Create a budget first.'):review(s.draft,hi))
  return true
 }
 function act(choice){
  const s=current.current
  if(!s?.draft||s.saving||s.draft!==draft)return
  clearTimeout(s.timer);s.speechTurn=null;s.audio?.pause();s.audio=null;stop();s.prompting=false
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
    if(expenseLocationQuestion(final)){await locate(s,final);return}
    if(!readFeature(final)&&!workspaceLookup(final)&&await expense(s,final))return
    const text=await groundedAnswer(final,s)
    if(!s.ended)promptReview(s,text??voiceHelp(final,hi))
   }catch{if(!s.ended)end('Connection interrupted. Start again.')}
  }
  try{mic.start()}catch{end('Could not start microphone.')}
 }
 function start(browserOnly=false){
  stop();warn('');show('');say('')
  const s={ended:false,silence:0,lastLedger:''}
  s.enqueue=orderedTurns(async(q,action,seen)=>{
   if(!seen&&!s.draft&&/^(stop|end call|goodbye|bye|बस|रुक जाओ|बंद करो)[.!।]?$/i.test(q))return end()
   if(!action&&expenseLocationQuestion(q))return locate(s,q)
   const feature=!action&&(readFeature(q)||workspaceLookup(q))
   if(!feature&&await expense(s,q,action,seen))return true
   if(!action&&!s.saving&&(feature||!seen&&!s.draft)){
    status(hi?'सोच रही हूँ…':'Thinking…')
    const response=await groundedAnswer(q,s)
    if(!s.ended)promptReview(s,response??voiceHelp(q,hi))
   }
   return false
  },()=>{if(!s.ended)end('Voice interrupted. Check Transactions.')})
  current.current=s;setRunning(true)
  function backup(reason){
   if(s.ended)return
   s.live=null;s.speechTurn=null;s.audio?.pause();s.audio=null;animate(false);stop();s.prompting=false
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
  routeTo('Gemini Live · Kore voice')
  status(hi?'जुड़ रही हूँ…':'Connecting…')
  const listening=()=>status(hi?'सुन रही हूँ…':'Listening…')
  try{
   s.live=connectLive(hi,{
    ready:(resumed)=>{
     routeTo('Gemini Live · Kore voice')
     if(resumed&&!s.prompting)status(hi?'फिर जुड़ गई। पिछली अधूरी बात दोहराएँ।':'Reconnected. Repeat anything interrupted.')
     else if(!s.prompting)listening()
     prepareReview(s)
    },
    reconnecting:()=>{
     routeTo('Gemini Live · Reconnecting')
     if(!s.prompting)status(hi?'फिर से जुड़ रही हूँ…':'Reconnecting…')
    },
    heard:show,end,fail:backup,
    review:()=>s.draft||null,
    onTurn:(q,seen)=>s.enqueue(q,null,seen),
   })
  }catch{backup('startup')}
 }
 return <div className="liveTalk">
 {running?<><small aria-live="polite">{route}</small><strong role="status">{phase==='speaking'?(hi?'बोल रही हूँ…':'Speaking…'):phase}</strong>
 {heard&&<p>{heard}</p>}{reply&&<p>{reply}</p>}
 <ExpenseReview draft={draft} act={act} hi={hi}/>
 {phase==='speaking'&&<button onClick={()=>{const s=current.current;if(s.prompting){s.prompting=false;s.speechTurn=null;s.audio?.pause();s.audio=null;stop();animate(false);s.live?.pause(false);if(s.live)status(hi?"सुन रही हूँ…":"Listening…");else listen(s);return}if(s.live)return;clearTimeout(s.timer);stop();listen(s)}}>Interrupt &amp; speak</button>}
 <button onClick={()=>end()}><PhoneOff size={16}/>{hi?'बात बंद करें':'End conversation'}</button></>:<>
 <small>Try “डिनर के 1800 रुपये रोहन के साथ बाँट दो” or “आज 200 रुपये का पेट्रोल डलवाया”. For a saved group split say “पिछला ग्रुप खर्च बदलो” or “Edit last expense”. Say “Undo” to review group expenses deleted in the last 30 days. Say “rent reminder review karo” to review a due reminder. </small>
 <small>Gemini transcribes your microphone and reads Paisa’s reply aloud. The reply text is sent to Gemini for speech. For AI lookups and drafts, recent expenses and workspace member names may also be sent to Gemini. Browser voice is available as a fallback.</small>
 <button onClick={()=>start()}><Mic size={17}/>{hi?'पैसा से बात करें':'Talk to Paisa'} · Live</button>
 <button onClick={()=>start(true)}>Use browser voice</button></>}
 {error&&<small role="alert">{error}</small>}
 </div>
}

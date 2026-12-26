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
import PaisaBrowserAction from './PaisaBrowserAction'
import ExpenseReview from './ExpenseReview'
import {purchase,decision,review,editIntent,editPatch,editReview,edited,candidates,clean,newExpenseIntent,requestedGroup,expenseLocationQuestion,locatedExpense,expenseReceipt,explicitWorkspaceAdd,workspaceLookup,correctWorkspaceDraft} from '@/lib/voice-expense.mjs'
import {Mic,PhoneOff} from 'lucide-react'
import {mixedDecision,orderedTurns} from '@/lib/live-input.mjs'
import {connectLive} from './geminiLive.mjs'
import {workspaceReply,confirmWorkspaceExpense,confirmPaisaTool} from '@/app/assistant'
import {liveTicket,speakPaisa} from '@/app/voice'
import {ledgerQuestion,readFeature} from '@/lib/paisa-questions.mjs'
import {toolConfirmation,toolRequest,workspaceToolIntent,preferWorkspaceTool,nonExpenseToolAction} from '@/lib/paisa-tool-intent.mjs'
import {today} from '@/lib/paisa.mjs'

async function groundedAnswer(q,session){
 const intent=ledgerQuestion(q,session.lastLedger)
 const result=await workspaceReply(q,session.scope??0,session.lastLedger)
 if(result?.answer&&!session.ended&&!intent?.missingContext)session.lastLedger=intent?.question??q
 return result
}

function voiceHelp(q,hi){
 const hindi=hi||/[\u0900-\u097f]|\b(?:aaj|mera|kitna|kharch|batao)\b/i.test(q)
 return hindi
  ?'सवाल थोड़ा साफ़ बताओ। जैसे आज के खर्चों की लिस्ट, मेरे ग्रुप के नाम, या किसी ग्रुप का नाम लेकर पूछो उसमें कौन-कौन है।'
  :'Try asking “List today’s expenses”, “What are my group names?”, or ask who is in a group by name.'
}

export default function LiveTalk({hi,stop,running,setRunning,animate}){
 const [route,routeTo]=useState('')
 const current=useRef(null)
 const router=useRouter()
 const [draft,display]=useState(null)
 const [uiAction,setUiAction]=useState(null)
 const meter=useRef(null)
 const [phase,status]=useState(''),[heard,show]=useState(''),[reply,say]=useState(''),[error,warn]=useState('')
 function end(reason=''){
  const s=current.current
  if(s){s.ended=true;current.current=null;s.live?.close();s.audio?.pause();animate(false);stop()}
  display(null);setUiAction(null);setRunning(false);status('');warn(reason)
 }
 useEffect(()=>{
  function hide(){if(document.hidden)end()}
  document.addEventListener('visibilitychange',hide)
  return ()=>{document.removeEventListener('visibilitychange',hide);end()}
 },[])
 async function promptReview(s,text){
  if(s.ended)return
  s.prompting=true
  s.live?.pause(true)
  animate(true)
  warn('');say(text);status('speaking')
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
   if(!ok)warn(hi?'Gemini की आवाज़ उपलब्ध नहीं है। जवाब नीचे पढ़ें।':'Gemini speech is unavailable. Read the response below.')
   status(s.reconnecting?(hi?'आवाज़ फिर से जुड़ रही है…':'Reconnecting voice…'):(hi?'सुन रही हूँ…':'Listening…'))
  }
  const script=text.length>1400?text.slice(0,1399).replace(/\s+\S*$/u,'')+'…':text
  const speech=await speakPaisa(script,lang).catch(()=>null)
  if(!active())return
  if(!speech){finish(false);return}
  const audio=new Audio('data:'+speech.mime+';base64,'+speech.data)
  s.audio=audio
  audio.onended=()=>finish(true)
  audio.onerror=()=>{if(s.audio===audio)finish(false)}
  try{await audio.play()}catch{if(s.audio===audio)finish(false)}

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
  const latest=s.lastWorkspaceReceipt
  const mentionedAmount=clean(q).match(/\d[\d,]*(?:\.\d+)?/)
  const refersToLatest=/\b(?:just|last|that|it)\b|अभी|ये|इसे|इसको|जो तुमने/u.test(q)||
   (latest?.name&&clean(q).includes(clean(latest.name)))
  if(latest?.groupName&&refersToLatest&&(!mentionedAmount||+mentionedAmount[0].replaceAll(',','')===+latest.amount)){
   promptReview(s,hi?`${latest.name}, ₹${Number(latest.amount)}, ${latest.groupName} में सेव है।`:
    `${latest.name} (₹${Number(latest.amount)}) is in ${latest.groupName}.`)
   return true
  }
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
    const [result,groups]=await Promise.all([workspaceReply(q,s.scope??0),api.destinations()])
    if(s.ended)return true
    if(result?.draft){
     s.draft=result.draft.toolToken?result.draft:{...result.draft,groups,date:today(),budget:result.draft.budget}
     display(s.draft)
     promptReview(s,s.draft.toolToken?s.draft.summary:review(s.draft,hi))
    }else promptReview(s,result?.error??result?.answer??'Tell me the expense title, amount and workspace.')
    return true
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
   if(choice==='save'&&!d.unclear&&(d.budget||d.groupOnly)&&d.group!==undefined){
    s.saving=true;s.draft=null;display(null)
    status(hi?'सेव हो रहा है…':'Saving…')
    try{
     if(d.category){
      if(d.date!==today()){end('The day changed. Please repeat the expense.');return true}
      const row=await confirmWorkspaceExpense(d)
      s.lastSavedExpenseId=row.groupName?undefined:row.id
      s.lastWorkspaceReceipt=row
      window.dispatchEvent(new Event('ledger-refresh'))
      router.refresh()
      const destination=row.groupName||row.budget
      promptReview(s,hi?`${row.name}, ₹${Number(row.amount)}, ${destination} में सेव हुआ।`:
       `Added ${row.name} (₹${Number(row.amount)}) to ${destination}.`)
      return true
     }
     s.lastWorkspaceReceipt=null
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
    const next=correctWorkspaceDraft(d,choice)
    if(!next){
     promptReview(s,hi?'दूसरे ग्रुप के लिए नया खर्च और भुगतान करने वाले का नाम बताइए।':'For another workspace, repeat the expense and name its payer.')
     return true
    }
    s.draft=next
   }
  }
  display(s.draft)
  promptReview(s,s.draft.original?editReview(s.draft,hi):!s.draft.budgets.length&&!s.draft.groupOnly?(hi?'पहले एक बजट बनाइए।':'Create a budget first.'):review(s.draft,hi))
  return true
 }
 function act(choice){
  const s=current.current
  if(!s?.draft||s.saving||s.draft!==draft)return
  s.speechTurn=null;s.audio?.pause();s.audio=null;stop();s.prompting=false
  s.live?.discard()
  s.enqueue('',choice,s.draft)
 }
 function start(){
  stop();warn('');show('');say('')
  const s={ended:false,lastLedger:''}
  s.enqueue=orderedTurns(async(q,action,seen)=>{
   if(!seen&&!s.draft&&/^(stop|end call|goodbye|bye|बस|रुक जाओ|बंद करो)[.!।]?$/i.test(q))return end()
   if(s.draft?.toolToken){
    const choice=action||toolConfirmation(q)
    const d=s.draft
    if(choice==='cancel'){
     s.draft=null;display(null);promptReview(s,hi?'रद्द किया।':'Cancelled.')
     return true
    }
    if(choice==='save'&&seen===d){
     s.draft=null;display(null)
     try{
      const answer=await confirmPaisaTool(d.toolToken)
      window.dispatchEvent(new Event('ledger-refresh'))
      router.refresh()
      promptReview(s,answer)
     }catch{promptReview(s,'Could not confirm the change. Check the current state and try a fresh review.')}
     return true
    }
    promptReview(s,hi?'इस बदलाव की पुष्टि करें या रद्द करें।':'Confirm or cancel this change.')
    return true
   }
   if(!action&&expenseLocationQuestion(q))return locate(s,q)
   const feature=!action&&(readFeature(q)||workspaceLookup(q))
   const existingVoiceFlow=reminderIntent(q)||undoIntent(q)||deleteIntent(q)||savedSplitIntent(q)||splitIntent(q)
   const toolCommand=!s.draft&&!existingVoiceFlow&&(preferWorkspaceTool(q)||
    workspaceToolIntent(q)&&toolRequest(q)&&(!explicitWorkspaceAdd(q)||nonExpenseToolAction(q)))
   if(!feature&&!toolCommand&&await expense(s,q,action,seen))return true
   if(!action&&!s.saving&&(feature||!seen&&!s.draft)){
    status(hi?'सोच रही हूँ…':'Thinking…')
    const response=await groundedAnswer(q,s)
    if(s.ended)return true
    if(response?.uiAction)setUiAction(response.uiAction)
    if(response?.href){end();router.push(response.href);return true}
    if(Number.isSafeInteger(response?.scope)){s.scope=response.scope;s.lastLedger=''}
    if(response?.draft?.toolToken){s.draft=response.draft;display(s.draft);promptReview(s,s.draft.summary);return true}
    promptReview(s,response?.answer??response?.error??voiceHelp(q,hi))
   }
   return false
  },()=>{if(!s.ended)end('Voice interrupted. Check Transactions.')})
  current.current=s;setRunning(true)
  function unavailable(reason){
   if(s.ended)return
   if(reason==='permission')return end('Allow microphone access to start.')
   if(reason==='quota')return end('Gemini Live quota exceeded. You can still use Ask Paisa.')
   end('Gemini Live could not connect. Try again or use Ask Paisa.')
  }
  if(!window.AudioContext||!navigator.mediaDevices?.getUserMedia)return unavailable('microphone')
  routeTo('Gemini Live · Connecting voice…')
  status(hi?'जुड़ रही हूँ…':'Connecting…')
  const listening=()=>status(hi?'सुन रही हूँ…':'Listening…')
  try{
   s.live=connectLive(hi,{
    level:value=>meter.current?.style.setProperty('--level',value),
    ready:(resumed)=>{
     s.reconnecting=false
     routeTo('Gemini Live · Kore voice')
     if(resumed&&!s.prompting)status(hi?'फिर जुड़ गई। पिछली अधूरी बात दोहराएँ।':'Reconnected. Repeat anything interrupted.')
     else if(!s.prompting)listening()
     prepareReview(s)
    },
    reconnecting:()=>{
     s.reconnecting=true
     routeTo('Gemini Live · Reconnecting voice…')
     if(!s.prompting)status(hi?'आवाज़ फिर से जुड़ रही है…':'Reconnecting voice…')
    },
    heard:show,end,fail:unavailable,
    review:()=>s.draft||null,
    onTurn:(q,seen)=>s.enqueue(q,null,seen),
   },liveTicket)
  }catch{unavailable('startup')}
 }
 return <div className="liveTalk">
 {running?<><small aria-live="polite">{route}</small><strong role="status">{phase==='speaking'?(hi?'बोल रही हूँ…':'Speaking…'):phase}</strong>
 {heard&&<p>{heard}</p>}{reply&&<p>{reply}</p>}
 {uiAction&&<PaisaBrowserAction key={uiAction.kind+String(uiAction.code||uiAction.format||uiAction.invoice?.token)} action={uiAction}/>}
 <ExpenseReview draft={draft} act={act} hi={hi}/>
 {(phase==='Listening…'||phase==='सुन रही हूँ…')&&<div className="audioMeter" aria-hidden="true" ref={meter}>
  {[.3,.6,.9,.5,1,.7,.45].map((height,i)=><i key={i} style={{height:height*100+'%'}}/>)}
 </div>}
 {phase==='speaking'&&<button onClick={()=>{
  const s=current.current
  if(!s?.prompting)return
  s.prompting=false;s.speechTurn=null;s.audio?.pause();s.audio=null
  animate(false);s.live?.pause(false)
  status(s.reconnecting?'Reconnecting voice…':hi?'सुन रही हूँ…':'Listening…')
 }}>Interrupt &amp; speak</button>}
 <button onClick={()=>end()}><PhoneOff size={16}/>{hi?'बात बंद करें':'End conversation'}</button></>:<>
 <small>Try “डिनर के 1800 रुपये रोहन के साथ बाँट दो” or “आज 200 रुपये का पेट्रोल डलवाया”. For a saved group split say “पिछला ग्रुप खर्च बदलो” or “Edit last expense”. Say “Undo” to review group expenses deleted in the last 30 days. Say “rent reminder review karo” to review a due reminder. </small>
 <small>Gemini transcribes your microphone and reads Paisa’s reply aloud. The reply text is sent to Gemini for speech. For AI lookups and drafts, recent expenses and workspace member names may also be sent to Gemini.</small>
 <button onClick={()=>start()}><Mic size={17}/>{hi?'पैसा से बात करें':'Talk to Paisa'} · Live</button>
</>}
 {error&&<small role="alert">{error}</small>}
 </div>
}

import * as api from '@/app/actions'
import {correctSplit,verifiedReplacement,groupChoice,splitDecision,splitSummary} from '@/lib/voice-split.mjs'
import {todayIST,validExpense} from '@/lib/expense-review.mjs'

// Only a separate decision on the currently displayed review can write.
export async function voiceSplit(s,q,action,seen,{hi,display,promptReview,status,refresh}){
 const say=(h,en)=>hi?h:en
 const prompt=(draft,message)=>{
  if(s.ended)return
  s.draft=draft
  display(draft)
  promptReview(s,message)
 }
 let draft=s.draft
 const previous=draft?.entry?draft:draft?.previous
 const askAgain=(message)=>{
  if(!previous)return prompt(null,message)
  prompt({...previous,entry:null,previous,question:message},message)
 }
 const reviewChange=(entry,text)=>{
  if(!entry)return askAgain(say('सही सदस्य और हिस्से फिर से बताइए। अभी कुछ सेव नहीं हुआ।','Repeat the correct members and shares. Nothing saved.'))
  const next={...previous,entry,text,corrected:true}
  prompt(next,say('सुधारा हुआ हिसाब। ','Updated split. ')+splitSummary(next,hi))
 }
 const answer=action||splitDecision(q,draft,seen)
 if(answer==='cancel'){
  prompt(null,say('रद्द कर दिया।','Cancelled. Nothing saved.'))
  return
 }
 if(draft?.entry&&(answer==='save'||answer==='repeat')){
  if(answer!=='save'||seen!==draft||!validExpense(draft.entry,draft.names)){
   prompt(draft,splitSummary(draft,hi))
   return
  }
  s.saving=true
  s.draft=null
  display(null)
  status(say('सेव हो रहा है…','Saving…'))
  try{
   await api.saveReviewedExpense(draft.group.id,draft.entry)
   refresh()
   prompt(null,say('खर्च '+draft.group.title+' में सेव हो गया।','Saved in '+draft.group.title+'.'))
  }catch{
   prompt(null,say('सेव की पुष्टि नहीं हुई। दोबारा कोशिश से पहले ग्रुप देखें।','Could not verify this save. Check the group before retrying.'))
  }finally{s.saving=false}
  return
 }
 s.saving=true
 try{
  status(say('सोच रही हूँ…','Paisa AI is thinking...'))
  if(!draft){
   const groups=await api.destinations()
   if(s.ended)return
   if(!groups.length)return prompt(null,say('पहले ग्रुप बनाइए या जॉइन कीजिए।','Create or join a group first.'))
   draft={split:true,groups,text:q,group:groups.length===1?groups[0]:null}
  }else if(action==='choose'){
   draft={split:true,groups:draft.groups,text:draft.text,group:null}
  }else if(!draft.group){
   draft={...draft,group:draft.groups.find(g=>g.id===action?.id)||groupChoice(q,draft.groups)}
  }else if(answer==='repeat'){
   return prompt(draft,draft.question)
  }else{
   const text=draft.text+'\nCorrection or clarification: '+q
   const change=previous?correctSplit(previous,q):null
   if(change&&'entry' in change)return reviewChange(change.entry,text)
   draft={...draft,entry:null,text,change}
  }
  if(!draft.group){
   const list=draft.groups.slice(0,4).map((g,i)=>(i+1)+'. '+g.title).join(', ')
   return prompt(draft,say('किस ग्रुप में बाँटूँ? ','Which group? ')+list)
  }
  s.draft=null
  display(null)
  const {names,me}=await api.voiceGroupMembers(draft.group.id)
  if(s.ended)return
  const res=await fetch('/api/parse-expense',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({text:draft.text,currentDate:todayIST(),currentUser:me,groupMembers:names})})
  const entry=await res.json()
  if(!res.ok)return askAgain(entry.error||'Could not parse expense.')
  if(!validExpense(entry,names)){
   const question=entry.clarificationQuestion||say('रकम और नाम फिर से बताइए।','Please repeat the amount and member names.')
   return prompt({...draft,names,question,entry:null,previous},question)
  }
  if(previous&&draft.change?.kind==='member'){
   return reviewChange(verifiedReplacement(previous,draft.change,entry),draft.text)
  }
  const next={...draft,names,entry,previous:null,corrected:!!previous}
  prompt(next,splitSummary(next,hi))
 }catch{
  askAgain(say('ग्रुप या खर्च समझ नहीं आया। कुछ सेव नहीं हुआ।','Could not prepare the group split. Nothing saved.'))
 }finally{s.saving=false}
}

import {groupUndoOptions,restoreGroupEntry} from '@/app/actions'
import {groupChoice} from '@/lib/voice-split.mjs'
import {undoDecision,undoPrompt} from '@/lib/voice-undo.mjs'

export async function voiceUndo(s,q,action,seen,{hi,display,promptReview,status,refresh}){
 const say=(h,en)=>hi?h:en
 const prompt=(draft,message)=>{
  if(s.ended)return
  s.draft=draft
  display(draft)
  promptReview(s,message)
 }
 const draft=s.draft?.undoing?s.draft:null
 const answer=action||undoDecision(q,draft,seen)
 if(answer==='cancel'||(!draft&&/\b(mat|not|don't|nahi)\b|मत |नहीं/.test(q.toLowerCase()))){
  return prompt(null,say('कुछ वापस नहीं लाया।','Nothing restored.'))
 }
 if(draft?.item&&(answer!=='restore'||seen!==draft)){
  return prompt({...draft},undoPrompt(draft.item,hi))
 }
 s.saving=true
 s.draft=null
 display(null)
 try{
  if(draft?.item){
   const {id,token}=draft.item
   status(say('वापस ला रही हूँ…','Restoring…'))
   await restoreGroupEntry(id,token)
   refresh()
   return prompt(null,say('खर्च ग्रुप में वापस आ गया।','Group expense restored.'))
  }
  status(say('हटाया हुआ खर्च ढूँढ रही हूँ…','Finding deleted expenses…'))
  const groups=draft?.groups||await groupUndoOptions()
  if(!groups.length)return prompt(null,say('वापस लाने के लिए कोई ग्रुप खर्च नहीं मिला।','No deleted group expense available to restore.'))
  const item=groups.length===1?groups[0]:groups.find(g=>g.id===action?.id)||groupChoice(q,groups)
  if(!item){
   const list=groups.slice(0,4).map(g=>g.title+' · '+g.purpose+' ₹'+Number(g.amount))
   return prompt({undoing:true,groups},say('कौन सा ग्रुप? ','Which group? ')+list.join('. '))
  }
  prompt({undoing:true,item},undoPrompt(item,hi))
 }catch{
  prompt(null,say('खर्च वापस लाने की पुष्टि नहीं हुई। ग्रुप और उसकी सदस्यता जाँचें।','Could not verify the restore. Check the group and its members.'))
 }finally{s.saving=false}
}

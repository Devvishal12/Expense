import {destinations,mySavedSplits,deleteGroupEntry} from '@/app/actions'
import {deleteDecision,deletePrompt,deleteChoices,rejectDelete} from '@/lib/voice-delete.mjs'
import {groupChoice} from '@/lib/voice-split.mjs'

export async function voiceDelete(s,q,action,seen,{hi,display,promptReview,status,refresh}){
 const say=(h,en)=>hi?h:en
 const prompt=(draft,message)=>{
  if(s.ended)return
  s.draft=draft
  display(draft)
  promptReview(s,message)
 }
 const draft=s.draft?.deleting?s.draft:null
 const decision=action||deleteDecision(q,draft,seen)
 if(decision==='cancel'||(!action&&rejectDelete(q))){
  return prompt(null,say('कोई खर्च नहीं हटाया।','Nothing deleted.'))
 }
 if(draft?.saved){
  if(decision!=='delete'||seen!==draft){
   return prompt({...draft},deletePrompt(draft,hi))
  }
  s.saving=true
  s.draft=null
  display(null)
  status(say('हटा रही हूँ…','Deleting…'))
  try{
   const deleted=await deleteGroupEntry(draft.group.id,draft.saved.id,draft.saved.version)
   refresh()
   if(!deleted)return prompt(null,say('खर्च या सदस्यता बदल गई। कुछ नहीं हटाया।','Entry or membership changed. Nothing deleted.'))
   prompt(null,say('ग्रुप से खर्च हटा दिया। वापस लाने के लिए अनडू बोलें।','Expense deleted from this group. Say undo to restore it.'))
  }catch{
   prompt(null,say('ग्रुप में जाँच लें कि खर्च हटा या नहीं।','Could not verify deletion. Check your group.'))
  }finally{s.saving=false}
  return
 }
 s.saving=true
 s.draft=null
 display(null)
 try{
  status(say('खर्च ढूँढ रही हूँ…','Finding your expense…'))
  const groups=draft?.groups||await destinations()
  if(s.ended)return
  if(!groups.length)return prompt(null,say('आपका कोई ग्रुप नहीं मिला।','No groups found.'))
  const select=list=>list.find(x=>x.id===action?.id)||groupChoice(q,list)
  const group=draft?.group||(groups.length===1?groups[0]:draft&&select(groups))
  const state={deleting:true,split:true,editing:true,groups,group,text:draft?.text||q}
  if(!group)return prompt(state,say('किस ग्रुप से हटाना है? ','Which group? ')+groups.slice(0,4).map(g=>g.title).join(', '))
  let saved
  if(draft?.options){
   const selected=select(draft.options.map(x=>({title:x.entry.title,id:x.id})))
   saved=draft.options.find(x=>x.id===selected?.id)
   if(!saved)return prompt(draft,say('एक खर्च चुनें या रद्द करें।','Choose one entry or cancel.'))
  }else{
   const options=deleteChoices(state.text,await mySavedSplits(group.id,true))
   if(!options.length)return prompt(null,say('आपका ऐसा कोई खर्च नहीं मिला।','No matching expense of yours.'))
   if(options.length>1){
    const list=options.slice(0,3).map(x=>x.entry.title+' ₹'+x.entry.totalAmount+' '+x.entry.date)
    return prompt({...state,options},say('पहला, दूसरा या तीसरा खर्च? ','First, second or third expense? ')+list.join('. '))
   }
   saved=options[0]
  }
  const review={...state,saved}
  prompt(review,deletePrompt(review,hi))
 }catch{
  prompt(null,say('खर्च नहीं मिल पाया। कुछ नहीं हटाया।','Could not load expenses. Nothing deleted.'))
 }finally{s.saving=false}
}

import {groupUndoOptions,restoreGroupEntry,personalUndoOptions,restorePersonalEntry} from '@/app/actions'
import {clean} from '@/lib/voice-expense.mjs'
import {personalUndo,undoDecision,undoPrompt,undoMatches,pageSize} from '@/lib/voice-undo.mjs'

export async function voiceUndo(s,q,action,seen,{hi,display,promptReview,status,refresh}){
 const say=(h,en)=>hi?h:en
 const prompt=(draft,message)=>{
  if(s.ended)return
  s.draft=draft
  display(draft)
  promptReview(s,message)
 }
 const draft=s.draft?.undoing?s.draft:null
 const personal=draft?.personal??personalUndo(q)
 const answer=action||undoDecision(q,draft,seen)
 if(answer==='cancel'||(!draft&&/\b(mat|not|don't|nahi)\b|मत |नहीं/.test(q.toLowerCase()))){
  return prompt(null,say('कुछ वापस नहीं लाया।','Nothing restored.'))
 }
 const command=clean(q)
 const back=action==='back'||/^(back|list|all entries|वापस|लिस्ट|पूरी लिस्ट|सूची)$/.test(command)
 if(!back&&draft?.item&&(answer!=='restore'||seen!==draft)){
  return prompt({...draft},undoPrompt(draft.item,hi))
 }
 s.saving=true
 s.draft=null
 display(null)
 try{
  if(!back&&draft?.item){
   const {id,token}=draft.item
   status(say('वापस ला रही हूँ…','Restoring…'))
   if(personal) await restorePersonalEntry(id,token)
   else await restoreGroupEntry(id,token)
   refresh()
   if(personal)return prompt(null,say('खर्च आपके निजी बजट में वापस आ गया।','Personal expense restored.'))
   return prompt(null,say('खर्च ग्रुप में वापस आ गया।','Group expense restored.'))
  }
  status(say('हटाया हुआ खर्च ढूँढ रही हूँ…','Finding deleted expenses…'))
  const all=draft?.all||await (personal?personalUndoOptions():groupUndoOptions())
  if(personal)for(const row of all){
   const date=new Date(row.created_at)
   row.day=Number.isFinite(+date)?new Date(+date+19800000).toISOString().slice(0,10):row.created_at
  }
  if(!all.length)return prompt(null,say('पिछले 30 दिनों में इस तरह का कोई खर्च वापस लाने के लिए नहीं मिला।','No matching deleted expenses from the past 30 days.'))
  const step=!draft?.rows?0:action==='next'||/^(next|next page|more|अगला|आगे|अगला पेज|और दिखाओ)$/.test(command)?1:
   action==='prev'||/^(previous|previous page|पीछे|पिछला पेज)$/.test(command)?-1:0
  const base=back?all:draft?.rows||all
  const matches=step||back?base:action?.token?base.filter(x=>x.token===action.token):undoMatches(q,base,draft?.page)
  if(matches.length===1&&!step&&!back){
   const item=matches[0]
   if(personal&&!item.id)return prompt(null,say('मूल बजट हट चुका है। रीसायकल बिन में दूसरा बजट चुनकर खर्च वापस लाएँ।','The original budget was deleted. Open Recycle Bin to choose another budget and restore this expense.'))
   return prompt({undoing:true,personal,item,all},undoPrompt(item,hi))
  }
  const rows=matches.length?matches:all
  const page=step?Math.min(Math.ceil(rows.length/pageSize)-1,Math.max(0,draft.page+step)):0
  const start=page*pageSize
  const items=rows.slice(start,start+pageSize)
  const list=items.map((x,i)=>(start+i+1)+'. '+x.title+', '+x.purpose+' ₹'+Number(x.amount)+', '+x.day)
  const hint=say('नंबर बोलें','Say the number')+(start+pageSize<rows.length?say(' या आगे बोलें',' or say next'):'')
  const prefix=matches.length?'':say('मेल नहीं मिला। ','No match. ')
  prompt({undoing:true,personal,all,rows,items,page,start},prefix+list.join('. ')+'. '+hint)
 }catch{
  if(personal)return prompt(null,say('खर्च वापस नहीं आ सका। रीसायकल बिन में खर्च और बजट जाँचें।','Could not restore this expense. Check the expense and budget in Recycle Bin.'))
  prompt(null,say('खर्च वापस लाने की पुष्टि नहीं हुई। ग्रुप और उसकी सदस्यता जाँचें।','Could not verify the restore. Check the group and its members.'))
 }finally{s.saving=false}
}

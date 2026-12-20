import {voiceReminderData,confirmVoiceReminder} from '@/app/websitePaisa'
import {reminderDates} from '@/lib/website-alerts.mjs'
import {reminderDecision,namedReminders,spokenIndex} from '@/lib/voice-reminder.mjs'
import {today} from '@/lib/paisa.mjs'

export async function voiceReminder(s,q,action,seen,{hi,display,promptReview,status,refresh}){
 const t=(en,h)=>hi?h:en
 function prompt(draft,message){
  if(s.ended)return
  s.draft=draft
  display(draft)
  promptReview(s,message)
 }
 function review(draft){
  const budget=draft.budgets.find(b=>b.id===draft.budget)
  const details=draft.name+', '+draft.date+(draft.amount?', ₹'+draft.amount:'')+'. '
  const choices=draft.budgets.map((b,i)=>(i+1)+'. '+b.name).join(', ')
  prompt(draft,details+(!draft.amount?t('What amount should I use?','कितनी रकम दर्ज करूँ?'):
   !budget?t('Choose a budget by name or number. ','बजट का नाम या नंबर बोलें। ')+choices:
   t('Personal budget '+budget.name+'. Save this expense? Say yes or no.','निजी बजट '+budget.name+'। खर्च सेव करूँ? हाँ या नहीं बोलें।')))
 }
 function select(item,budgets){
  const budget=budgets.find(b=>b.id===item.template?.budget)?.id??(budgets.length===1?budgets[0].id:null)
  review({reminder:true,id:item.id,due:item.due,date:item.due,name:item.label,amount:item.template?.amount??'',budget,budgets})
 }
 const draft=s.draft?.reminder?s.draft:null
 const choice=action||reminderDecision(q,draft??{budgets:[]},seen)
 if(choice==='cancel')return prompt(null,t('Nothing saved.','कुछ सेव नहीं हुआ।'))
 if(draft?.items){
  const named=namedReminders(q,draft.items)
  const item=action?.id?draft.items.find(row=>row.id===action.id):
   draft.items[spokenIndex(q)]??(named.length===1?named[0]:null)
  return item?select(item,draft.budgets):prompt(draft,t('Say the reminder name or number.','रिमाइंडर का नाम या नंबर बोलें।'))
 }
 if(draft&&choice!=='save'){
  const patch=choice?.budget && draft.budgets.some(b=>b.id===choice.budget)?{budget:choice.budget}:
   choice?.amount?{amount:choice.amount}:{}
  return review({...draft,...patch})
 }
 if(draft&&(seen!==draft||!draft.amount||!draft.budget))return review({...draft})
 s.saving=true
 try{
  if(draft){
   status(t('Saving…','सेव कर रही हूँ…'))
   const result=await confirmVoiceReminder(draft)
   if(result.conflict)return prompt(null,t('This reminder changed or is already complete. Open it again to check.','रिमाइंडर बदल गया है या पूरा हो चुका है। दोबारा खोलकर जाँचें।'))
   refresh()
   return prompt(null,t('Personal expense saved. Reminder complete.','निजी खर्च सेव हो गया। रिमाइंडर पूरा हुआ।'))
  }
  const {reminders,budgets}=await voiceReminderData()
  if(s.ended)return
  const day=today()
  const items=reminders.map(item=>({...item,due:reminderDates(item,day).due})).filter(item=>item.due)
  if(!items.length)return prompt(null,t('There are no due reminders.','कोई रिमाइंडर देय नहीं है।'))
  if(!budgets.length)return prompt(null,t('Create a personal budget before saving a reminder expense.','रिमाइंडर का खर्च सेव करने से पहले निजी बजट बनाएँ।'))
  const named=namedReminders(q,items)
  if(named.length===1)return select(named[0],budgets)
  const options=named.length?named:items
  const list=options.slice(0,5).map((r,i)=>(i+1)+'. '+r.label).join(', ')
  prompt({reminder:true,items:options,budgets},t('Choose a due reminder by name or number. ','देय रिमाइंडर का नाम या नंबर बोलें। ')+list)
 }catch{
  prompt(null,t('Could not verify the reminder expense. Check Settings and Transactions.','रिमाइंडर का खर्च सत्यापित नहीं हुआ। सेटिंग्स और लेनदेन देखें।'))
 }finally{s.saving=false}
}

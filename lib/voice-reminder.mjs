import {clean,decision} from './voice-expense.mjs'
import {mixedDecision} from './live-input.mjs'

export const reminderIntent=text=>/\b(?:recurring|reminders?|due bills?)\b|रिमाइंडर|रिमाइन्डर|रीमाइंडर|रिमाइंडर्स|रिकरिंग|देय बिल/.test(clean(text))

const aliases={किराया:'rent',किराये:'rent',किराए:'rent',रेंट:'rent',kiraya:'rent',वाईफाई:'wifi',इंटरनेट:'internet',बिजली:'electricity',bijli:'electricity'}
const words=text=>clean(text).normalize('NFC').replace(/वाई[\s-]+फाई|wi[\s-]+fi/gi,'wifi')
 .split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map(word=>aliases[word]||word)
export function namedReminders(text,rows){
 const command=' '+words(text).join(' ')+' '
 return rows.filter(row=>command.includes(' '+words(row.label).join(' ')+' '))
}

export function spokenIndex(text){
 const q=clean(text).replace(/^(?:number|नंबर|option|विकल्प) /,'').replace(/ (?:वाला|वाली|one)$/,'')
 if(/^\d{1,2}$/.test(q))return Number(q)-1
 return ['पहला|pehla|first|एक|ek|one','दूसरा|dusra|doosra|second|दो|do|two','तीसरा|teesra|third|तीन|teen|three','चौथा|chautha|fourth|चार|chaar|four']
  .findIndex(part=>new RegExp('^(?:'+part+')$').test(q))
}

export function reminderDecision(text,draft,seen){
 const q=clean(text)
 if(!draft.amount && /^\d{1,10}(\.\d{1,2})?$/.test(q) && +q>0)return {amount:q}
 const choice=decision(text,{...draft,group:null,groups:[]})
 if(choice==='cancel')return choice
 if(mixedDecision(text))return null
 if(choice==='save')return seen===draft&&draft.amount&&draft.budget?'save':null
 if(choice?.amount||choice?.budget)return choice
 if(draft.amount&&!draft.budget){
  const budget=draft.budgets[spokenIndex(text)]
  if(budget)return {budget:budget.id}
 }
 return null
}

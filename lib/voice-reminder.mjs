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

function budgetCorrection(q,budgets) {
 const target=q.replace(/^.*?\s+(?:नहीं|नही|nahi|nahin|की जगह|ki jagah)\s+/u,'')
 const explicit=/budget|बजट|mein| में |change|बदल|रख/u.test(target)
 if(!explicit&&target!==q)return null
 const name=target
  .replace(/^(?:change (?:the )?budget to|switch to|use|budget|बजट) +/u,'')
  .replace(/^(?:बजट बदलकर|budget badal kar) +/u,'')
  .replace(/ (?:बजट|budget)? *(?:में|mein|me) *(?:डालो|डाल दो|रखो|रख दो|कर दो|करो|dalo|daal do|rakho|rakh do|kar do|karo)?$/u,'')
  .replace(/ (?:budget|बजट) *(?:करो|कर दो|karo|kar do)?$/u,'')
  .trim()
 const spoken=words(name).join(' ')
 const matches=budgets.filter(b=>words(b.name).join(' ')===spoken)
 return matches.length===1?{budget:matches[0].id}:null
}

export function reminderDecision(text,draft,seen){
 const q=clean(text)
 if(mixedDecision(text))return null
 if(!draft.amount && /^\d{1,10}(\.\d{1,2})?$/.test(q) && +q>0)return {amount:q}
 const budgetPatch=budgetCorrection(q,draft.budgets)
 if(budgetPatch)return budgetPatch
 const amountInput=q.includes(' नहीं ')||q.includes(' nahi ')?q:
  q.replace(/^.*? (?:का|की|ka|ki) (?=\d|रकम|अमाउंट|amount)/u,'')
 const choice=decision(amountInput,{...draft,group:null,groups:[]})
 if(choice==='cancel')return q===amountInput?choice:null
 if(choice==='save')return q===amountInput&&seen===draft&&draft.amount&&draft.budget?'save':null
 if(choice?.amount)return choice
 if(draft.amount&&!draft.budget){
  const budget=draft.budgets[spokenIndex(text)]
  if(budget)return {budget:budget.id}
 }
 return null
}

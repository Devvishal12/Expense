import {changedSplit,previousSplit} from './saved-split.mjs'
import {clean,decision} from './voice-expense.mjs'
import {validExpense,resize} from './expense-review.mjs'

export function splitIntent(text){
 const q=clean(text)
 return /\b(?:split|baanto|banto|baant|baat do|baat lo|baatna|baantna|baantdo|divide|share equally|settle up)\b|स्प्लिट|स्पलिट|बाँट|बांट|बाट दो|बाँटो|बाँट दो|बांटना|बांटो|बांटें|बाँटना|डिवाइड|बाँटें|बराबर कर|हिस्सों में/.test(q)||
   /group expense|ग्रुप (?:का )?खर्च|ग्रुप एक्सपेंस/.test(q)
}
export function groupChoice(text,groups){
 const q=clean(text)
 const ordinal=['पहला|पहले|first|pehla|1','दूसरा|दूसरे|second|dusra|2','तीसरा|तीसरे|third|teesra|3']
 const i=ordinal.findIndex(x=>new RegExp('^('+x+')( वाला)?$').test(q))
 if(i>=0)return groups[i]
 const choice=decision(q,{groups,budgets:[]})
 return groups.find(g=>g.id===choice?.group)
}
export function splitDecision(text,draft,seen){
 const q=clean(text)
 const answer=decision(q,{groups:[],budgets:[],group:1,budget:1})
 if(answer==='cancel'||/^(नहीं करना|रद्द|कैंसल|cancel it|mat karo)$/.test(q))return 'cancel'
 if(answer==='save'||/^(हाँ सेव कर दो|हां सेव कर दो|haan kar do|yes confirm|confirm karo|कन्फर्म करो)$/.test(q)){
  return draft===seen&&draft?.entry&&validExpense(draft.entry,draft.names)&&(!draft.saved||changedSplit(draft.saved,draft.entry,draft.names))?'save':'repeat'
 }
 return 'describe'
}
export function splitSummary({entry:e,group,saved,names},hi){
 if(saved&&!changedSplit(saved,e,names)){
  return group.title+', '+e.title+', '+e.date+'. '+previousSplit(saved,hi)+(saved.manual?
   (hi?'नई रकम बताइए।':'Tell me the new total.'):(hi?'सही रकम या सदस्य बताइए।':'Tell me the correct amount or member.'))
 }
 const paid=e.paidBy.map(x=>x.member+' ₹'+x.amount).join(', ')
 const owes=e.splits.map(x=>x.member+' ₹'+x.owes).join(', ')
 const prefix=(saved?previousSplit(saved,hi)+(hi?'अब ':'Now '):'')+group.title+', '+e.title+', ₹'+e.totalAmount+', '+e.date+'. '
 const label=e.splitType==='settlement'?(hi?'प्राप्तकर्ता':'Received by'):(hi?'हिस्से':'Shares')
 return prefix+(hi?'भुगतान ':'Paid by ')+paid+'. '+label+' '+owes+'. '+(hi?'ग्रुप में सेव करूँ? हाँ या नहीं बोलें।':'Save to this group? Say yes or no.')
}

// Apply a participant substitution to the reviewed shares only. The person
// who paid may also have a share, but changing a share must not move payment.
function replaceShare(entry,from,to,names){
 if(!entry.splits.some(x=>x.member===from)||entry.splits.some(x=>x.member===to))return null
 const splits=entry.splits.map(x=>x.member===from?{...x,member:to}:x)
 const next={...entry,splits}
 return validExpense(next,names)?next:null
}

export function correctSplit(draft,text){
 const {entry,names}=draft
 const q=clean(text.trim()).replace(/[,।]+(?!\d)/g,' ').replace(/\s+/g,' ').trim()
 const pair=q.split(/ (?:nahi|nahin|nai|नहीं|नही|की जगह|ki jagah) /)
 if(pair.length===2&&!/\d|paid|payer|भुगतान|दिया|पे किया/.test(q)){
  const lookup=part=>names.find(n=>clean(n)===part)
  const from=lookup(pair[0])
  const target=pair[1].replace(/^(?:बल्कि |instead )/,'').replace(/ (?:ke saath|ke sath|के साथ|se|से|को|ko|split|स्प्लिट|mein|में)(?: .*|$)/,'')
  const to=lookup(target)
  if(from&&to)return {entry:replaceShare(entry,from,to,names),kind:'member'}
  // For different scripts let Gemini resolve spelling, then verify the
  // proposed change against the original shares before applying it.
  return {kind:'member',from,to}
 }
 const amount=decision(q,{groups:[],budgets:[]})?.amount
 if(amount&&(!pair[1]||/^[₹\d,. ]+(?:रुपये|रुपए|rs|rupees|rupaye)?$/.test(pair[0]))){
  const next=resize(entry,Number(amount))
  return {kind:'amount',entry:validExpense(next,names)?next:null}
 }
 return {kind:'other'}
}

export function verifiedReplacement(draft,change,parsed){
 if(!validExpense(parsed,draft.names))return null
 const previous=draft.entry.splits
 const removed=previous.filter(x=>!parsed.splits.some(y=>x.member===y.member))
 const added=parsed.splits.filter(x=>!previous.some(y=>x.member===y.member))
 if(removed.length!==1||added.length!==1)return null
 const from=removed[0].member,to=added[0].member
 if((change.from&&change.from!==from)||(change.to&&change.to!==to))return null
 return replaceShare(draft.entry,from,to,draft.names)
}

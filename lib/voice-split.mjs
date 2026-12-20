import {clean,decision} from './voice-expense.mjs'
import {validExpense} from './expense-review.mjs'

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
  return draft===seen&&draft?.entry&&validExpense(draft.entry,draft.names)?'save':'repeat'
 }
 return 'describe'
}
export function splitSummary({entry:e,group},hi){
 const paid=e.paidBy.map(x=>x.member+' ₹'+x.amount).join(', ')
 const owes=e.splits.map(x=>x.member+' ₹'+x.owes).join(', ')
 const prefix=group.title+', '+e.title+', ₹'+e.totalAmount+', '+e.date+'. '
 const label=e.splitType==='settlement'?(hi?'प्राप्तकर्ता':'Received by'):(hi?'हिस्से':'Shares')
 return prefix+(hi?'भुगतान ':'Paid by ')+paid+'. '+label+' '+owes+'. '+(hi?'ग्रुप में सेव करूँ? हाँ या नहीं बोलें।':'Save to this group? Say yes or no.')
}

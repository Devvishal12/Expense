import test from 'node:test'
import assert from 'node:assert/strict'
import {groupChoice,splitIntent,splitDecision,splitSummary} from '../lib/voice-split.mjs'
const draft={split:true,group:{title:'Trip'},names:['Ananya','Rohan'],entry:{
 title:'Dinner',totalAmount:1800,category:'Food & Drinks',currency:'INR',date:'2026-04-30',splitType:'equal',
 paidBy:[{member:'Ananya',amount:1800}],splits:[{member:'Ananya',owes:900},{member:'Rohan',owes:900}],
 needsClarification:false,unrecognizedMembers:[],clarificationQuestion:null}}
test('Hindi and Hinglish splits stay separate from personal entries',()=>{
 for(const q of ['Dinner 1800 split with Rohan','डिनर के 1800 रुपये रोहन के साथ बाँट दो','कल कैब 450 स्प्लिट करो','sab me baant do'])assert.ok(splitIntent(q))
 for(const q of ['आज 200 का पेट्रोल','edit last expense group to Family'])assert.ok(!splitIntent(q))
 const groups=[{title:'Trip',id:8},{title:'Family',id:9}]
 assert.equal(groupChoice('दूसरा ग्रुप',groups).id,9)
 assert.equal(groupChoice('Trip',groups).id,8)
 assert.equal(groupChoice('हाँ',groups),undefined)
})
test('standalone approval applies only to the same complete and balanced review',()=>{
 for(const q of ['हाँ।','haan','yes','कन्फर्म करो'])assert.equal(splitDecision(q,draft,draft),'save')
 for(const seen of [null,undefined,{...draft}])assert.equal(splitDecision('yes',draft,seen),'repeat')
 for(const entry of [null,{...draft.entry,needsClarification:true},{...draft.entry,totalAmount:1500}]){
  const d={...draft,entry}
  assert.equal(splitDecision('हाँ',d,d),'repeat')
 }
 assert.equal(splitDecision('हाँ, 1800 नहीं 2000',draft,draft),'describe')
 assert.equal(splitDecision('नहीं',draft,draft),'cancel')
 assert.match(splitSummary(draft,true),/Trip.*1800.*Ananya.*Rohan ₹900.*सेव/)
})

import {correctSplit,verifiedReplacement} from '../lib/voice-split.mjs'
test('member then amount correction preserves payer and invalidates both old approvals',()=>{
 const first={...draft,names:[...draft.names,'Meera']}
 const changed=correctSplit(first,'Rohan nahi Meera ke saath split karo')
 assert.deepEqual(changed.entry.splits.map(x=>x.member),['Ananya','Meera'])
 assert.deepEqual(changed.entry.paidBy,first.entry.paidBy)
 const second={...first,entry:changed.entry}
 const final={...second,entry:correctSplit(second,'१८०० नहीं १५०० रुपये थे।').entry}
 assert.deepEqual(final.entry.splits,[{member:'Ananya',owes:750},{member:'Meera',owes:750}])
 assert.equal(final.entry.paidBy[0].amount,1500)
 for(const stale of [first,second,null])assert.equal(splitDecision('हाँ',final,stale),'repeat')
 assert.equal(splitDecision('हाँ',final,final),'save')
 assert.equal(first.entry.totalAmount,1800)
})
test('cross-script member lookup cannot rewrite amounts or add a third share',()=>{
 const d={...draft,names:[...draft.names,'Meera']}
 const change=correctSplit(d,'रोहन नहीं मीरा के साथ स्प्लिट करो।')
 assert.equal(change.kind,'member')
 const parsed=correctSplit(d,'Rohan nahi Meera').entry
 assert.equal(verifiedReplacement(d,change,d.entry),null)
 assert.equal(verifiedReplacement(d,change,{...parsed,needsClarification:true}),null)
 assert.deepEqual(verifiedReplacement(d,change,{...parsed,paidBy:[{member:'Meera',amount:1800}]}),parsed)
 assert.equal(correctSplit(d,'Rohan nahi Ananya').entry,null)
})

import {savedSplitIntent,choices,changedSplit,requestedChange} from '../lib/saved-split.mjs'
test('saved group edits select an existing expense and never approve unchanged or stale reviews',()=>{
 for(const q of ['पिछला ग्रुप खर्च बदलो','ग्रुप का पिछला खर्च बदलो','edit last group expense','last split mein Rohan nahi Meera','लास्ट ग्रुप एक्सपेंस चेंज करो'])assert.ok(savedSplitIntent(q))
 for(const q of ['Dinner split with Rohan','पिछला खर्च बदलो','change last expense group to Car'])assert.ok(!savedSplitIntent(q))
 const saved={id:13,entry:draft.entry}
 const rows=[saved,{id:9,entry:{...draft.entry,title:'Taxi'}}]
 assert.deepEqual(choices('edit group expense',rows),rows)
 assert.deepEqual(choices('edit last group expense',rows),[saved])
 assert.deepEqual(choices('edit group expense id 9',rows),[rows[1]])
 assert.equal(requestedChange('पिछला ग्रुप खर्च 1500 कर दो'),'1500.00')
 const old={...draft,saved,names:[...draft.names,'Meera']}
 assert.equal(splitDecision('हाँ',old,old),'repeat')
 const next={...old,entry:correctSplit(old,'Rohan nahi Meera ke saath').entry}
 assert.equal(splitDecision('हाँ',next,old),'repeat')
 assert.equal(splitDecision('हाँ',next,next),'save')
 assert.equal(changedSplit(saved,{...next.entry,date:'2026-01-10'},next.names),false)
 assert.equal(changedSplit(saved,{...next.entry,paidBy:[{member:'Rohan',amount:1800}]},next.names),false)
})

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

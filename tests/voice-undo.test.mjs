import {test} from 'node:test'
import assert from 'node:assert/strict'
import {undoIntent,undoDecision,undoPrompt} from '../lib/voice-undo.mjs'
test('Hindi and Hinglish undo requests start a review, never confirm it',()=>{
 const draft={undoing:true,item:{title:'Trip',purpose:'Dinner',amount:'1800.00',day:'2026-01-01',splits:[{member:'Meera',owes:900}]}}
 for(const q of ['Undo','restore my deleted group expense','ग्रुप खर्च वापस लाओ','अनडू करो','डिलीट किया हुआ खर्च रिस्टोर करो']){
  assert.ok(undoIntent(q))
  assert.equal(undoDecision(q,draft,draft),'repeat')
 }
 for(const q of ['हाँ','हाँ, वापस लाओ।','yes restore it','haan']){
  assert.equal(undoDecision(q,draft,draft),'restore')
  assert.equal(undoDecision(q,draft,null),'repeat')
  assert.equal(undoDecision(q,draft,{...draft}),'repeat')
 }
 assert.equal(undoDecision('नहीं',draft,draft),'cancel')
 assert.equal(undoDecision('yes delete it',draft,draft),'repeat')
 assert.match(undoPrompt(draft.item,true),/Trip.*Dinner.*1800.*Meera.*900/)
})

import {undoMatches} from '../lib/voice-undo.mjs'
test('selects older expenses in the same group by amount, ID, title or spoken number',()=>{
 const rows=Array.from({length:8},(_,i)=>({title:'Goa',amount:i===2?'450.00':'1800.00',expense:20-i,purpose:i===2?'Cab':'Dinner',day:'2026-11-22',deleted:'2026-12-01 12:30'}))
 for(const q of ['restore 450 rupees','₹450 वाला वापस लाओ','कैब वापस लाओ','number 3','तीसरा','ID 18'])assert.deepEqual(undoMatches(q,rows),[rows[2]])
 assert.equal(undoMatches('पहला',rows,1)[0],rows[4])
 assert.equal(undoMatches('नंबर 7',rows,1)[0],rows[6])
 assert.equal(undoMatches('restore dinner',rows).length,7)
 assert.equal(undoMatches('last 30 days deleted expenses',rows).length,8)
 assert.deepEqual(undoMatches('restore ₹999',rows),[])
})

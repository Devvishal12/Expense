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

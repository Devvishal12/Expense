import test from 'node:test'
import assert from 'node:assert/strict'
import {deleteDecision,deleteIntent,deleteChoices,deletePrompt,rejectDelete} from '../lib/voice-delete.mjs'
const rows=[{id:12,entry:{title:'Dinner',totalAmount:1800,date:'2026-01-01'}},{id:11,entry:{title:'Cab',totalAmount:450,date:'2026-01-02'}}]
const review={deleting:true,group:{title:'Goa'},saved:rows[0]}
test('Hindi and Hinglish deletion selects a single reviewed group expense',()=>{
 for(const q of ['पिछला ग्रुप खर्च डिलीट करो','मेरा पिछला ग्रुप खर्च हटा दो','delete last group expense','group ka kharcha hata do','remove saved split'])assert.ok(deleteIntent(q))
 for(const q of ['delete group','edit last group expense','delete personal expense','Rohan ko split se hata do'])assert.ok(!deleteIntent(q))
 assert.deepEqual(deleteChoices('delete group expense',rows),rows)
 assert.deepEqual(deleteChoices('पिछला ग्रुप खर्च हटा दो',rows),[rows[0]])
 assert.deepEqual(deleteChoices('delete group expense 450 rupees',rows),[rows[1]])
 assert.deepEqual(deleteChoices('delete group expense id 32',rows),[])
 assert.match(deletePrompt(review,true),/Goa.*Dinner.*1800.*2026-01-01/)
})
test('approval is separate and scoped to the same review',()=>{
 for(const q of ['yes','हाँ','हाँ, डिलीट कर दो।','haan delete karo']){
  assert.equal(deleteDecision(q,review,review),'delete')
  assert.equal(deleteDecision(q,review,{...review}),'repeat')
  assert.equal(deleteDecision(q,review,null),'repeat')
 }
 for(const q of ['हाँ और दूसरा भी','save it','yes no','yes delete all','हाँ 200 नहीं 300'])assert.notEqual(deleteDecision(q,review,review),'delete')
 for(const q of ['नहीं','cancel','मत हटाओ','no'])assert.equal(deleteDecision(q,review,review),'cancel')
 for(const q of ['सभी ग्रुप खर्च डिलीट करो','delete all group expenses','ग्रुप खर्च मत हटाओ'])assert.ok(rejectDelete(q))
})

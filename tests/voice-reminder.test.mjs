import {test} from 'node:test'
import assert from 'node:assert/strict'
import {reminderIntent,namedReminders,reminderDecision,spokenIndex} from '../lib/voice-reminder.mjs'

test('voice reminder recognizes Hindi and Hinglish names and keeps duplicates available',()=>{
 const rent={label:'Rent'},wifi={label:'Wi-Fi'}
 assert.ok(reminderIntent('किराये का रिमाइंडर दिखाओ।'))
 assert.ok(reminderIntent('wifi reminder review karo'))
 assert.deepEqual(namedReminders('किराये का रिमाइंडर दिखाओ।',[rent,wifi]),[rent])
 assert.deepEqual(namedReminders('वाई-फाई रिमाइंडर',[rent,wifi]),[wifi])
 assert.equal(namedReminders('rent reminder',[rent,rent,wifi]).length,2)
 assert.equal(spokenIndex('नंबर २'),1)
})

test('voice confirmation applies only to the reviewed complete reminder draft',()=>{
 const draft={amount:'300',budget:1,budgets:[{id:1,name:'Home'}]}
 assert.equal(reminderDecision('हाँ',draft,draft),'save')
 assert.equal(reminderDecision('haan save karo',draft,draft),'save')
 assert.equal(reminderDecision('हाँ',draft,{...draft}),null)
 assert.equal(reminderDecision('नहीं',draft,draft),'cancel')
 assert.equal(reminderDecision('हाँ',{...draft,amount:''},draft),null)
 assert.equal(reminderDecision('हाँ 500 रुपये',draft,draft),null)
 assert.deepEqual(reminderDecision('तीन सौ रुपये',draft,draft),{amount:'300.00'})
})

test('amount and budget voice corrections require a new confirmation',()=>{
 const draft={name:'Wi-Fi',amount:'499',budget:1,budgets:[{id:1,name:'Home'},{id:2,name:'Internet'}]}
 for(const command of ['Wi-Fi ka 499 nahi 599 rupaye tha','वाई-फाई का ४९९ नहीं ५९९ रुपये था।','Wi-Fi ka 599 rupaye tha']){
  assert.deepEqual(reminderDecision(command,draft,draft),{amount:'599.00'})
 }
 for(const command of ['change budget to Internet','होम नहीं इंटरनेट बजट में डाल दो।','internet budget mein rakho']){
  assert.deepEqual(reminderDecision(command,draft,draft),{budget:2})
 }
 assert.equal(reminderDecision('हाँ, 599 रुपये',draft,draft),null)
 assert.equal(reminderDecision('Internet budget mein rakho. Haan',draft,draft),null)
 const revised={...draft,amount:'599.00',budget:2}
 assert.equal(reminderDecision('हाँ',revised,draft),null)
 assert.equal(reminderDecision('हाँ',revised,revised),'save')
})

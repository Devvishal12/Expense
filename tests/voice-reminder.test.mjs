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

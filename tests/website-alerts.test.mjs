import {test} from 'node:test'
import assert from 'node:assert/strict'
import {applyWebsiteChange} from '../lib/website-paisa.mjs'
import {emptyAutomation,reminderDates,websiteAlerts} from '../lib/website-alerts.mjs'

const reminder={id:'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',label:'Rent',start:'2027-01-31',done:null}

test('monthly reminders clamp to short months and return on the original day',()=>{
  assert.deepEqual(reminderDates(reminder,'2027-02-28'),{due:'2027-02-28',next:'2027-02-28'})
  const done={...reminder,done:'2027-02-28'}
  assert.deepEqual(reminderDates(done,'2027-03-01'),{due:null,next:'2027-03-31'})
  assert.equal(reminderDates(done,'2027-03-31').due,'2027-03-31')
  assert.equal(reminderDates(reminder,'2027-01-30').due,null)
})

test('automation writes preserve existing data and reject stale preferences',()=>{
  const doc={notes:[{title:'Old note'}],limits:{9:100},goal:{name:'Old goal'}}
  const value={threshold:80,reminders:[reminder]}
  assert.deepEqual(applyWebsiteChange(doc,{kind:'automation',previous:emptyAutomation,value}),{})
  assert.deepEqual(applyWebsiteChange(doc,{kind:'automation',previous:emptyAutomation,value}),{conflict:true})
  assert.equal(doc.notes[0].title,'Old note')
  assert.equal(doc.limits[9],100)
  assert.throws(()=>applyWebsiteChange(doc,{kind:'automation',previous:value,value:{threshold:90,reminders:[]}}))
  const budgets=[{id:1,name:'Food',amount:'500',totalSpend:405},{id:2,name:'Travel',amount:'200',totalSpend:200}]
  assert.deepEqual(websiteAlerts(value,budgets,'2027-01-31').limits.map(row=>row.id),['budget-1-80','budget-2-100'])
})

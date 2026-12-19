import {test} from 'node:test'
import assert from 'node:assert/strict'
import {snapshot,promptFor} from '../lib/nano.mjs'

test('Nano limits transaction detail and excludes identifiers and titles from clipboard summary',()=>{
  const items=Array.from({length:51},(_,i)=>({day:'2026-01-01',name:'private'+i,category:'Food',paise:100,createdBy:'secret'}))
  const {overview,details}=snapshot({items,parts:[['Food',5100]],spent:5100,previous:0,bars:[]},[{name:'Food',amount:60,totalSpend:51}],'January')
  assert.match(overview,/₹51 in 51/)
  assert.match(overview,/₹9/)
  assert.doesNotMatch(overview,/private/)
  assert.match(details,/private49/)
  assert.doesNotMatch(details,/private50|secret/)
  const followup=promptFor(details,[1,2,3,4,5].map(i=>({answer:'reply'+i})),'Why?')
  assert.match(followup,/reply5.*\nQuestion Why\?/)
  assert.doesNotMatch(followup,/reply1/)
})

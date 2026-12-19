import test from 'node:test'
import assert from 'node:assert/strict'
import {parseExpense,reply} from '../lib/paisa.mjs'
test('Paisa splits with payer and preserves paise',()=>{
 assert.deepEqual(parseExpense('dinner 1800 split with Rohan and Meera'),{cost:180000,each:60000,extra:0,name:'dinner',names:['Rohan','Meera'],category:'Food'})
 assert.equal(parseExpense('dinner ₹100 split with A, B').extra,1)
 assert.equal(parseExpense('dinner'),null)
})
test('Affordability uses only the selected group',()=>{
 assert.match(reply('Can I afford ₹3,000?',{groups:[{id:1,name:'Goa',items:[{cost:768000}]}]},{1:1200000},1),/1,320/)
})

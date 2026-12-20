import test from 'node:test'
import assert from 'node:assert/strict'
import {validExpense,resize} from '../lib/expense-review.mjs'
import {ledger,members} from '../lib/preview.mjs'
import {responseSchema} from '../lib/gemini-parser.mjs'
const entry={title:'Dinner',totalAmount:1800,category:'Food & Drinks',currency:'INR',date:'2026-04-30',splitType:'equal',paidBy:[{member:'Ananya',amount:1800}],splits:[{member:'Ananya',owes:900},{member:'Rohan',owes:900}],needsClarification:false,unrecognizedMembers:[],clarificationQuestion:null}
test('structured expense validates dates, names, totals and clarification',()=>{
 assert.deepEqual(responseSchema.required.sort(),Object.keys(entry).sort())
 assert.ok(validExpense(entry,members))
 for(const bad of [{date:'2026-04-31'},{totalAmount:0},{needsClarification:true},{splits:[{member:'X',owes:1800}]},{paidBy:[]},{totalAmount:1500}])assert.ok(!validExpense({...entry,...bad},members))
 const updated=resize(entry,10.01)
 assert.deepEqual(updated.splits.map(x=>x.owes),[5.01,5])
 assert.ok(validExpense(updated,members))
})
test('multiple payers and settlement change net debt without charging budget twice',()=>{
 const bill={...entry,paidBy:[{member:'Ananya',amount:1500},{member:'Meera',amount:300}]}
 const repay={...entry,category:'Settlement',splitType:'settlement',totalAmount:600,paidBy:[{member:'Rohan',amount:600}],splits:[{member:'Ananya',owes:600}]}
 assert.deepEqual(ledger([bill,repay].map(e=>[e.title,e.totalAmount,0,null,e])),{spent:1800,transfers:[[1,2,300]]})
})

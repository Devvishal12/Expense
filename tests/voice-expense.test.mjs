import test from 'node:test'
import assert from 'node:assert/strict'
import {purchase,decision} from '../lib/voice-expense.mjs'
test('Petrol speech in Hindi, English and Hinglish',()=>{
 for(const q of ['आज दो सौ रुपये का पेट्रोल डलवाया','aaj 200 rupaye ka petrol dalwaya','आज ₹२०० का पेट्रोल','I spent 200 on petrol']){
 const d=purchase(q)
 assert.equal(d.amount,'200.00')
 assert.equal(d.name,'Petrol')
 }
 for(const q of ['can I afford 200 petrol','petrol 200 and food 300','आज 200 का पेट्रोल नहीं लिया','कल 200 का पेट्रोल','आज कितना खर्च हुआ'])assert.equal(purchase(q),null)
})
test('Never confirm without a separate explicit decision and destination',()=>{
 const d={budget:1,budgets:[],groups:[{id:7,title:'Car'}]}
 assert.equal(decision('हाँ',d),null)
 assert.deepEqual(decision('Car',d),{group:7})
 assert.deepEqual(decision('private',d),{group:null})
 assert.equal(decision('yes but no',{...d,group:7}),null)
 assert.equal(decision('हाँ।',{...d,group:7}),'save')
 assert.equal(decision('no',{...d,group:null}),'cancel')
})
const draft={budget:1,amount:'200.00',group:7,groups:[{title:'Car',id:7},{title:'Family',id:9}],budgets:[]}
test('Correcting an amount never confirms or changes sharing',()=>{
 for(const text of ['200 nahi 300 rupaye the','₹200 नहीं, ₹300 थे।','दो सौ नहीं तीन सौ रुपये थे','२०० नहीं ३००','change amount to 300','three hundred rupees','300 not 200','300 instead of 200']){
  assert.deepEqual(decision(text,draft),{amount:'300.00'},text)
 }
 assert.deepEqual(decision('amount 1,250.75',draft),{amount:'1250.75'})
})
test('Group corrections resolve a single available group or private',()=>{
 for(const text of ['Car nahi Family group me share karo','कार नहीं फैमिली में शेयर करो','पहला ग्रुप नहीं दूसरा ग्रुप','Switch to Family','Family instead of Car']){
  assert.deepEqual(decision(text,draft),{group:9},text)
 }
 assert.deepEqual(decision('Car nahi private rakho',draft),{group:null})
 assert.equal(decision('Family',{...draft,groups:[...draft.groups,{title:'Family',id:10}]}),null)
})
test('An unclear correction cannot authorize the previous expense',()=>{
 for(const text of ['200 nahi 0','200 nahi -100','200 nahi 300.123','Car nahi Unknown','300 या 400','200 nahi 300 haan'])assert.equal(decision(text,draft),null,text)
 assert.equal(decision('हाँ',{...draft,unclear:true}),null)
})
import {editIntent,editPatch,edited,candidates,editReview} from '../lib/voice-expense.mjs'
test('Saved edits distinguish new payments and require a real change',()=>{
 const original={id:3,name:'Petrol',amount:'200.00',shared:[7],createdAt:'2026-01-02'}
 const d={...draft,name:'Petrol',original,group:'keep'}
 assert.equal(editIntent('आज 200 रुपये का पेट्रोल डलवाया'),false)
 for(const q of ['पिछला खर्च बदलो','edit last expense','200 nahi 300 rupaye the'])assert.ok(editIntent(q))
 assert.equal(edited(d),false)
 assert.deepEqual(editPatch('पिछला खर्च 300 कर दो',d),{amount:'300.00'})
 assert.deepEqual(editPatch('change last expense to 300',d),{amount:'300.00'})
 assert.deepEqual(editPatch('change last expense group to Family',d),{group:9})
 assert.deepEqual(editPatch('Car नहीं Family में',d),{group:9})
 assert.equal(edited({...d,group:7}),false)
 assert.equal(edited({...d,group:null}),true)
 assert.match(editReview({...d,group:9},false),/Car.*Family/)
 const rows=[original,{...original,id:4}]
 assert.equal(candidates('edit petrol',rows).length,2)
 assert.deepEqual(candidates('edit last petrol',rows),[original])
 assert.equal(candidates('2000 nahi 3000',rows).length,0)
})

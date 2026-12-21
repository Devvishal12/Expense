import test from 'node:test'
import assert from 'node:assert/strict'
import {answerPaisa,spendingQuestion} from '../lib/paisa-questions.mjs'
import {PGlite} from '@electric-sql/pglite'
import {readFile} from 'node:fs/promises'
import {ledgerAnswer} from '../lib/paisa-ledger.mjs'

const now='2026-06-15T19:00:00Z'
const data={
 labels:['Food','Travel'],limits:[50000,100000],
 records:[
  {mode:1,payer:'You',date:'2026-06-15T18:29:00Z',cost:12000,cat:0,name:'Chai',wallet:'Cash'},
  {mode:1,payer:'You',date:'2026-06-15T18:31:00Z',cost:20000,cat:1,name:'Petrol',wallet:'Cash'},
  {mode:1,payer:'You',date:'2026-06-16',cost:4000,cat:0,name:'Lunch',wallet:'Bank'},
  {mode:2,payer:'You',date:'2026-06-16',cost:900000,cat:1,name:'Transfer',wallet:'Cash'},
 ],
 groups:[{id:1,name:'Goa',items:[{name:'Cab',payer:'Meera',date:'2026-06-16',cost:70000}]}]
}
const answer=(question,scope=0,settings={})=>answerPaisa(question,data,settings,scope,now)

test('personal spending honors IST dates, cash, Hindi and Hinglish',()=>{
 assert.match(answer('मैंने कैश पे आज कितने रुपये खर्च किए'),/₹200/)
 assert.doesNotMatch(answer('Aaj cash me kitna kharch kiya?'),/₹240|₹120/)
 assert.match(answer('आज किस चीज़ पे कितना खर्च किया'),/₹240.*Travel ₹200.*Food ₹40/)
 assert.match(answer('Cash expenses on 2026-06-15'),/₹120/)
 assert.match(answerPaisa('Cash spending today',{...data,records:[
  ...data.records,{mode:1,payer:'You',date:'2026-06-16',cost:800000,cat:0,name:'Unspecified',wallet:'Cash',walletRecorded:false},
 ]},{},0,now),/₹200.*without a recorded payment/)
 assert.match(answer('kal kitna kharch hua'),/₹120/)
 assert.match(answer('How much did I spend on petrol today?'),/₹200/)
 assert.match(answer('How much did I spend on groceries today?'),/₹40/)
 assert.match(answer('What is the remaining Food budget?'),/₹340/)
 assert.equal(spendingQuestion('Add expense 200'),false)
 assert.equal(spendingQuestion('Delete my expense'),false)
})

test('group, notes, reminder and goal answers use their matching scope',()=>{
 assert.match(answer('Goa group expenses today',0),/Goa.*₹700/)
 assert.doesNotMatch(answer('Personal spending today',1),/₹700/)
 assert.match(answer('What is my savings goal?',0,{goal:{name:'Bike',amount:100000,saved:25000}}),/Bike.*₹250.*₹750/)
 assert.match(answer('Show my notes',0,{notes:[{title:'Rent',body:'private detail'}]}),/Rent/)
 assert.match(answer('Which reminders are due?',0,{automation:{reminders:[{label:'Wi-Fi',start:'2026-06-14',done:null}]}}),/Wi-Fi/)
})

test('server reads fresh personal and group rows only within the signed-in account',async()=>{
 const db=new PGlite()
 try{
  await db.exec(await readFile(new URL('../schema.sql',import.meta.url),'utf8'))
  await db.exec(`INSERT INTO budgets (id,name,amount,"createdBy") VALUES (1,'Food','1000','me'),(2,'Food','1000','other');
    INSERT INTO expenses (name,amount,"budgetId","createdAt") VALUES
    ('My lunch',105,1,'2026-06-16'),('Other lunch',999,2,'2026-06-16');
    INSERT INTO circles(id,title,owner_id) VALUES (1,'Secret','other');
    INSERT INTO circle_members (circle_id,member_id,nickname) VALUES (1,'other','Other');
    INSERT INTO website_paisa(owner_id,payload) VALUES ('other','{"notes":[{"title":"Secret note"}]}');`)
  assert.match(await ledgerAnswer(db,'me','How much did I spend?'),/₹105/)
  assert.doesNotMatch(await ledgerAnswer(db,'me','How much did I spend?'),/₹999/)
  assert.doesNotMatch(await ledgerAnswer(db,'me','Show my notes'),/Secret/)
  assert.equal(await ledgerAnswer(db,'me','Group spending',1),'This group is no longer available.')
 }finally{await db.close()}
})

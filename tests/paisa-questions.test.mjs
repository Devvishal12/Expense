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
    INSERT INTO circles(id,title,owner_id) VALUES (1,'Secret','other'),(2,'Goa','me');
    INSERT INTO circle_members (circle_id,member_id,nickname) VALUES (1,'other','Other'),(2,'me','Me'),(2,'qa','Rohan');
    INSERT INTO invoice_links(owner_id,entries) VALUES ('me','[{}]'),('other','[{}]'),('other','[{}]');
    INSERT INTO website_paisa(owner_id,payload) VALUES ('other','{"notes":[{"title":"Secret note"}]}'),
       ('me','{"automation":{"threshold":80,"reminders":[]}}');
    INSERT INTO shared_expenses(circle_id,author,nickname,purpose,amount,review)
      VALUES (2,'me','Me','Dinner',100,'{"paidBy":[{"member":"Me","amount":100}],"splits":[{"member":"Me","owes":40},{"member":"Rohan","owes":60}],"splitType":"exact"}');`)
  assert.match(await ledgerAnswer(db,'me','How much did I spend?'),/₹105/)
  assert.doesNotMatch(await ledgerAnswer(db,'me','How much did I spend?'),/₹999/)
  assert.doesNotMatch(await ledgerAnswer(db,'me','Show my notes'),/Secret/)
  assert.equal(await ledgerAnswer(db,'me','Group spending',1),'This group is no longer available.')
  assert.match(await ledgerAnswer(db,'me','Who is in Goa?'),/Goa.*Me.*Rohan/)
  assert.match(await ledgerAnswer(db,'me','गोवा ग्रुप में कौन-कौन हैं?'),/Goa.*2 सदस्य.*Me.*Rohan/)
  assert.match(await ledgerAnswer(db,'me','Goa',0,'उस group में कौन-कौन हैं?'),/Goa.*Me.*Rohan/)
  assert.match(await ledgerAnswer(db,'me','आकार group में कौन है?'),/कौन-सा ग्रुप/)
  assert.match(await ledgerAnswer(db,'me','मैंने एक group बनाया है उस group का नाम क्या है'),/Goa/)
  assert.match(await ledgerAnswer(db,'me','उस group में कौन-कौन है',0,'मैंने एक group बनाया है उस group का नाम क्या है'),/Goa.*Me.*Rohan/)
  assert.doesNotMatch(await ledgerAnswer(db,'me','मेरे group का नाम'),/Secret/)
  assert.match(await ledgerAnswer(db,'me','Who owes in Goa?'),/Rohan owes ₹60/)
  assert.match(await ledgerAnswer(db,'me','Show my invoices'),/links: 1$/)
  assert.match(await ledgerAnswer(db,'me','Show budget alerts'),/80%/)
  assert.match(await ledgerAnswer(db,'me','Show recycle bin'),/No expenses/)
  assert.doesNotMatch(await ledgerAnswer(db,'me','Who is in the Secret group?'),/Other/)
  assert.match(await ledgerAnswer(db,'me','What did I spend it on?',0,'How much did I spend?'),/My lunch ₹105/)
 }finally{await db.close()}
})

test('a spoken follow-up keeps the earlier day and lists the expense names',()=>{
 const sample={
  labels:['Food','Travel'],limits:[],groups:[],
  records:[
   {name:'Chai',date:'2026-06-16',mode:1,payer:'You',cost:1400,cat:0},
   {name:'Petrol',date:'2026-06-16',mode:1,payer:'You',cost:20000,cat:1},
   {name:'Old lunch',date:'2026-06-15',mode:1,payer:'You',cost:35000,cat:0},
  ],
 }
 const prior='आज मैंने कितने रुपये खर्च किए?'
 assert.match(answerPaisa(prior,sample,{},0,now),/₹214/)
 for(const q of ['और मैंने वो रुपये किस सेज में खर्च किए?', 'Aur woh paise kis cheez mein?', 'And what did I spend it on?']){
  const response=answerPaisa(q,sample,{},0,now,prior)
  assert.match(response,/₹214.*Travel ₹200.*Food ₹14.*Chai ₹14.*Petrol ₹200/)
  assert.doesNotMatch(response,/Old lunch|₹564/)
 }
 assert.match(answerPaisa('और वो रुपये किस चीज़ में?',sample,{},0,now),/किस दिन/)
})

test('entry count and spoken list refer to the same remembered day',()=>{
 const prior='आज मैंने कितने रुपये खर्च किए?'
 assert.match(answerPaisa('वो entries में क्या-क्या है?',data,{},0,now,prior),/Petrol ₹200.*Lunch ₹40/)
 assert.match(answerPaisa('इसमें total three entries हैं ना?',data,{},0,now,prior),/2 खर्च/)
 assert.doesNotMatch(answerPaisa('वो entries में क्या-क्या है?',data,{},0,now,prior),/Chai|Transfer/)
})

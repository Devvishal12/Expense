import test from 'node:test'
import assert from 'node:assert/strict'
import {applyWebsiteChange as apply} from '../lib/website-paisa.mjs'
const empty=()=>({notes:[],limits:{},imported:[]})
const note={id:1,title:'Travel',body:'Goa',tag:'Idea'}
const groups=new Set(['7'])
test('Legacy import is repeatable and never restores deleted notes',()=>{
 const doc=empty(),op={kind:'import',value:{notes:[note],limits:{7:500,9:300},goal:{name:'Trip',amount:300,saved:1}}}
 assert.equal(apply(doc,op,groups).skipped,1)
 apply(doc,op,groups)
 assert.deepEqual(doc.notes,[note])
 assert.deepEqual(doc.limits,{7:500})
 apply(doc,{kind:'note',value:null,previous:note})
 apply(doc,op,groups)
 assert.deepEqual(doc.notes,[])
})
test('Changes on other devices survive imports and stale edits',()=>{
 const doc=empty()
 apply(doc,{kind:'note',previous:null,value:note})
 apply(doc,{kind:'note',previous:null,value:{...note,id:2}})
 apply(doc,{kind:'note',previous:note,value:{...note,title:'Hotel'}})
 assert.ok(apply(doc,{kind:'note',previous:note,value:null}).conflict)
 assert.equal(doc.notes.length,2)
 apply(doc,{kind:'limit',id:7,value:123,previous:null},groups)
 assert.throws(()=>apply(doc,{kind:'limit',id:8,value:123,previous:null},groups))
 apply(doc,{kind:'goal',value:{name:'Bike',amount:100,saved:30},previous:null})
 apply(doc,{kind:'import',value:{limits:{7:456},goal:{name:'TV',amount:150,saved:25}}},groups)
 assert.equal(doc.goal.name,'Bike')
 assert.equal(doc.limits[7],123)
})
test('A member cannot set or import a budget for a group they do not administer',()=>{
 const doc=empty(),admins=new Set(['7'])
 assert.throws(()=>apply(doc,{kind:'limit',id:9,value:500,previous:null,admin:true},admins))
 assert.equal(apply(doc,{kind:'import',value:{limits:{9:500}}},admins).skipped,1)
 assert.deepEqual(doc.limits,{})
 apply(doc,{kind:'limit',id:7,value:500,previous:null},admins)
 assert.ok(apply(doc,{kind:'limit',id:7,value:300,previous:null},admins).conflict)
 assert.equal(doc.limits[7],500)
})

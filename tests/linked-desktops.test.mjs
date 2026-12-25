import test from 'node:test'
import assert from 'node:assert/strict'
import {desktopName,manageDesktop} from '../lib/linked-desktops.mjs'

test('friendly desktop name uses browser and operating system',()=>{
 assert.equal(desktopName('Windows Chrome/120 Edg/120'),'Edge on Windows')
 assert.equal(desktopName('Macintosh Safari/17'),'Safari on macOS')
})

test('only owned linked desktop sessions can be revoked',async()=>{
 const phone={owner_id:'owner',sid:'phone'}
 const row={id:'desktop',session_id:'desktop-session',device_name:'Edge on Windows',linked_at:new Date()}
 const calls=[]
 const db={async query(sql,args){
  calls.push([sql,args])
  if(sql.includes('FOR SHARE'))return {rows:[phone]}
  if(sql.startsWith('SELECT DISTINCT ON'))return {rows:[row]}
  return {rows:[]}
 }}
 let actualOwner='owner'
 const revoked=[]
 const clerk={sessions:{
  getSession:async sid=>({userId:sid==='phone'?'owner':actualOwner,status:'active',lastActiveAt:10}),
  revokeSession:async sid=>revoked.push(sid),
 }}
 const linked=await manageDesktop(db,clerk,{op:'devices',key:'phone-token'})
 assert.equal(linked.devices[0].name,'Edge on Windows')
 assert.deepEqual(calls[1][1],['owner','phone'])
 await assert.rejects(manageDesktop(db,clerk,{op:'disconnect',id:'foreign-id',key:'phone-token'}),{status:404})
 actualOwner='another-account'
 await manageDesktop(db,clerk,{op:'disconnect',id:'desktop',key:'phone-token'})
 assert.deepEqual(revoked,[])
 actualOwner='owner'
 await manageDesktop(db,clerk,{op:'disconnect',id:'desktop',key:'phone-token'})
 assert.deepEqual(revoked,['desktop-session'])
})

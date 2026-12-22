import {test,after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {digest} from '../lib/cloud.mjs'
import {qrId,allowWebsiteQr,resumeWebsiteLink,startWebsiteLink,inspectOrApproveWebsiteLink,redeemWebsiteLink,completeWebsiteLink} from '../lib/website-qr.mjs'

import {issueWebsiteSession,verifyWebsiteSession} from '../lib/website-session.mjs'

const db=new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
after(()=>db.close())
const phone='a'.repeat(43), visitor='b'.repeat(43)
const active=async(uid,sid)=>uid==='qa-account'&&sid==='qa-session'
const issue=async uid=>{assert.equal(uid,'qa-account');return 'one-use-clerk-ticket'}
const error=status=>({status})

test('QR rate limit clears at the next five-minute window and stays scoped to the network',async()=>{
 const window=300000*10
 for(let i=0;i<20;i++)assert.equal(await allowWebsiteQr(db,'network-a',window),0)
 assert.equal(await allowWebsiteQr(db,'network-a',window+60000),240)
 assert.equal(await allowWebsiteQr(db,'network-b',window+60000),0)
 assert.equal(await allowWebsiteQr(db,'network-a',window+300000),0)
})

test('reload resumes the original QR only for its browser and only while unused',async()=>{
 const {id,secret,payload,match}=await startWebsiteLink(db)
 assert.deepEqual(await resumeWebsiteLink(db,secret),{id,payload,match,expiresIn:180})
 assert.equal(await resumeWebsiteLink(db,visitor),null)
 await db.query('UPDATE website_qr_links SET redeemed_at=now() WHERE id=$1',[id])
 assert.equal(await resumeWebsiteLink(db,secret),null)
})

test('QR challenge binds browser, explicit phone approval and the verified Clerk account',async()=>{
 await db.query("INSERT INTO mobile_access(digest,owner_id,sid,pairing,expires) VALUES($1,'qa-account','qa-session',false,now()+interval '1 hour')",[digest(phone)])
 const {id,secret,payload,match}=await startWebsiteLink(db)
 assert.match(id,qrId)
 assert.equal(payload,'expense-browser-link:v1:'+id)
 assert.ok(!payload.includes(secret))
 assert.deepEqual(await redeemWebsiteLink(db,{id,secret},active,issue),{pending:true})
 await assert.rejects(redeemWebsiteLink(db,{id,secret:visitor},active,issue),error(404))
 await assert.rejects(inspectOrApproveWebsiteLink(db,{id,key:visitor,op:'inspect'},active),error(401))
 assert.deepEqual(await inspectOrApproveWebsiteLink(db,{id,key:phone,op:'inspect'},active),{match})
 await assert.rejects(inspectOrApproveWebsiteLink(db,{id,key:phone,op:'approve',match:'incorrect'},active),error(409))
 await inspectOrApproveWebsiteLink(db,{id,key:phone,op:'approve',match},active)
 await assert.rejects(redeemWebsiteLink(db,{id,secret},async()=>false,issue),error(401))
 assert.deepEqual(await redeemWebsiteLink(db,{id,secret},active,issue),{ticket:'one-use-clerk-ticket'})
 await assert.rejects(redeemWebsiteLink(db,{id,secret},active,issue),error(404))
 await assert.rejects(completeWebsiteLink(db,{id,secret,user:'other'},active),error(401))
 await assert.rejects(completeWebsiteLink(db,{id,secret:visitor,user:'qa-account'},active),error(401))
 await completeWebsiteLink(db,{id,secret,user:'qa-account'},active)
 await assert.rejects(completeWebsiteLink(db,{id,secret,user:'qa-account'},active),error(401))
})

test('expired QR challenges and disconnected phones cannot sign in a browser',async()=>{
 const expired=await startWebsiteLink(db)
 await db.query("UPDATE website_qr_links SET expires=now()-interval '1 second' WHERE id=$1",[expired.id])
 await assert.rejects(inspectOrApproveWebsiteLink(db,{id:expired.id,key:phone,op:'inspect'},active),error(404))
 const rest=await startWebsiteLink(db)
 await inspectOrApproveWebsiteLink(db,{id:rest.id,key:phone,op:'approve',match:rest.match},active)
 await db.query('DELETE FROM mobile_access WHERE digest=$1',[digest(phone)])
 await assert.rejects(redeemWebsiteLink(db,rest,active,issue),error(401))
})

test('website proof is bound to the exact Clerk account and session',async()=>{
 const key='test-secret'
 const proof=await issueWebsiteSession(key,'qa-account','browser-session')
 assert.equal(await verifyWebsiteSession(key,'qa-account','browser-session',proof),true)
 assert.equal(await verifyWebsiteSession(key,'other','browser-session',proof),false)
 assert.equal(await verifyWebsiteSession(key,'qa-account','other-session',proof),false)
 assert.equal(await verifyWebsiteSession(key,'qa-account','browser-session',undefined),false)
})

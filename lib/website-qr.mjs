import {checkLimit} from './redis-limit.mjs'
import {randomBytes,randomInt,randomUUID} from 'node:crypto'
import {digest} from './cloud.mjs'

export const qrPrefix='expense-browser-link:v1:'
export const qrId=/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/
export const qrKey=/^[\w-]{43}$/
const fail=status=>{throw Object.assign(Error('Link unavailable'),{status})}

const qrWindowSeconds=300

export async function allowWebsiteQr(db,network,now=Date.now()){
 const second=Math.floor(now/1000)
 const bucket=Math.floor(second/qrWindowSeconds)
 const retry=qrWindowSeconds-second%qrWindowSeconds
 const allowed=await checkLimit('qr',network,bucket,retry,async()=>{
   const {rowCount}=await db.query(`INSERT INTO assistant_usage AS q(owner_id,usage_day,requests)
    VALUES ($1,CURRENT_DATE,1)
    ON CONFLICT(owner_id) DO UPDATE SET requests=q.requests+1
    WHERE q.requests<20 RETURNING requests`,['qr-window:'+digest(network+':'+bucket)])
  return rowCount>0
 })
 return allowed?0:retry
}

export async function pruneWebsiteQrWindows(db){
 await db.query(`DELETE FROM assistant_usage WHERE owner_id IN (
  SELECT owner_id FROM assistant_usage WHERE owner_id LIKE 'qr-window:%'
  AND usage_day<CURRENT_DATE ORDER BY usage_day LIMIT 500
 )`)
}

export async function resumeWebsiteLink(db,secret){
 const {rows:[link]}=await db.query(`SELECT id,match_code,
   ceil(extract(epoch FROM expires-now()))::int AS seconds
   FROM website_qr_links WHERE browser_digest=$1 AND expires>now() AND redeemed_at IS NULL LIMIT 1`,
 [digest(secret)])
 if(!link)return null
 return {id:link.id,match:link.match_code,payload:qrPrefix+link.id,expiresIn:link.seconds}
}

export async function startWebsiteLink(db){
 const id=randomUUID(),secret=randomBytes(32).toString('base64url')
 const match=String(randomInt(100000,1000000))
 await db.query(`WITH expired AS (
   DELETE FROM website_qr_links WHERE id IN (SELECT id FROM website_qr_links WHERE expires<=now() ORDER BY expires LIMIT 500)
  ) INSERT INTO website_qr_links(id,browser_digest,match_code,expires) VALUES($1,$2,$3,now()+interval '3 minutes')`,
 [id,digest(secret),match])
 return {id,secret,match,payload:qrPrefix+id,expiresIn:180}
}

export async function inspectOrApproveWebsiteLink(db,{id,key,op,match},sessionActive){
 const {rows:[phone]}=await db.query(`SELECT owner_id,sid FROM mobile_access WHERE digest=$1 AND NOT pairing
   AND expires>now() FOR SHARE`,[digest(key)])
 if(!phone||!await sessionActive(phone.owner_id,phone.sid))fail(401)
 const {rows:[link]}=await db.query(`SELECT match_code FROM website_qr_links WHERE id=$1 AND owner_id IS NULL
   AND expires>now() FOR UPDATE`,[id])
 if(!link)fail(404)
 if(op==='approve'){
  if(match!==link.match_code)fail(409)
  await db.query('UPDATE website_qr_links SET owner_id=$2,phone_sid=$3,phone_digest=$4 WHERE id=$1',[id,phone.owner_id,phone.sid,digest(key)])
 }
 return {match:link.match_code}
}

export async function redeemWebsiteLink(db,{id,secret},sessionActive,issueTicket){
 const {rows:[link]}=await db.query(`SELECT owner_id,phone_sid,phone_digest,redeemed_at FROM website_qr_links WHERE id=$1
   AND browser_digest=$2 AND expires>now() FOR UPDATE`,[id,digest(secret)])
 if(!link||link.redeemed_at)fail(404)
 if(!link.owner_id)return {pending:true}
 const {rowCount}=await db.query(`SELECT digest FROM mobile_access WHERE owner_id=$1 AND sid=$2 AND digest=$3
  AND NOT pairing AND expires>now() FOR SHARE`,[link.owner_id,link.phone_sid,link.phone_digest])
 if(!rowCount||!await sessionActive(link.owner_id,link.phone_sid))fail(401)
 const ticket=await issueTicket(link.owner_id)
 if(!ticket)fail(503)
 await db.query('UPDATE website_qr_links SET redeemed_at=now() WHERE id=$1',[id])
 return {ticket}
}

export async function completeWebsiteLink(db,{id,secret,user},sessionActive){
 const {rows:[link]}=await db.query(`SELECT phone_sid,phone_digest FROM website_qr_links
   WHERE id=$1 AND browser_digest=$2 AND owner_id=$3 AND expires>now()
     AND redeemed_at>now()-interval '45 seconds' FOR UPDATE`,[id,digest(secret),user])
 if(!link)fail(401)
 const {rowCount}=await db.query(`SELECT digest FROM mobile_access WHERE owner_id=$1 AND sid=$2 AND digest=$3
   AND NOT pairing AND expires>now() FOR SHARE`,[user,link.phone_sid,link.phone_digest])
 if(!rowCount||!await sessionActive(user,link.phone_sid))fail(401)
 await db.query('DELETE FROM website_qr_links WHERE id=$1',[id])
}

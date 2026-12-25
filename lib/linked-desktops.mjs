import {digest} from './cloud.mjs'

export function desktopName(agent = '') {
 const browser = /Edg\//.test(agent) ? 'Edge' : /Firefox\//.test(agent) ? 'Firefox' :
  /Chrome\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : 'Browser'
 const os = /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' :
  /Windows/.test(agent) ? 'Windows' : /Macintosh/.test(agent) ? 'macOS' :
  /Linux/.test(agent) ? 'Linux' : 'Unknown platform'
 return browser + ' on ' + os
}

// Completed links live alongside short-lived challenges. The tagged digest
// keeps them outside the browser challenge protocol and its cookie lookup.
const marker = 'linked-desktop:'

export async function registerDesktop(db,{id,userId,sessionId,agent,age}) {
 await db.query(`INSERT INTO website_qr_links
  (id,owner_id,phone_sid,browser_digest,match_code,redeemed_at,expires)
  VALUES($1,$2,$3,$4,$5,now(),now()+$6::int*interval '1 second')`,
  [id,userId,sessionId,marker+digest(sessionId),desktopName(agent),age])
}

export async function manageDesktop(db,clerk,{op,id,key}) {
 const {rows:[phone]}=await db.query(`SELECT owner_id,sid FROM mobile_access
  WHERE digest=$1 AND NOT pairing AND expires>now() FOR SHARE`,[digest(key)])
 if(!phone)throw {status:401}
 const session=await clerk.sessions.getSession(phone.sid)
 if(session.userId!==phone.owner_id||session.status!=='active')throw {status:401}
 const owner=phone.owner_id
 const {rows}=await db.query(`SELECT DISTINCT ON (phone_sid) id,phone_sid AS session_id,
  match_code AS device_name,redeemed_at AS linked_at FROM website_qr_links
  WHERE owner_id=$1 AND expires>now() AND phone_sid<>$2
  AND browser_digest LIKE 'linked-desktop:%'
  AND NOT EXISTS (SELECT 1 FROM mobile_access WHERE sid=website_qr_links.phone_sid
   AND NOT pairing AND expires>now())
  ORDER BY phone_sid,redeemed_at DESC LIMIT 50`,[owner,phone.sid])
 if(op==='disconnect'){
  const device=rows.find(row=>row.id===id)
  if(!device)throw {status:404}
  const desktop=await findSession(clerk,device.session_id)
  if(desktop?.userId===owner&&desktop.status==='active')await clerk.sessions.revokeSession(device.session_id)
  await db.query(`DELETE FROM website_qr_links WHERE phone_sid=$1 AND owner_id=$2
   AND browser_digest LIKE 'linked-desktop:%'`,[device.session_id,owner])
  return {disconnected:true}
 }
 const devices=[]
 for(const row of rows){
  const found=await findSession(clerk,row.session_id)
  if(found?.userId===owner&&found.status==='active')devices.push({
   id:row.id,name:row.device_name,linkedAt:row.linked_at,lastActiveAt:found.lastActiveAt,
  })
 }
 return {devices:devices.sort((a,b)=>b.linkedAt-a.linkedAt)}
}

async function findSession(clerk,id){
 try{return await clerk.sessions.getSession(id)}
 catch(error){if(error.status===404)return null;throw error}
}

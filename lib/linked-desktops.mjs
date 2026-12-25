import {digest} from './cloud.mjs'

export function desktopName(agent = '') {
 const browser = /Edg\//.test(agent) ? 'Edge' : /Firefox\//.test(agent) ? 'Firefox' :
  /Chrome\//.test(agent) ? 'Chrome' : /Safari\//.test(agent) ? 'Safari' : 'Browser'
 const os = /Android/.test(agent) ? 'Android' : /iPhone|iPad/.test(agent) ? 'iOS' :
  /Windows/.test(agent) ? 'Windows' : /Macintosh/.test(agent) ? 'macOS' :
  /Linux/.test(agent) ? 'Linux' : 'Unknown platform'
 return browser + ' on ' + os
}

let schemaReady
export function prepareLinkedDesktops(pool) {
 return schemaReady ??= pool.query(`CREATE TABLE IF NOT EXISTS website_linked_desktops (
  id uuid PRIMARY KEY,
  owner_id text NOT NULL,
  session_id text UNIQUE NOT NULL,
  device_name text NOT NULL,
  linked_at timestamptz NOT NULL DEFAULT now(),
  expires_at timestamptz NOT NULL
 )`).catch(error=>{schemaReady=undefined;throw error})
}

export async function registerDesktop(db,{id,userId,sessionId,agent,age}) {
 await db.query(`INSERT INTO website_linked_desktops(id,owner_id,session_id,device_name,expires_at)
  VALUES($1,$2,$3,$4,now()+$5::int*interval '1 second')
  ON CONFLICT(session_id) DO NOTHING`,[id,userId,sessionId,desktopName(agent),age])
}

export async function manageDesktop(db,clerk,{op,id,key}) {
 const {rows:[phone]}=await db.query(`SELECT owner_id,sid FROM mobile_access
  WHERE digest=$1 AND NOT pairing AND expires>now() FOR SHARE`,[digest(key)])
 if(!phone)throw {status:401}
 const session=await clerk.sessions.getSession(phone.sid)
 if(session.userId!==phone.owner_id||session.status!=='active')throw {status:401}
 const owner=phone.owner_id
 const {rows}=await db.query(`SELECT id,session_id,device_name,linked_at FROM website_linked_desktops
  WHERE owner_id=$1 AND expires_at>now() AND session_id<>$2
  AND NOT EXISTS (SELECT 1 FROM mobile_access WHERE sid=website_linked_desktops.session_id
   AND NOT pairing AND expires>now())
  ORDER BY linked_at DESC LIMIT 50`,[owner,phone.sid])
 if(op==='disconnect'){
  const device=rows.find(row=>row.id===id)
  if(!device)throw {status:404}
  const desktop=await findSession(clerk,device.session_id)
  if(desktop?.userId===owner&&desktop.status==='active')await clerk.sessions.revokeSession(device.session_id)
  await db.query('DELETE FROM website_linked_desktops WHERE id=$1 AND owner_id=$2',[id,owner])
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

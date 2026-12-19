'use server'
import {auth} from '@clerk/nextjs/server'
import {database} from '@/lib/database'
import {applyWebsiteChange} from '@/lib/website-paisa.mjs'

export async function websitePaisa(expected,op=null){
 const {userId}=await auth()
 if(!userId||userId!==expected)throw Error('Account changed')
 const db=await database().connect()
 try{
  if(op){
   await db.query('BEGIN')
   await db.query('INSERT INTO website_paisa(owner_id) VALUES ($1) ON CONFLICT DO NOTHING',[userId])
  }
  const {rows:[row]}=await db.query('SELECT payload,revision FROM website_paisa WHERE owner_id=$1'+(op?' FOR UPDATE':''),[userId])
  if(!row)return {revision:0,notes:[],limits:{}}
  const doc=row.payload
  let revision=Number(row.revision),result={}
  const membership=new Set()
  if(Object.keys(doc.limits).length||op?.kind==='import'||op?.kind==='limit'){
   const {rows}=await db.query('SELECT circle_id FROM circle_members WHERE member_id=$1',[userId])
   for(const r of rows)membership.add(String(r.circle_id))
  }
  if(op){
   result=applyWebsiteChange(doc,op,membership)
   if(!result.conflict){
    await db.query('UPDATE website_paisa SET payload=$2, revision=revision+1 WHERE owner_id=$1',[userId,JSON.stringify(doc)])
    revision++
   }
   await db.query('COMMIT')
  }
  return {...result,revision,notes:doc.notes,goal:doc.goal??null,
   limits:Object.fromEntries(Object.entries(doc.limits).filter(([id])=>membership.has(id)))}
 }catch(e){
  if(op)await db.query('ROLLBACK')
  throw e
 }finally{db.release()}
}

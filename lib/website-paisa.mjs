import {isDeepStrictEqual as equal} from 'node:util'
import {emptyAutomation,validAutomation} from './website-alerts.mjs'
const money=n=>Number.isSafeInteger(n)&&n>=0
const text=(s,max)=>typeof s==='string'&&s.length>0&&s.length<=max&&!s.includes('\0')
const validNote=n=>n&&Number.isSafeInteger(n.id)&&n.id>0&&text(n.title,70)&&text(n.body,1500)&&['Bill','Goal','Idea'].includes(n.tag)
const validGoal=g=>g&&text(g.name,1000)&&money(g.amount)&&g.amount>0&&money(g.saved)
function check(valid){if(!valid)throw new Error('Invalid website data')}

// This function only mutates the transaction-local snapshot, under a row lock.
export function applyWebsiteChange(doc,op,adminGroups){
 const {kind,value,previous}=op
 if(kind==='import'){
  let skipped=0
  const seen=new Set(doc.imported)
  const existing=new Map(doc.notes.map(n=>[n.id,n]))
  for(const note of [...(value.notes||[])].reverse()){
   if(!validNote(note)){skipped++;continue}
   if(seen.has(note.id)||existing.has(note.id)){
    if(!equal(existing.get(note.id),note))skipped++
    continue
   }
   doc.notes.unshift(note)
   existing.set(note.id,note)
   seen.add(note.id)
  }
  doc.imported=[...seen]
  for(const [id,v] of Object.entries(value.limits||{})){
   if(!adminGroups.has(id)||!money(v)||!v){skipped++;continue}
   doc.limits[id]??=v
   if(doc.limits[id]!==v)skipped++
  }
  if(value.goal){
   if(validGoal(value.goal))doc.goal??=value.goal
   if(!equal(doc.goal,value.goal))skipped++
  }
  return {skipped}
 }
 if(kind==='note'){
  const id=previous?.id??value?.id
  check(value===null?validNote(previous):validNote(value)&&value.id===id)
  const found=doc.notes.find(n=>n.id===id)??null
  if(!equal(found,previous))return {conflict:true}
  doc.notes=doc.notes.filter(n=>n.id!==id)
  if(value)doc.notes.unshift(value)
  if(!doc.imported.includes(id))doc.imported.push(id)
 }else if(kind==='limit'){
  check(adminGroups.has(String(op.id))&&Number.isSafeInteger(op.id)&&money(value)&&value>0)
  if((doc.limits[op.id]??null)!==previous)return {conflict:true}
  doc.limits[op.id]=value
 }else if(kind==='goal'){
  check(validGoal(value))
  if(!equal(doc.goal??null,previous))return {conflict:true}
  doc.goal=value
 }else if(kind==='automation'){
  check(validAutomation(value))
  if(!equal(doc.automation??emptyAutomation,previous))return {conflict:true}
  doc.automation=value
 }else check(false)
 return {}
}

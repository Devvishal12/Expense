'use client'
import {Skeleton} from '@/components/ui/skeleton'
import {createContext,useRef,useState,useEffect,useContext} from 'react'
import {websitePaisa} from "@/app/websitePaisa"
import {toast} from "sonner"
import {useUser} from '@clerk/nextjs'
const Context=createContext(null)
export const usePaisa=()=>useContext(Context)
export default function Paisa({children}){
 const {user}=useUser()
 return user?<Session key={user.id} id={user.id}>{children}</Session>:<div className="stack p-6" role="status" aria-label="Opening Expense…"><Skeleton className="h-12 w-48"/><Skeleton className="h-64"/></div>
}
function Session({id,children}){
 const key='paisa:'+id
 const [state,set]=useState(null),[data,update]=useState(null)
 const [offline,error]=useState(false),[busy,saving]=useState(false)
 const pending=useRef(false)
 useEffect(()=>{
  let stopped=false,loading=false,initial=true
  async function refresh(){
   if(loading||pending.current||document.hidden)return
   loading=true
   try{
    let legacy
    if(initial){
     try{legacy=JSON.parse(localStorage.getItem(key))}catch{}
    }
    const migrate=legacy&&(legacy.notes?.length||legacy.goal||Object.keys(legacy.limits||{}).length)
    const result=await websitePaisa(id,migrate?{kind:'import',value:legacy}:null)
    if(stopped)return
    if(migrate){
     try{
      if(result.skipped)localStorage.setItem(key+':backup:'+Date.now(),JSON.stringify(legacy))
      localStorage.setItem(key,JSON.stringify({lang:legacy.lang}))
     }catch{}
     if(result.skipped)toast.warning('Some local values differed. Account data was kept and the local copy retained in this browser.',{duration:10000})
     else toast.success('Your local Paisa data is now synced.')
    }
    initial=false
    set(old=>old?.revision>result.revision?old:{...result,lang:old?.lang??legacy?.lang})
    error(false)
   }catch{if(!stopped)error(true)}
   finally{loading=false}
  }
  refresh()
  const timer=setInterval(refresh,6000)
  document.addEventListener('visibilitychange',refresh)
  return ()=>{stopped=true;clearInterval(timer);document.removeEventListener('visibilitychange',refresh)}
 },[id,key])
 async function save(op){
  if(op.lang){
   set(old=>({...old,lang:op.lang}))
   try{localStorage.setItem(key,JSON.stringify({...JSON.parse(localStorage.getItem(key)),lang:op.lang}))}catch{}
   return true
  }
  if(pending.current)return false
  pending.current=true
  saving(true)
  try{
   const result=await websitePaisa(id,op)
   set(old=>({...result,lang:old.lang}))
   error(false)
   if(result.conflict){
    toast.error('Changed on another device. Review the latest value before trying again.')
    return false
   }
   toast.success('Saved to your account')
   return true
  }catch{
   toast.error('Could not confirm the save. Check your connection and try again.')
   return false
  }finally{pending.current=false;saving(false)}
 }
 if(!state&&!offline)return <div className="stack p-6" role="status" aria-label="Loading your account…"><Skeleton className="h-12 w-48"/><Skeleton className="h-64"/></div>
 return <Context.Provider value={{state,save,data,update,hi:state?.lang==='hi',busy}}>
 {offline&&<p role="alert" className="p-3 text-center">Paisa sync unavailable. Retrying automatically…</p>}
 {state&&children}</Context.Provider>
}

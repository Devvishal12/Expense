'use client'
import {createContext,useState,useEffect,useContext} from 'react'
import {useUser} from '@clerk/nextjs'
const Context=createContext(null)
export const usePaisa=()=>useContext(Context)
export default function Paisa({children}){
 const {user}=useUser()
 return user?<Session key={user.id} id={user.id}>{children}</Session>:<p className="p-6">Opening Expense…</p>
}
function Session({id,children}){
 const key='paisa:'+id
 const [state,set]=useState({}),[theme,mode]=useState('light'),[data,update]=useState(null)
 useEffect(()=>{mode(document.documentElement.dataset.theme||'light');try{set(JSON.parse(localStorage.getItem(key)||'{}'))}catch{}},[key])
 function save(patch){
 const next={...state,...patch}
 try{localStorage.setItem(key,JSON.stringify(next));set(next)}catch{alert('Browser storage unavailable. Changes could not be saved.')}
 }
 function change(v){document.documentElement.dataset.theme=v;mode(v);localStorage.setItem('expense-mode',v)}
 return <Context.Provider value={{state,save,theme,change,data,update,hi:state.lang==='hi'}}>{children}</Context.Provider>
}

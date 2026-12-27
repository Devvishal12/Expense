'use client'
import {useState} from 'react'

const ideas=['What was my biggest purchase this month?','How much did I spend today?','How much is left in my budget?','Can I afford ₹1,500?']

export default function Buddy({compact,busy,suggest}){
 const [index,next]=useState(0)
 return <div className={compact?'compactBuddy':'buddy'}>
  <button className="actionLink" type="button" disabled={busy} onClick={()=>{
   suggest(ideas[index])
   next((index+1)%ideas.length)
  }}>{ideas[index]}</button>
 </div>
}

'use client'

import { useEffect,useState } from 'react'
import { BedDouble, ShoppingBag, Car, Utensils, Wifi, Zap, ShoppingCart, Coffee } from 'lucide-react'

const groups = [
  { emoji:'🏖️', title:'Goa Trip', budget:12000, rows:[
    [BedDouble,'Beachside stay','Ananya',4200],
    [Utensils,'Lunch at the shack','Rohan',1850],
    [Car,'Airport taxi','Meera',1200],
    [Coffee,'Morning coffee','Rohan',430],
  ]},
  { emoji:'🏠', title:'Flatmates', budget:6000, rows:[
    [ShoppingCart,'Weekly groceries','Kabir',2350],
    [Wifi,'Broadband','Aditi',850],
    [Zap,'Electricity bill','Nisha',1500],
    [ShoppingBag,'Kitchen supplies','Aditi',400],
  ]},
  { emoji:'👨‍👩‍👧‍👦', title:'Family Home', budget:18000, rows:[
    [ShoppingBag,'School supplies','Dev',3100],
    [ShoppingCart,'Monthly groceries','Neha',5200],
    [Utensils,'Family dinner','Priya',2400],
    [Car,'Fuel','Dev',1900],
  ]},
]
const times = ['Today, 2:30 pm','Today, 1:15 pm','Yesterday, 6:40 pm','Yesterday, 9:10 am']
export default function Preview(){
 const [i,set]=useState(0)
 const {rows,budget}=groups[i],spent=rows.reduce((a,r)=>a+r[3],0)
 return <article className="tile demo"><img className="bob" src="/paisa.svg" alt="Paisa"/>
 <div className="row">{groups.map((g,j)=><button className="tag" key={j} aria-pressed={i===j} onClick={()=>set(j)}>{g.title}</button>)}</div>
 <div key={i} aria-live="polite"><div className="trio">{[budget,spent,budget-spent].map((v,j)=><div className="tile" key={j}>{['Total Budget','Spent','Remaining'][j]}<h2>₹<Count value={v}/></h2></div>)}</div>
 {rows.slice(0,3).map(([,name,who,v],j)=><div className="entry" key={name} style={{animationDelay:j*60+'ms'}}><b>{who[0]}</b><div><strong>{name}</strong><small>{who} · {times[j].split(',')[0]}</small></div><strong>₹<Count value={v}/></strong></div>)}</div></article>
}
function Count({value}){
 const [amount,set]=useState(value)
 useEffect(()=>{
 if(matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const start=performance.now()
 let frame
 function tick(now){
 const p=Math.max(0,Math.min(1,(now-start)/800))
 set(Math.round(value*(1-(1-p)**3)))
 if(p<1)frame=requestAnimationFrame(tick)
 }
 frame=requestAnimationFrame(tick)
 return ()=>cancelAnimationFrame(frame)
 },[value])
 return amount.toLocaleString('en-IN')
}

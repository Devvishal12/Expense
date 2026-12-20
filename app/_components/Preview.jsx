'use client'

import {useState} from 'react'
import {ArrowUp, Sparkles, Umbrella, House, Users} from 'lucide-react'
import {groups,members,parseEntry,ledger} from '@/lib/preview.mjs'

const icons=[Umbrella,House,Users]
const chips=['Uber 450 by Meera','Coffee 320 by Rohan']
const money=n=>'₹ '+n.toLocaleString('en-IN',{maximumFractionDigits:2})
function Avatar({id}){
 return <b aria-hidden="true" style={{background:['var(--peach)','var(--sky)','var(--butter)'][id]}}>{members[id][0]}</b>
}

export default function Preview(){
 const [index,select]=useState(0)
 const [books,setBooks]=useState(()=>groups.map(g=>g.rows))
 const [settle,switchView]=useState(false)
 const [input,type]=useState('')
 const [error,warn]=useState('')
 const rows=books[index],{budget,title}=groups[index]
 const entries=rows.map((row,i)=>({row,i}))
 const initial=groups[index].rows.length
 const newestFirst=[...entries.slice(initial).reverse(),...entries.slice(0,initial)]
 const {spent,transfers}=ledger(rows)
 const percent=spent/budget*100
 const color=percent<70?'bg-emerald-500':percent<=90?'bg-amber-500':'bg-rose-500'

 function add(text){
  const row=parseEntry(text)
  if(!row||spent+row[1]>999999){
   warn('Try “Dinner 1800 split with Rohan” or “Taxi 450 by Meera”. Keep the demo total below ₹10 lakh.')
   return
  }
  setBooks(prev=>prev.map((book,i)=>i===index?[...book,row]:book))
  type('');warn('')
 }

 return <article className="tile demo tabular-nums" aria-label="Interactive expense demo">
  <img className="bob" src="/paisa.svg" alt="Paisa"/>
  <div className="demoGroups flex gap-2" role="group" aria-label="Preview group">
   {groups.map((g,i)=>{
    const Icon=icons[i]
    return <button className="tag" key={g.title} aria-pressed={index===i} onClick={()=>{select(i);warn('');type('')}}><Icon size={15}/>{g.title}</button>
   })}
  </div>
  <div className="trio" aria-live="polite">
   {[budget,spent,budget-spent].map((v,j)=><div className="tile" key={j}>{['Total Budget','Spent','Remaining'][j]}<h2>{money(v)}</h2></div>)}
  </div>
  <div className="flex items-center gap-3 mb-3">
   <div className="h-2 flex-1 overflow-hidden rounded-full bg-[var(--sand)]" role="progressbar" aria-label={title+' budget used'} aria-valuenow={Math.min(100,Math.round(percent))} aria-valuetext={percent.toFixed(1)+'% spent'}>
    <div className={'h-full rounded-full transition-all duration-500 '+color} style={{width:Math.min(percent,100)+'%'}}/>
   </div>
   <small>{percent.toFixed(1)}% spent</small>
  </div>
  <div className="flex items-center justify-between flex-wrap gap-2">
   <div role="group" aria-label="Preview view" className="views inline-flex rounded-full p-1 bg-[var(--sand)]">
    {['Expenses','Settle Up'].map((name,i)=><button key={name} aria-pressed={settle===!!i} onClick={()=>switchView(!!i)}>{name}</button>)}
   </div>
   <small className={settle?"upiBadge":""}>{settle?'Settle via UPI · Preview':rows.length+' entries'}</small>
  </div>
  <div key={index+'-'+settle+'-'+rows.length} className="ledger my-2 overflow-y-auto" tabIndex={0} aria-label={settle?'Balances':'Expenses, newest first'}>
   {settle?<>
    {transfers.length===0&&<p>All settled up.</p>}
    {transfers.map(([from,to,value])=><div className="entry" key={from+'-'+to}>
     <Avatar id={from}/><div><strong>{members[from]}</strong> owes <strong>{members[to]}</strong></div><strong>{money(value)}</strong>
    </div>)}
    <small className="mt-3">Split equally among all three unless a split partner is named.</small>
   </>:newestFirst.map(({row:[label,value,payer,people],i})=>
    <div key={i} className="entry">
     <Avatar id={payer}/><div><strong className="block">{label}</strong>
     <small>Paid by {members[payer]} • {i<2?'Today':i<initial?'Yesterday':'Just now'}{people?' • Split with '+members[people[1]]:''}</small></div>
     <strong>{money(value)}</strong>
    </div>)}
  </div>
  <form onSubmit={e=>{e.preventDefault();add(input)}} className="border-t border-[var(--sand)] pt-3">
   <label htmlFor="demo-entry" className="flex items-center gap-2 text-sm font-bold"><Sparkles size={16}/>Paisa AI <small className="ml-auto font-medium">Demo • You’re Ananya</small></label>
   <div className="demoInput flex items-center my-2 p-1">
    <input id="demo-entry" maxLength={90} value={input} onChange={e=>{type(e.target.value);warn('')}} className="min-w-0 flex-1 px-2 bg-transparent" placeholder="Try typing: Dinner 1800 split with Rohan"/>
    <button className="grid place-items-center rounded-xl bg-[var(--butter)] text-[#1b1b1f] size-11" aria-label="Add demo expense"><ArrowUp size={20}/></button>
   </div>
   {error&&<small role="alert">{error}</small>}
   <div className="chips flex gap-2">{chips.map(chip=><button key={chip} type="button" onClick={()=>add(chip)}>+ {chip}</button>)}</div>
  </form>
 </article>
}

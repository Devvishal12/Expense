'use client'

import {Progress,Tabs,Receipts,Receipt} from '@/components/ui/fusion'
import Parser from './Parser'
import {useState} from 'react'
import {Umbrella, House, Users} from 'lucide-react'
import {groups,members,ledger} from '@/lib/preview.mjs'

const icons=[Umbrella,House,Users]

const money=n=>'₹ '+n.toLocaleString('en-IN',{maximumFractionDigits:2})
function Avatar({id}){
 return <b aria-hidden="true" style={{background:['var(--peach)','var(--sky)','var(--butter)'][id]}}>{members[id][0]}</b>
}

export default function Preview(){
 const [index,select]=useState(0)
 const [books,setBooks]=useState(()=>groups.map(g=>g.rows))
 const [settle,switchView]=useState(false)
 const rows=books[index],{budget,title}=groups[index]
 const entries=rows.map((row,i)=>({row,i}))
 const initial=groups[index].rows.length
 const newestFirst=[...entries.slice(initial).reverse(),...entries.slice(0,initial)]
 const {spent,transfers}=ledger(rows)
 const percent=spent/budget*100


 function add(entry){
  const payer=members.indexOf(entry.paidBy[0].member)
  const row=[entry.title,entry.totalAmount,payer,null,entry]
  setBooks(prev=>prev.map((book,i)=>i===index?[...book,row]:book))
  switchView(false)
 }

 return <article className="tile demo tabular-nums" aria-label="Interactive expense demo">
  <img className="bob" src="/paisa.svg" alt="Paisa"/>
  <div className="demoGroups flex gap-2" role="group" aria-label="Preview group">
   {groups.map((g,i)=>{
    const Icon=icons[i]
    return <button className="tag" key={g.title} aria-pressed={index===i} onClick={()=>{select(i)}}><Icon size={15}/>{g.title}</button>
   })}
  </div>
  <div className="trio" aria-live="polite">
   {[budget,spent,budget-spent].map((v,j)=><div className="tile" key={j}>{['Total Budget','Spent','Remaining'][j]}<h2>{money(v)}</h2></div>)}
  </div>
  <div className="flex items-center gap-3 mb-3">
   <Progress label={title+' budget used'} value={percent}/>
   <small className="mono whitespace-nowrap">{percent.toFixed(1)}% spent</small>
  </div>
  <div className="flex items-center justify-between flex-wrap gap-2">
   <Tabs label="Preview view" items={['Expenses','Settle Up']} value={settle?'Settle Up':'Expenses'} onChange={v=>switchView(v==='Settle Up')}/>
   <span className="previewMeta"><small className="liveTag"><i aria-hidden="true"/>Live preview</small><small className={settle?"upiBadge":""}>{settle?'Settle via UPI · Preview':rows.length+' entries'}</small></span>
  </div>
  <div key={index+'-'+settle} className="ledger my-2 overflow-y-auto" tabIndex={0} aria-label={settle?'Balances':'Expenses, newest first'}>
   {settle?<>
    {transfers.length===0&&<p>All settled up.</p>}
    {transfers.map(([from,to,value])=><div className="entry" key={from+'-'+to}>
     <Avatar id={from}/><div><strong>{members[from]}</strong> owes <strong>{members[to]}</strong></div><strong>{money(value)}</strong>
    </div>)}
    <small className="mt-3">Balances include recorded payments and individual shares.</small>
   </>:<Receipts>{newestFirst.map(({row:[label,value,payer,people,entry],i})=>
    <Receipt key={i} className="entry">
     <Avatar id={payer}/><div><strong className="block">{label}</strong>
     <small>Paid by {entry?entry.paidBy.map(x=>x.member).join(' + '):members[payer]} • {entry?entry.date:i<2?'Today':'Yesterday'}{entry?' • '+entry.category:''}</small></div>
     <strong>{money(value)}</strong>
    </Receipt>)}</Receipts>}
  </div>
  <div className="border-t border-[var(--sand)] pt-3">
   <Parser key={index} names={members} me={members[0]} onSave={add} demo/>
  </div>
 </article>
}

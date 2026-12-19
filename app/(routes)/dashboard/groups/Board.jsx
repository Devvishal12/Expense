'use client'
import {useState} from 'react'
import {usePaisa} from '../_components/Paisa'
import {parseExpense,cash,total,streak} from '@/lib/paisa.mjs'
import {Form} from './Forms'
import Link from 'next/link'
export function Board({groups}){
 const {data,state}=usePaisa()
 const rows=(data?.groups||[]).flatMap(g=>g.items.map(r=>({...r,group:g.name,id:g.id}))).sort((a,b)=>b.date.localeCompare(a.date))
 return <><div className="groupGrid">{groups.map(({title,id,members,spent,admin},i)=>{
 const limit=state.limits?.[id]
 return <Link className="tile" href={'/dashboard/groups/'+id} key={id}><div style={{background:['var(--sky)','var(--butter)','var(--peach)'][i%3]}}><h2>{title}</h2>{members} members</div>
 <section>Spent <b>{cash(spent)}</b> <span className="float-right">{limit?'of '+cash(limit):admin?'Set budget →':'No limit set'}</span><meter min="0" max={limit||1} value={limit?Math.min(spent,limit):0}/>
 {limit&&<p className="mt-2">{spent>limit?'Over budget':'Remaining'} · <b>{cash(Math.abs(limit-spent))}</b></p>}</section></Link>
 })}</div>
 <div className="duo board"><section className="tile"><h2>Recent expenses</h2>{!rows.length&&<p className="py-6">Open a group to share your first expense.</p>}
 {rows.slice(0,8).map((r,i)=><Link className="entry" style={{animationDelay:i*60+'ms'}} key={i} href={'/dashboard/groups/'+r.id}><b>{r.payer[0]}</b><div><strong>{r.name}</strong><small>{r.payer} · {r.group} · {new Date(r.date).toLocaleDateString('en-IN')}</small></div><strong>{cash(r.cost)}</strong></Link>)}</section>
 <div className="stack"><section className="tile mint stack"><h2>Settle up</h2><p>Remind your group to check contributions and settle any open balances.</p>
 <a className="press black w-fit" href={'https://wa.me/?text='+encodeURIComponent('Let’s review our shared expenses and settle up. https://expense-tracker-amber-five.vercel.app/dashboard/groups')} target="_blank" rel="noreferrer">Send reminder</a></section>
 <div className="tile yellow row"><img className="bob" width="52" src="/paisa.svg" alt=""/>{streak(rows)} day streak · Log an expense today.</div></div></div></>
}
export function Stats({id,spent,admin}){
 const {state,save,busy}=usePaisa()
 const limit=state.limits?.[id]
 function edit(){
  const amount=prompt('Group budget in ₹ · visible to all members',limit?limit/100:'')
  if(amount===null)return
  if(!/^\d{1,10}(\.\d{1,2})?$/.test(amount.trim())||+amount<=0){
   alert('Enter a positive amount with up to two decimal places.')
   return
  }
  save({kind:'limit',id,previous:limit??null,value:Math.round(amount*100)})
 }
 const label=limit?cash(limit):admin?'Set limit':'Not set'
 const over=limit&&spent>limit
 return <div className="trio">
  <div className="tile">Total Group Budget<h2>{admin?
   <button disabled={busy} title="Edit group budget" onClick={edit}>{label} ✎</button>:label}</h2></div>
  <div className="tile">Total Spent<h2>{cash(spent)}</h2></div>
  <div className="tile" style={over?{background:'var(--peach)'}:undefined}>
   {over?'Over budget':'Remaining Balance'}<h2>{limit?cash(Math.abs(limit-spent)):'—'}</h2>
  </div>
 </div>
}
export function AddAI({id}){
 const [text,set]=useState(''),[edit,toggle]=useState(true)
 const r=parseExpense(text)
 const label=r&&r.name+' · '+r.category+(r.names.length?' · Split with '+r.names.join(', ')+' · '+cash(r.each)+' each'+(r.extra?' + '+r.extra+'p remainder':''):'')
 return <div className="tile stack"><h2>✧ Add with AI</h2>
 {edit?<textarea className="field" placeholder="dinner 1800 split with Rohan and Meera" aria-label="Describe an expense" value={text} onChange={e=>set(e.target.value)}/>:<p>{text}</p>}
 {r&&<div className="tile mint stack"><strong>🪙 Paisa got this</strong><div className="row">{[cash(r.cost),r.category,...(r.names.length?[cash(r.each)+' each']:[]),'Today'].map(v=><span key={v} className="tag">{v}</span>)}</div><p>{label}</p></div>}
 {edit?<button className="press" disabled={!r||label.length>100} onClick={()=>toggle(false)}>Review split</button>:<Form action="share" group={id} label="Save"><input type="hidden" name="name" value={label}/><input type="hidden" name="amount" value={r.cost/100}/><button className="press" type="button" onClick={()=>toggle(true)}>Edit</button></Form>}
 {r&&label.length>100&&<p>Shorten the description or names.</p>}
 <small>Records one shared expense with a split note. No money moves.</small></div>
}
export function Export({id}){
 const {data}=usePaisa()
 const g=data?.groups.find(item=>item.id===id)
 function download(){
 const csv=[['Expense','Payer','Date','INR'],...g.items.map(r=>[r.name,r.payer,r.date,(r.cost/100).toFixed(2)])].map(line=>line.map(v=>'"'+v.replace(/^[=+@\s-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const a=document.createElement('a')
 a.href=URL.createObjectURL(new Blob(['\ufeff'+csv],{type:'text/csv'}));a.download='group.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 return <button className="press" disabled={!g} onClick={download}>Export</button>
}

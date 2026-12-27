'use client'
import {Progress} from '@/components/ui/fusion'
import {downloadGroupLedger} from '@/app/_components/PaisaBrowserAction'
import Parser from '@/app/_components/Parser'
import {saveReviewedExpense} from '@/app/actions'
import {useRouter} from 'next/navigation'
import {usePaisa} from '../_components/Paisa'
import {cash,total,streak} from '@/lib/paisa.mjs'

import Link from 'next/link'
export function Board({groups}){
 const {data,state}=usePaisa()
 const rows=(data?.groups||[]).flatMap(g=>g.items.map(r=>({...r,group:g.name,id:g.id}))).sort((a,b)=>b.date.localeCompare(a.date))
 return <><div className="groupGrid">{groups.map(({title,id,members,spent,admin},i)=>{
 const limit=state.limits?.[id],over=limit&&spent>limit
 return <Link className={'tile groupCard'+(over?' overBudget':'')} href={'/dashboard/groups/'+id} key={id}><div style={{background:['var(--sky)','var(--butter)','var(--peach)'][i%3]}}><h2>{title}</h2><span className="memberCount">{members} {members===1?'member':'members'}</span></div>
 <section>Spent <b>{cash(spent)}</b> <span className="float-right">{limit?'of '+cash(limit):admin?'Set budget':'No limit set'}</span><Progress index={i} value={limit?100*spent/limit:0}/>
 {limit&&<p className={'mt-2 '+(over?'overText':'okText')}>{over?'Over budget':'Remaining'} · <b>{cash(Math.abs(limit-spent))}</b></p>}</section></Link>
 })}</div>
 <div className="duo board"><section className="tile"><h2>Recent expenses</h2>{!rows.length&&<p className="py-6">Open a group to share your first expense.</p>}
 {rows.slice(0,8).map((r,i)=><Link className="entry" key={i} href={'/dashboard/groups/'+r.id}><b>{r.payer[0]}</b><div><strong>{r.name}</strong><small>{r.payer} · {r.group} · {new Date(r.date).toLocaleDateString('en-IN')}</small></div><strong>{cash(r.cost)}</strong></Link>)}</section>
 <div className="stack"><section className="tile mint stack"><h2>Settle up</h2><p>Remind your group to check contributions and settle any open balances.</p>
 <a className="press black w-fit" href={'https://wa.me/?text='+encodeURIComponent('Let’s review our shared expenses and settle up. https://expense-tracker-amber-five.vercel.app/dashboard/groups')} target="_blank" rel="noreferrer">Send reminder</a></section>
 <div className="tile yellow row"><img className="bob" width="52" src="/paisa.svg" alt=""/>{streak(rows)} day streak · Log an expense today.</div></div></div></>
}
export function Stats({id,spent,admin,net}){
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
 return <div className="trio groupMetrics">
  {net!=null&&<div className="tile">{net<0?'You owe':net>0?'Owed to you':'Settled'}<h2 className={net<0?'overText':'okText'}>{cash(Math.abs(net))}</h2><small>Reviewed splits only</small></div>}
  <div className="tile">Total Group Budget<h2>{admin?
   <button disabled={busy} title="Edit group budget" onClick={edit}>{label} · Edit</button>:label}</h2></div>
  <div className="tile">Total spent<h2>{cash(spent)}</h2><Progress value={limit?100*spent/limit:0}/></div>
  <div className="tile" style={over?{background:'var(--peach)'}:undefined}>
   {over?'Over budget':'Remaining Balance'}<h2>{limit?cash(Math.abs(limit-spent)):'—'}</h2>
  </div>
 </div>
}
export function AddAI({id,names,me,admin}){
 const router=useRouter()
 async function save(entry){
  await saveReviewedExpense(id,entry)
  window.dispatchEvent(new Event('ledger-refresh'))
  router.refresh()
 }
 return <section className="tile"><Parser admin={admin} names={names} me={me} onSave={save}/></section>
}
export function Export({id}){
 const {data}=usePaisa()
 const g=data?.groups.find(item=>item.id===id)
 function download(){
  downloadGroupLedger(g.items.map(r=>({name:r.name,payer:r.payer,date:r.date,amount:(r.cost/100).toFixed(2)})))
 }
 return <button className="press" disabled={!g} onClick={download}>Export</button>
}

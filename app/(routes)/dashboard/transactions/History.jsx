'use client'

import {Receipts,Receipt} from '@/components/ui/fusion'
import {useState,useTransition} from 'react'
import {useRouter} from 'next/navigation'
import InvoiceDialog from './InvoiceDialog'
import Link from 'next/link'
import {Trash2, Plus} from 'lucide-react'
import {toast} from 'sonner'
import ShareExpense from '@/components/ShareExpense'
import {removeExpense} from '@/app/actions'
import {dateKey,indiaDate,money,total,format} from '@/lib/spending.mjs'

const defaults={search:'',budget:'',from:'',to:'',sort:'Newest first'}
export default function History({rows,groups,from,to}){
  const router=useRouter()
  const [checked,check]=useState([])
  const [pending,start]=useTransition()
  const [filters,set]=useState({...defaults,from,to})
  function field(key){
    return {value:filters[key],onChange:e=>{check([]);set({...filters,[key]:e.target.value})}}
  }
  const budgets=new Map(rows.map(e=>[String(e.budgetId),e.category]))
  const invalid=filters.to && filters.from>filters.to
  const shown=rows.map(e=>({...e,day:dateKey(indiaDate(e.createdAt)),paise:Math.round(Number(e.amount)*100)}))
    .filter(e=>e.day>=filters.from && (!filters.to || e.day<=filters.to) &&
      (!filters.budget || filters.budget===String(e.budgetId)) &&
      (e.name+' '+e.category).toLowerCase().includes(filters.search.trim().toLowerCase()))
  if(filters.sort==='Oldest first') shown.reverse()
  if(filters.sort==='Highest amount') shown.sort((a,b)=>b.paise-a.paise)
  if(filters.sort==='Lowest amount') shown.sort((a,b)=>a.paise-b.paise)
  async function remove(row){
    if(!window.confirm(row.shared.length?'Delete this expense and its group shares?':'Delete this expense?'))return
    start(async()=>{
      try{await removeExpense(row.id);router.refresh();toast.success('Expense deleted')}
      catch{toast.error('Could not delete expense')}
    })
  }
  const selected=shown.filter(row=>checked.includes(row.id))
  return <main className="overview">
    <section className="box">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Transaction history</h2>
        <Link className="pill primaryPill" href="/dashboard/budgets"><Plus size={16}/> Add expense</Link>
      </div>
      <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-5 text-sm [&_label]:grid [&_label]:min-w-0 [&_label]:gap-2 [&_input]:w-full [&_select]:w-full [&_input]:rounded-xl [&_select]:rounded-xl [&_input]:p-3 [&_select]:p-3">
        <label>Search expenses<input type="search" placeholder="Name or budget" {...field('search')}/></label>
        <label>Budget<select {...field('budget')}><option value="">All budgets</option>
          {[...budgets].map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
        <label>From<input type="date" {...field('from')}/></label>
        <label>To<input type="date" {...field('to')}/></label>
        <label>Sort by<select {...field('sort')}>{['Newest first','Oldest first','Highest amount','Lowest amount'].map(s=><option key={s}>{s}</option>)}</select></label>
      </div>
      {invalid && <p role="alert" className="mt-3 font-semibold text-foreground">Choose an end date on or after the start date.</p>}
    </section>
    <section className="box">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-3">
        <div><small>{shown.length} of {rows.length} personal expenses · IST</small><h2>{money(total(shown))}</h2></div>
        <button className="pill" onClick={()=>{check([]);set(defaults);router.replace('/dashboard/transactions')}}>Reset filters</button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b pb-4">
        <label className="inline-flex min-h-11 items-center gap-2 text-sm">
          <input type="checkbox" className="size-4" disabled={!shown.length} checked={shown.length>0 && shown.length===selected.length}
            onChange={e=>check(e.target.checked?shown.map(row=>row.id):[])}/>
          Select all filtered ({selected.length} selected)
        </label>
        <InvoiceDialog rows={selected}/>
      </div>
      {!invalid && !shown.length && <p className="muted py-6">{rows.length?'No matching expenses.':'Your personal expenses will appear here.'}</p>}
      <Receipts>{shown.map(e=><Receipt key={e.id} className="transaction flex-wrap">
        <input type="checkbox" className="size-4 shrink-0" aria-label={'Select '+e.name} checked={checked.includes(e.id)}
          onChange={ev=>check(ev.target.checked?[...checked,e.id]:checked.filter(id=>id!==e.id))}/>
        <Link className="min-w-0 flex-1 basis-36" href={'/dashboard/expenses/'+e.budgetId}>
          <p className="font-medium">{e.name}</p><small>{e.category} · {format(indiaDate(e.createdAt),{dateStyle:'medium'})}</small>
        </Link>
        <strong>{money(e.paise)}</strong>
        <div className="flex items-center gap-3 ml-auto sm:ml-4">
          <ShareExpense expense={e} groups={groups} refresh={()=>router.refresh()}/>
          <button disabled={pending} aria-label={'Delete '+e.name} className="pill iconOnly danger" onClick={()=>remove(e)}><Trash2 size={15}/></button>
        </div>
      </Receipt>)}</Receipts>
    </section>
  </main>
}

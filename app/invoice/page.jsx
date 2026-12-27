'use client'
import {useEffect,useState} from 'react'
import {format,indiaDate,money} from '@/lib/spending.mjs'
import DownloadInvoice from './Download'
import {readInvoice} from './actions'

export default function Invoice(){
  const [item,set]=useState()
  useEffect(()=>{
    let current=0
    function load(){
      const id=++current
      set(undefined)
      readInvoice(location.hash.slice(1)).then(data=>{if(current===id)set(data)}).catch(()=>{if(current===id)set(null)})
    }
    load()
    window.addEventListener('hashchange',load)
    return ()=>{current++;window.removeEventListener('hashchange',load)}
  },[])
  if(!item)return <main className="p-10 text-center">{item===undefined?'Opening invoice…':'Invoice unavailable. This link may have expired or been revoked.'}</main>
  const total=item.entries.reduce((sum,e)=>sum+Math.round(Number(e.amount)*100),0)
  return <main className="mx-auto my-8 max-w-2xl rounded-2xl border p-5 sm:p-9 tabular-nums">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><small className="mono">Expense · INV-{item.token.slice(0,8).toUpperCase()}</small>
        <h1 className="text-2xl font-semibold">Expense invoice</h1></div>
      <DownloadInvoice invoice={item}/>
    </div>
    <p className="mono mb-6 mt-2 text-sm">Issued {format(indiaDate(item.issued),{dateStyle:'medium'})} · Personal expense summary</p>
    {item.entries.map((e,i)=><article className="flex flex-wrap justify-between gap-2 border-t py-4" key={i}>
      <div className="min-w-0 break-words"><strong>{e.name}</strong><p className="mono text-sm text-zinc-600">{e.category} · {format(indiaDate(e.createdAt),{dateStyle:'medium'})}</p></div>
      <span className="mono">{money(Math.round(Number(e.amount)*100))}</span>
    </article>)}
    <div className="flex flex-wrap justify-between rounded-lg bg-muted p-4 text-lg text-foreground">Total <strong className="mono">{money(total)}</strong></div>
  </main>
}

'use client'

import {useState} from 'react'
import Link from 'next/link'
import {ArrowUpRight} from 'lucide-react'
import {Chart, Calendar, Breakdown} from '../_components/LazyAnalytics'
import {analyze, dateKey, indiaDate, money, shift, total} from '@/lib/spending.mjs'

export default function Report({rows}){
  const [anchor,setAnchor]=useState(()=>indiaDate(rows[0]?.createdAt??Date.now()))
  const [period,setPeriod]=useState('Monthly')
  const [day,setDay]=useState(null)
  const [focus,setFocus]=useState(null)
  const data=rows.map(e=>({...e,day:dateKey(indiaDate(e.createdAt)),paise:Math.round(Number(e.amount)*100)}))
  const view=analyze(data,anchor,period)
  const from=day??focus?.day??view.bars[0].day
  const to=day??dateKey(shift(new Date((focus??view.bars.at(-1)).end),-1))
  const items=view.items.filter(e=>e.day>=from && e.day<=to)
  const spent=total(items)
  const sums=new Map()
  for(const e of items) sums.set(e.category,(sums.get(e.category)??0)+e.paise)
  const parts=[...sums].sort((a,b)=>b[1]-a[1])
  function choose(date,single=false){
    setAnchor(date)
    setDay(single?dateKey(date):null)
    setFocus(null)
  }
  return <main className="overview">
    <div className="feature">
      <Chart view={view} period={period} setPeriod={p=>{setPeriod(p);choose(anchor)}} focus={focus}
        select={b=>{setDay(null);setFocus(b)}}/>
      <Calendar data={data} anchor={anchor} day={day} choose={choose}/>
    </div>
    <div className="box">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>Personal spending</h2>
        <span className="mono text-sm">{from}{to!==from && ' – '+to}</span>
        {(focus||day) && <button className="pill mini" onClick={()=>choose(anchor)}>Clear selection</button>}
        <Link className="pill gap-1" href={'/dashboard/transactions?from='+from+'&to='+to}>View transactions <ArrowUpRight size={16}/></Link>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[['Total spent',money(spent)],['Transactions',items.length],['Average expense',money(items.length?Math.round(spent/items.length):0)],['Largest expense',money(items.reduce((n,e)=>Math.max(n,e.paise),0))]].map(([label,value])=>
          <div className="inset" key={label}><small>{label}</small><strong>{value}</strong></div>)}
      </div>
    </div>
    <div className="grid gap-3 lg:grid-cols-2">
      <Breakdown view={{spent,parts}}/>
      <section className="box">
        <h2>Budget totals</h2>
        {parts.map(([name,amount])=><div key={name} className="transaction text-sm">
          <span className="min-w-0 flex-1">{name}</span><strong>{money(amount)}</strong>
        </div>)}
        {!parts.length && <p className="muted mt-4">No spending recorded for these dates.</p>}
      </section>
    </div>
  </main>
}

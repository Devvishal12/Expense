'use client'

import { useState } from 'react'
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
const colors = ['bg-orange-100 text-orange-900','bg-sky-100 text-sky-900','bg-violet-100 text-violet-900']
const money = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR',maximumFractionDigits:0})

export default function Preview() {
  const [index,setIndex] = useState(0)
  const {title,budget,rows} = groups[index]
  const members = new Map()
  let spent = 0
  for (const [,,person,amount] of rows) {
    spent += amount
    members.set(person,(members.get(person) ?? 0)+amount)
  }
  const percentage = spent*100/budget
  const progress = percentage<75 ? 'bg-[#059669]' : percentage<=95 ? 'bg-amber-500' : 'bg-rose-600'
  const avatar = person => (
    <span aria-hidden className={'inline-grid size-6 shrink-0 place-items-center rounded-full text-[11px] font-semibold '+colors[[...members.keys()].indexOf(person)]}>{person[0]}</span>
  )

  return (
    <section aria-label="Interactive group preview" className="mx-auto max-w-[57rem] px-3 sm:px-6">
      <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-xl shadow-stone-200/60">
        <div className="flex items-center justify-between border-b border-stone-200 px-2 pt-1 sm:px-7">
          <div className="flex w-full sm:w-auto sm:gap-5" role="group" aria-label="Choose a sample group">
            {groups.map(({emoji,title},i)=>(
              <button key={title} type="button" aria-pressed={i===index} onClick={()=>setIndex(i)}
                className="flex min-h-16 flex-1 cursor-pointer flex-col items-center justify-center gap-1 border-b-2 border-transparent text-[11px] font-medium text-zinc-600 transition-colors hover:text-zinc-900 focus-visible:outline-zinc-900 aria-pressed:border-zinc-900 aria-pressed:text-zinc-900 sm:min-h-14 sm:flex-none sm:flex-row sm:gap-2 sm:px-2 sm:text-sm">
                <span aria-hidden className="text-base">{emoji}</span>{title}
              </button>
            ))}
          </div>
          <span className="hidden text-[10px] font-semibold uppercase tracking-[0.15em] text-zinc-500 sm:inline">Demo</span>
        </div>
        <div className="px-4 pt-6 sm:px-8 sm:pt-8">
          <dl aria-live="polite" aria-atomic="true" className="grid grid-cols-3 gap-2">
            {[[ 'Total Group Budget',budget ],['Total Spent',spent],['Remaining Balance',budget-spent]].map(([label,value],i)=>(
              <div key={label} className={'flex flex-col justify-between '+['','text-center','text-right'][i]}>
                <dt className="text-balance text-[11px] leading-4 text-zinc-600 sm:text-sm">{label}</dt>
                <dd className={'mt-2 text-[clamp(1rem,4.5vw,1.85rem)] font-semibold tracking-tight '+(i===2 && value>0?'text-[#059669]':'')}>{money.format(value)}</dd>
              </div>
            ))}
          </dl>
          <div role="progressbar" aria-label={title+' budget used'} aria-valuenow={Math.min(100,Math.round(percentage))} className="mt-5 h-2 overflow-hidden rounded-full bg-stone-100">
            <div style={{width:Math.min(100,percentage)+'%'}} className={'h-full rounded-full motion-safe:transition-all motion-safe:duration-300 '+progress}/>
          </div>
          <div key={title} className="motion-safe:animate-in motion-safe:fade-in motion-safe:duration-200">
            <h2 className="mt-7 mb-2 text-xs font-semibold uppercase tracking-widest text-zinc-500">Recent expenses<span className="sm:hidden"> · Demo</span></h2>
            <ul className="divide-y divide-stone-200">
              {rows.map(([Icon,name,person,amount],i)=>(
                <li key={name} className="grid grid-cols-[auto_1fr_auto] items-center gap-x-2 gap-y-1 py-3 text-sm sm:grid-cols-[auto_1.5fr_1fr_1fr_6rem] sm:gap-4">
                  <span className="row-span-3 grid size-9 place-items-center rounded-lg bg-stone-100 text-zinc-700 sm:row-span-1"><Icon size={18} strokeWidth={1.6} aria-hidden/></span>
                  <span className="font-medium">{name}</span>
                  <span className="col-start-2 flex items-center gap-1.5 sm:col-auto text-xs text-zinc-600 sm:text-sm">{avatar(person)}{person}</span>
                  <time className="col-start-2 text-[11px] text-zinc-500 sm:col-auto sm:text-xs">{times[i]}</time>
                  <span className="col-start-3 row-start-1 self-start text-right font-semibold sm:col-auto sm:row-auto sm:self-center">{money.format(amount)}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-stone-200 bg-stone-50/70 px-4 py-4 sm:px-8">
          <h3 className="mr-3 w-full text-xs font-medium text-zinc-600 md:w-auto">Member contributions</h3>
          {[...members].map(([person,total])=>(
            <span key={person} className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white py-1 pl-1 pr-3 text-xs">
              {avatar(person)}{person}<span className="font-semibold">{money.format(total)}</span>
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

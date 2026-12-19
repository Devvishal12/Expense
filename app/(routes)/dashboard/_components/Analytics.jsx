import {ChevronLeft,ChevronRight,ChartColumn, Sparkles, ArrowUpRight} from 'lucide-react'
import {dateKey,indiaDate,shift,monthStart,money,total,format} from '@/lib/spending.mjs'

const shades=['#ff9347','#57cb97','#ffcd4b','#79a8ff','#b699ff','#74747e']
const short=n=>new Intl.NumberFormat('en-IN',{notation:'compact',maximumFractionDigits:1}).format(n/100)

export function Chart({view,period,setPeriod,focus,select}){
  const {bars,spent,previous}=view
  const max=Math.max(...bars.map(x=>x.amount))
  const step=Math.max(1,Math.ceil(max/400))*100
  const change=previous?Math.round(100*(spent-previous)/previous):null
  const highlight=focus?.day??bars.find(x=>x.amount===max)?.day
  return <section className="graph">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>Expenses</h2>
      <div className="segments">{['Weekly','Monthly','Yearly'].map(name=>
        <button key={name} aria-pressed={name===period} onClick={()=>setPeriod(name)}>{name}</button>)}</div>
    </div>
    <div className="mt-3 flex flex-wrap items-center gap-3">
      <strong className="figure">{money(spent)}</strong>
      {change!==null && <span className={change>0?'delta up':'delta'}>{change>0?'+':''}{change}%</span>}
      <small>vs {money(previous)} previous period</small>
    </div>
    <div className="bars">
      <div className="axis">{[4,3,2,1,0].map(n=><span key={n}>{short(n*step)}</span>)}</div>
      {bars.map(b=><button key={b.day} title={b.label+' · '+money(b.amount)}
        aria-label={b.label+' '+money(b.amount)} aria-pressed={focus?.day===b.day}
        className={highlight===b.day && b.amount?'highlight':''} onClick={()=>select(focus?.day===b.day?null:b)}>
        <span className="column" style={{height:Math.max(1,100*b.amount/(step*4))+'%'}}>
          {b.amount>0 && <i/>}
          {b.amount>0 && <b>{money(b.amount)}</b>}
        </span>
        <span className="tick">{b.label}</span>
      </button>)}
      {!max && <p className="absolute inset-x-0 top-1/2 text-center text-sm pointer-events-none">No expenses in this period</p>}
    </div>
  </section>
}

export function Calendar({data,anchor,choose,day}){
  const first=monthStart(anchor)
  const offset=(first.getUTCDay()+6)%7
  const length=shift(first,-1,1).getUTCDate()
  const days=Array.from({length:Math.ceil((offset+length)/7)*7},(_,i)=>i-offset+1)
  const month=data.filter(e=>e.day.startsWith(dateKey(first).slice(0,7)))
  const today=dateKey(indiaDate(Date.now()))
  return <section className="calendar">
    <div className="flex items-center justify-between">
      <button className="tool" aria-label="Previous month" onClick={()=>choose(shift(first,-1))}><ChevronLeft size={16}/></button>
      <button title="Go to today" onClick={()=>choose(indiaDate(Date.now()))}>{format(first,{month:'long',year:'numeric'})}</button>
      <button className="tool" aria-label="Next month" onClick={()=>choose(shift(first,0,1))}><ChevronRight size={16}/></button>
    </div>
    <div className="dates">
      {'MTWTFSS'.split('').map((l,i)=><small key={i}>{l}</small>)}
      {days.map(n=>{
        if(n<1||n>length)return <span key={n}/>
        const d=shift(first,n-1),key=dateKey(d)
        const amount=total(month.filter(e=>e.day===key))
        return <button key={n} aria-label={key+' '+money(amount)} aria-pressed={key===dateKey(anchor)} aria-current={key===today?'date':undefined}
          onClick={()=>choose(d,day!==key)}>{n}{amount>0 && <i/>}</button>
      })}
    </div>
    <div className="daySum"><ChartColumn size={20}/><div><small>{day?'Selected date':'Month total'}</small>
      <strong>{money(total(day?month.filter(e=>e.day===day):month))}</strong></div>
      <button className="ml-auto text-xs" onClick={()=>choose(indiaDate(Date.now()))}>Today</button>
    </div>
  </section>
}

export function Breakdown({view}){
  const {parts,spent}=view
  const slices=parts.length>6?[...parts.slice(0,5),['Other',parts.slice(5).reduce((sum,p)=>sum+p[1],0)]]:parts
  let pos=0
  const gradient=slices.map(([,amount],i)=>{
    const start=pos
    pos+=amount*100/spent
    return shades[i]+' '+start+'% '+(pos-Math.min(.5,(pos-start)/4))+'%, var(--panel) '+pos+'%'
  })
  return <section className="box">
    <h2>Spending by budget</h2>
    <div className="split">
      <div className="wheel" style={{background:spent?'conic-gradient(from 120deg,'+gradient.join(',')+')':'var(--line)'}}>
        <div><strong title={money(spent)}>{spent>9999999?'₹'+short(spent):money(spent)}</strong><small>Total</small></div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2">{slices.map(([name,value],i)=>
        <li className="flex items-center gap-2 text-xs" key={i} title={name+' '+money(value)}>
          <i className="size-2 shrink-0 rounded-full" style={{background:shades[i]}}/><span className="truncate">{name}</span>
          <span className="ml-auto shrink-0 whitespace-nowrap">{Math.round(value*100/spent)}%</span>
        </li>)}</ul>
    </div>
    <p className="inset">{spent?parts[0][0]+' leads with '+money(parts[0][1])+' this period.':'Add an expense to see your spending mix.'}</p>
  </section>
}

export function Insights({view,budgets}){
  const limit=budgets.reduce((sum,b)=>sum+Math.round(Number(b.amount)*100),0)
  const used=budgets.reduce((sum,b)=>sum+Math.round(b.totalSpend*100),0)
  const over=budgets.filter(b=>b.totalSpend>Number(b.amount))
  const {spent,previous,items}=view
  return <section className="box flex flex-col gap-4">
    <h2 className="flex items-center gap-2"><Sparkles size={19} color="#83afff"/> Spending insights</h2>
    <p className="muted text-sm leading-relaxed">{!items.length?'Select a month with expenses to explore your spending.':previous===spent?"Spending matches the previous period.":previous?
      'You spent '+money(Math.abs(previous-spent))+(spent>previous?' more':' less')+' than in the previous period.':
      'You averaged '+money(Math.round(spent/items.length))+' per expense this period.'}
      {' '}{over.length?'Review '+over[0].name+' — it’s above its limit.':limit?'All budgets are within their limits.':'Create a budget to track a spending limit.'}</p>
    <div className="grid grid-cols-2 gap-2 mt-auto">
      <div className="inset"><small>All budgets</small><strong>{money(limit)}</strong></div>
      <div className="inset"><small>{used>limit?'Over budget':'Remaining'}</small><strong>{money(Math.abs(limit-used))}</strong></div>
    </div>
    <a className="flex items-center gap-1 text-sm" href="#budgets">Manage budgets <ArrowUpRight size={15}/></a>
  </section>
}

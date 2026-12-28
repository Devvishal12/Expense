import {Badge} from '@astryxdesign/core/Badge'
import {Tabs} from '@/components/ui/fusion'
import {ChevronLeft,ChevronRight,ChartColumn} from 'lucide-react'
import {dateKey,indiaDate,shift,monthStart,money,total,format} from '@/lib/spending.mjs'

const shades=['var(--plot-alt)','#52525B','#95A0AF','color-mix(in srgb,var(--plot-alt),#52525B)','var(--text-muted)','color-mix(in srgb,#95A0AF,#52525B)']
const short=n=>new Intl.NumberFormat('en-IN',{notation:'compact',maximumFractionDigits:1}).format(n/100)

export function Chart({view,incomeView,period,setPeriod,focus,select}){
  const {bars,spent,previous}=view
  const showIncome=incomeView!=null
  const max=Math.max(0,...bars.map(x=>x.amount),...(incomeView?.bars.map(x=>x.amount)??[]))
  const step=Math.max(1,Math.ceil(max/400))*100
  const change=previous?Math.round(100*(spent-previous)/previous):null
  return <section className="graph financeChart" aria-label={showIncome?"Income and expenses":"Expenses"}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2>{showIncome?"Income and expenses":"Expenses"}</h2>
      <Tabs label="Spending period" items={['Weekly','Monthly','Yearly']} value={period} onChange={setPeriod}/>
    </div>
    <div className="chartSummary">
      <div><span className="chartSeries"><i/> Expenses</span><strong className="figure">{money(spent)}</strong>
        <small>{change!==null && <>{change>0?'+':''}{change}% · </>}vs {money(previous)} previous period</small>
      </div>
      {showIncome&&<div><span className="chartSeries incomeSeries"><i/> Income</span><strong className="figure">{money(incomeView.spent)}</strong>
        <small>From synced personal records</small>
      </div>}
      <Badge className="chartPeriod" label={period}/>
    </div>
    <div className="bars financeBars">
      <div className="axis" aria-hidden="true">{[4,3,2,1,0].map(n=><span key={n}>{short(n*step)}</span>)}</div>
      {bars.map((b,i)=>{
        const income=incomeView?.bars[i]?.amount
        const label=b.label+', '+b.day+', expenses '+money(b.amount)+(income!=null?', income '+money(income):'')
        return <button type="button" key={period+b.day} aria-label={label} aria-pressed={focus?.day===b.day}
          onClick={()=>select(focus?.day===b.day?null:b)}>
          <span className="financeColumns" aria-hidden="true">
            <span className="column expenseColumn" style={{height:100*b.amount/(step*4)+'%'}}/>
            {income!=null&&<span className="column incomeColumn" style={{height:100*income/(step*4)+'%'}}/>}
          </span>
          <span className="barReadout" aria-hidden="true">{label}</span>
          <span className="tick" aria-hidden="true">{b.label}</span>
        </button>
      })}
      {!max && <p className="absolute inset-x-0 top-1/2 text-center text-sm pointer-events-none">No {showIncome?'activity':'expenses'} in this period</p>}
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
  const arcs=spent?slices.map(([,amount],i)=>{
    const share=amount*100/spent
    const start=pos
    pos+=share
    return <circle key={i} cx="50" cy="50" r="43.5" pathLength="100" stroke={shades[i]}
      strokeDasharray={Math.max(0,share-Math.min(.5,share/4))+' 100'} strokeDashoffset={-start}/>
  }):null
  return <section className="box">
    <h2>Spending by budget</h2>
    <div className="split">
      <div className="wheel">
        <svg viewBox="0 0 100 100" fill="none" strokeWidth="13" aria-hidden="true">
          <circle cx="50" cy="50" r="43.5" stroke={spent?'var(--panel)':'var(--line)'}/>
          <g transform="rotate(30 50 50)">{arcs}</g>
        </svg>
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

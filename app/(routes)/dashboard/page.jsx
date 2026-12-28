'use client'
import {Receipt,Receipts,Badge} from '@/components/ui/fusion'
import {useEffect,useState} from 'react'
import MoneyWrapped from './_components/MoneyWrapped'
import GroupGlobe from './_components/GroupGlobe'
import {useUser} from '@clerk/nextjs'
import {Plus,Trash2,ArrowUpRight,Users,ArrowDownLeft,Wallet,ChartNoAxesCombined} from 'lucide-react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import {toast} from 'sonner'
import {Chart,Calendar,Breakdown} from './_components/LazyAnalytics'
import GeminiChat from './_components/GeminiChat'
import Assistant from './_components/Assistant'
import {analyze,dateKey,indiaDate,format,money,total} from '@/lib/spending.mjs'
import ShareExpense,{useGroups} from '@/components/ShareExpense'
import BudgetItem from './budgets/_components/BudgetItem'
import CreateBudget from './budgets/_components/CreateBudget'
import * as api from '@/app/actions'

const Comparison = dynamic(() => import('./_components/BarChartDashboard'), {
  ssr: false,
  loading: () => <p role="status" className="p-4" style={{minHeight: 400}}>Loading budget comparison…</p>
})

export default function Dashboard(){
  const {user}=useUser()
  return user ? <Overview key={user.id} userId={user.id}/> : null
}

function Overview({userId}){
  const groups=useGroups(userId)
  const [info,setInfo]=useState(null)
  const [error,setError]=useState(false)
  const [period,setPeriod]=useState('Yearly')
  const [anchor,setAnchor]=useState(null)
  const [filter,setFilter]=useState(null)
  const [day,setDay]=useState(null)
  const [all,setAll]=useState(false)
  async function refresh(){
    try {
      const [budgets,expenses,totals,income]=await Promise.all([api.budgets(),api.expenses(),api.groupTotals(),api.incomeEntries().catch(()=>null)])
      const data=expenses.map(e=>({...e,paise:Math.round(Number(e.amount)*100),day:dateKey(indiaDate(e.createdAt))}))
      setAnchor(old=>old??indiaDate(data[0]?.createdAt??Date.now()))
      setInfo({budgets,data,totals,income})
      setError(false)
    } catch { setError(true) }
  }
  useEffect(()=>{refresh();window.addEventListener('ledger-refresh',refresh);return ()=>window.removeEventListener('ledger-refresh',refresh)},[])
  async function remove(e){
    if(!window.confirm(e.shared.length?'Delete this expense and its group shares?':'Delete this expense?'))return
    try{await api.removeExpense(e.id);await refresh();toast.success('Expense deleted')}
    catch{toast.error('Could not delete expense')}
  }
  if(error)return <button className="tool px-4" onClick={refresh}>Unable to load · Retry</button>
  if(!info)return <p role="status" className="p-6">Loading your overview</p>
  const {budgets,data,totals,income}=info
  const view=analyze(data,anchor,period)
  const incomeView=income===null?null:analyze(income,anchor,period)
  const shown=day?data.filter(e=>e.day===day):filter?data.filter(e=>e.day>=filter.day&&e.day<filter.end):data
  function choose(d,single=false){setAnchor(d);setDay(single?dateKey(d):null);setFilter(null);setAll(false)}
  const month=dateKey(indiaDate(Date.now())).slice(0,7)
  const spent=total(data.filter(row=>row.day.startsWith(month)))
  const limit=budgets.reduce((sum,b)=>sum+Math.round(Number(b.amount)*100),0)
  const left=limit-budgets.reduce((sum,b)=>sum+Math.round(Number(b.totalSpend||0)*100),0)
  const metrics=[
    ['Spent this month',spent,'#transactions',null,ChartNoAxesCombined],
    ['You owe',totals.length?null:0,'/dashboard/groups','overText',ArrowUpRight],
    ['Owed to you',totals.length?null:0,'/dashboard/groups','okText',ArrowDownLeft],
    ['Left in budget',limit?left:null,'#budgets',left<0?'overText':'',Wallet]
  ]
  return <main className="overview financeOverview">
    <section className="metricStrip" aria-label="Spending overview">
      {metrics.map(([label,value,href,tone,Icon],i)=><Link key={label} href={href} style={{'--metric-index':i}}>
        <Icon className="metricIcon" aria-hidden="true" size={20}/>
        <span>{label}</span>
        <strong className={value?tone:''}>{value===null?(i===3?'Set a budget':'View groups'):money(value)}</strong>
        <div className="metricTrack"><i key={value} className="growAcross" style={{
          '--i':i,width:Math.min(100,100*Math.abs(value)/(limit||spent||1))+'%',
          background:tone==='overText'?'var(--overspent)':'var(--positive)'
        }}/></div>
      </Link>)}
    </section>

    <div className="feature" id="analytics">
      <Chart view={view} incomeView={incomeView} period={period} setPeriod={p=>{setPeriod(p);choose(anchor)}} focus={filter}
        select={b=>{setDay(null);setFilter(b);setAll(false)}}/>
      <Calendar data={data} anchor={anchor} day={day} choose={choose}/>
    </div>

    <div className="quickGrid">
      <GeminiChat quick/>
      <Link className="bento quickLink" href="#budgets"><span>Budgets</span><Badge>{budgets.length}</Badge><small className="w-full mono">{budgets.length?budgets.filter(b=>Number(b.totalSpend)>Number(b.amount)).length+' over limit':'Set your first limit'}</small><ArrowUpRight size={18}/></Link>
      <Link className="bento quickLink" href="/dashboard/groups"><span>Group splits</span><Badge>{totals.length}</Badge><small className="w-full">Review balances</small><ArrowUpRight size={18}/></Link>
    </div>
    <div className="lower">
      <Assistant key={[period,dateKey(anchor),view.spent,budgets.length,data.length].join('-')} view={view} budgets={budgets} period={period} anchor={anchor}/>
      <Breakdown view={view}/>
      <section className="box" id="transactions">
        <div className="flex items-center justify-between gap-2">
          <h2>{day||filter?'Transactions':'Recent transactions'}</h2>
          <Link className="tool raisedAction" href="/dashboard/budgets" title="Choose a budget to add an expense"><Plus size={17}/></Link>
        </div>
        {(day||filter) && <button className="pill mini mt-2" onClick={()=>choose(anchor)}>{day??filter.label} · Clear filter ×</button>}
        {!shown.length && <p className="muted py-8 text-sm">No expenses here yet. Choose a budget to add one.</p>}
        <Receipts>{(all?shown:shown.slice(0,3)).map(e=><Receipt key={e.id} className="transaction">
          <Link className="min-w-0 flex-1" href={'/dashboard/expenses/'+e.budgetId}>
            <p className="truncate text-sm">{e.name}</p>
            <small className="block truncate">{format(indiaDate(e.createdAt),{day:'numeric',month:'short',year:'numeric'})} · {e.category}</small>
          </Link>
          <div className="text-right text-sm"><span>{money(e.paise)}</span>
            <ShareExpense expense={e} groups={groups} refresh={refresh}/>
          </div>
          <button title="Delete expense" className="pill iconOnly danger" onClick={()=>remove(e)}><Trash2 size={15}/></button>
        </Receipt>)}</Receipts>
        {shown.length>3 && <button className="mt-4 flex items-center gap-1 text-sm" onClick={()=>setAll(!all)}>{all?'Show less':'View all transactions'} <ArrowUpRight size={15}/></button>}
      </section>
    </div>
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_350px] items-start">
    <section className="box">
      <div className="flex justify-between gap-3"><h2>Group spending</h2><Link className="inline-flex items-center gap-1 text-sm" href="/dashboard/groups">Open groups <ArrowUpRight size={15}/></Link></div>
      <div className="tiles mt-4">
        {totals.map(g=><Link key={g.id} className="inset" href={'/dashboard/groups/'+g.id}>
          <p className="flex items-center gap-2"><Users size={16}/>{g.title}</p>
          <strong>{money(Math.round(g.total*100))}</strong><small>Your contribution · {money(Math.round(g.mine*100))}</small>
        </Link>)}
        {!totals.length && <Link href="/dashboard/groups" className="muted text-sm">Create or join a group</Link>}
      </div>
    </section>
    <GroupGlobe groups={totals}/>
    </div>
    <section id="budgets" className="box"><h2>My budgets ({budgets.length})</h2>
      <p className="muted my-2">Total spend · {money(budgets.reduce((n,b)=>n+Math.round(b.totalSpend*100),0))}</p>
      {budgets.length>0 && <details><summary className="cursor-pointer text-sm">Compare budgets and spending</summary><Comparison budgetList={budgets}/></details>}
      <div className="tiles mt-4">
        {budgets.map((b,index)=><BudgetItem index={index} key={b.id} budget={b} refreshData={refresh}/>)}
        <CreateBudget refreshData={refresh}/>
      </div>
    </section>
    <div id="wrapped"><MoneyWrapped rows={data}/></div>
  </main>
}

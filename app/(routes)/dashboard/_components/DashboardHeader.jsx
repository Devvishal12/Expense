'use client'

import {useEffect,useState} from 'react'
import {usePathname} from 'next/navigation'
import {usePaisa} from './Paisa'
import {useAppearance} from '@/components/ui/fusion'
import LayoutPill from '@/components/ui/LayoutPill'
import {Search} from 'lucide-react'
import Notifications from './Notifications'
import { Navigation } from './SideNav'
import { UserButton } from '@clerk/nextjs'
import Link from 'next/link'
import {Dialog,DialogContent,DialogTitle,DialogTrigger} from '@/components/ui/dialog'
import * as api from '@/app/actions'

function Lookup(){
  const [open,toggle]=useState(false)
  const [term,type]=useState('')
  const [results,set]=useState(null)
  useEffect(()=>{
    if(!open)return
    let current=true
    set(null)
    Promise.all([api.budgets(),api.expenses(),api.destinations()]).then(([budgets,expenses,groups])=>{
      if(current)set([
        ...groups.map(g=>[g.title,'Group','/dashboard/groups/'+g.id]),
        ...budgets.map(b=>[b.name,'Budget','/dashboard/expenses/'+b.id]),
        ...expenses.map(e=>[e.name,e.category+' · ₹'+e.amount,'/dashboard/expenses/'+e.budgetId])
      ])
    }).catch(()=>{if(current)set(false)})
    return ()=>{current=false}
  },[open])
  const matches=results && results.filter(([name,label])=>(name+' '+label).toLowerCase().includes(term.trim().toLowerCase()))
  return <Dialog open={open} onOpenChange={toggle}>
    <DialogTrigger className="tool ml-auto gap-2 md:w-52 md:justify-start md:px-4" aria-label="Search"><Search size={17}/><span className="hidden md:inline">Search</span></DialogTrigger>
    <DialogContent aria-describedby={undefined}>
      <DialogTitle>Search your dashboard</DialogTitle>
      <input type="search" className="w-full rounded-xl border p-3" value={term} onChange={e=>type(e.target.value)} placeholder="Expenses, budgets or groups"/>
      <div className="max-h-[50vh] overflow-auto">
        {matches===false?'Search unavailable':!matches?'Loading…':!matches.length?'No matches':matches.map(([name,label,url],i)=>
          <Link key={i} href={url} onClick={()=>toggle(false)} className="flex flex-wrap justify-between gap-2 border-b py-3 text-sm break-all">{name}<small>{label}</small></Link>)}
      </div>
    </DialogContent>
  </Dialog>
}

export default function DashboardHeader() {

  const path=usePathname()
  const {hi}=usePaisa()
  const theme=useAppearance()?.mode??'light'
  const grouped=path.startsWith('/dashboard/groups')
 const titles={'/dashboard/recycle-bin':['Recycle bin','रीसायकल बिन'],'/ask':['Paisa AI','पैसा से पूछें'],'/notes':['Money notes','नोट्स'],'/settings':['Settings','सेटिंग्स'],'/insights':['Insights','इनसाइट्स'],'/dashboard/groups':['Your groups','आपके समूह']}
 const title=titles[path]?.[hi?1:0]||path.split('/').pop().replace(/^./,letter=>letter.toUpperCase())
 return <header className="dashHeader">
  <div className="row py-6">
  <div className="mr-auto"><small>{path==='/ask'?'Expense assistant':path==='/settings'?'Account and preferences':path==='/insights'?new Date().toLocaleDateString('en-GB',{month:'long',year:'numeric'}):new Date().toLocaleDateString('en-GB',{day:'numeric',month:'short',weekday:'long'})}</small>
  <h1 className="headline">{path.match(/groups\/\d+/)?'Group':path==='/dashboard'?'Overview':/^\d+$/.test(title)?'Expenses':title}</h1></div>
  <div className="scopeSwitch" aria-label="Workspace">
    {['Personal','Group'].map((label,i)=><Link key={label} href={i?'/dashboard/groups':'/dashboard'} aria-current={Boolean(i)===grouped?'page':undefined}>
      {Boolean(i)===grouped&&<LayoutPill layoutId="workspace-scope" className="activeScope"/>}
      {label}
    </Link>)}
  </div>
  <Lookup/>
  <select className="tag" aria-label="Appearance" value={theme} onChange={e=>window.expenseAppearance.set({mode:e.target.value})}>{['light','dark','system'].map(t=><option key={t} value={t}>{t[0].toUpperCase()+t.slice(1)}</option>)}</select>
  <Link className="tag" href="/settings">{hi?'हि':'EN'}</Link>
  <Notifications/><UserButton appearance={{elements:{avatarBox:'size-10'}}}/>
  </div><Navigation mobile/>
 </header>
}

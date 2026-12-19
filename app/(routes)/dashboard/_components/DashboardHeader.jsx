'use client'

import {useEffect,useState} from 'react'
import {usePathname} from 'next/navigation'
import {Moon, Sun, Search} from 'lucide-react'
import Notifications from './Notifications'
import { Navigation } from './SideNav'
import { UserButton, useUser } from '@clerk/nextjs'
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
        ...groups.map(g=>[g.title,'Group','/dashboard/groups?g='+g.id]),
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
  const {user}=useUser()
  const path=usePathname()
  const [light,setLight]=useState(false)
  useEffect(()=>{setLight(localStorage.getItem('expense-mode')==='light')},[])
  function change(){
    localStorage.setItem('expense-mode',light?'dark':'light')
    setLight(!light)
  }
  return <header className="dashHeader">
    <div className="flex min-h-20 items-center gap-1 sm:gap-2">
      <span className="text-sm font-medium tracking-tight min-[380px]:text-lg sm:text-2xl">{path.endsWith('/analytics')?'Analytics':path.endsWith('/transactions')?'Transactions':path.endsWith('/groups')?'Groups':path.endsWith('/budgets')?'Budgets':path.includes('/expenses/')?'Expenses':'Overview'}</span>
      <Lookup/>
      <div className="tool gap-2 lg:pr-4">
        <UserButton appearance={{elements:{avatarBox:'size-9'}}}/>
        <div className="hidden max-w-40 text-xs lg:block">
          <p className="truncate font-medium">{user?.fullName || user?.username}</p>
          <small className="block truncate">{user?.primaryEmailAddress?.emailAddress}</small>
        </div>
      </div>
      <button className="tool raisedAction" onClick={change} title={light?'Dark mode':'Light mode'}>{light?<Moon size={18}/>:<Sun size={18}/>}</button>
      <Notifications/>
      <span data-mode={light?'light':'dark'} hidden/>
    </div>
    <Navigation mobile/>
  </header>
}

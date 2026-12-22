'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { SignOutButton } from '@clerk/nextjs'
import Link from 'next/link'
import {usePaisa} from "./Paisa"
import { Trash2, Settings,Notebook,Sparkles,ChartColumn,House, PanelLeft, Wallet, Users, LogOut, ChartNoAxesCombined, ReceiptText } from 'lucide-react'

const links = [

  ['Groups','/dashboard/groups',Users],
  ['Personal','/dashboard',House],
  ['Notes','/notes',Notebook],
  ['Analytics','/dashboard/analytics',ChartNoAxesCombined],
  ['Ask Paisa','/ask',Sparkles],
  ['Insights','/insights',ChartColumn],
  ['Transactions','/dashboard/transactions',ReceiptText],
  ['Recycle Bin','/dashboard/recycle-bin',Trash2],
  ['Budgets','/dashboard/budgets',Wallet],
  ['Settings','/settings',Settings],

]

export function Navigation({compact=false,mobile=false}) {
  const {hi}=usePaisa()
  const path = usePathname()
  return <nav aria-label="Dashboard" className={mobile?'flex gap-2 overflow-auto md:hidden':'space-y-1'}>
    {links.map(([label,href,Icon],index)=>{
      const active=path===href || (label==='Groups'&&path.startsWith('/dashboard/groups/')) || (label==='Budgets' && path.startsWith('/dashboard/expenses/'))
      return <Link key={href} href={href} aria-current={active?'page':undefined} title={label}
        className={'navLink '+(mobile?'justify-center text-xs '+(index<3?'col-span-2':'col-span-3'):compact?'justify-center':'px-4 text-sm')}>
        {label==='Ask Paisa'?<img className="navCoin" width="24" src="/paisa.svg" alt=""/>:<Icon size={mobile?16:19} strokeWidth={1.8} aria-hidden/>}
        <span className={compact?'sr-only':''}>{hi?['समूह','निजी','नोट्स','विश्लेषण','पैसा से पूछें','इनसाइट्स','लेनदेन','रीसायकल बिन','बजट','सेटिंग्स'][index]:label}</span>
      </Link>
    })}
  </nav>
}

export default function SideNav(){
  const [compact,setCompact]=useState(false)
  return <aside className={'rail sticky top-0 hidden shrink-0 flex-col overflow-y-auto p-2 md:flex '+(compact?'w-[68px]':'w-[240px]')}>
    <Link href="/" className="navLink justify-center" title="Expense home">
      <img src="/paisa.svg" width="40" alt=""/>
      <span className={compact?'sr-only':''}>Expense</span>
    </Link>
    <Navigation compact={compact}/>
    {!compact&&<Link href="/ask" className="coinTip"><img width="45" src="/paisa.svg" alt=""/><span><strong>Paisa tip</strong><br/>Set a Friday to Sunday limit to save more.</span></Link>}
    <div className="railActions">
    <button className="navLink justify-center" title={compact?'Expand sidebar':'Collapse sidebar'} aria-expanded={!compact} onClick={()=>setCompact(!compact)}>
      <PanelLeft size={18}/>{!compact && 'Collapse'}
    </button>
    <SignOutButton redirectUrl="/"><button className="navLink justify-center" title="Sign out"><LogOut size={18}/>{!compact && 'Sign out'}</button></SignOutButton>
    </div>
  </aside>
}

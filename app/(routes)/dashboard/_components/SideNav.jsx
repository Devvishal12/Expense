'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import { SignOutButton } from '@clerk/nextjs'
import Link from 'next/link'
import { House, PanelLeft, Wallet, Users, LogOut, ChartNoAxesCombined, ReceiptText } from 'lucide-react'

const links = [
  ['Personal','/dashboard',House],
  ['Groups','/dashboard/groups',Users],
  ['Budgets','/dashboard/budgets',Wallet],
  ['Analytics','/dashboard/analytics',ChartNoAxesCombined],
  ['Transactions','/dashboard/transactions',ReceiptText],
]

export function Navigation({compact=false,mobile=false}) {
  const path = usePathname()
  return <nav aria-label="Dashboard" className={mobile?'grid grid-cols-6 gap-1 md:hidden':'my-auto space-y-2'}>
    {links.map(([label,href,Icon],index)=>{
      const active=path===href || (label==='Budgets' && path.startsWith('/dashboard/expenses/'))
      return <Link key={href} href={href} aria-current={active?'page':undefined} title={label}
        className={'navLink '+(mobile?'justify-center text-xs '+(index<3?'col-span-2':'col-span-3'):compact?'justify-center':'px-4 text-sm')}>
        <Icon size={mobile?16:19} strokeWidth={1.6} aria-hidden/>
        <span className={compact?'sr-only':''}>{label}</span>
      </Link>
    })}
  </nav>
}

export default function SideNav(){
  const [compact,setCompact]=useState(true)
  return <aside className={'rail sticky top-4 hidden shrink-0 flex-col overflow-y-auto p-2 md:flex '+(compact?'w-[68px]':'w-52')}>
    <Link href="/" className="navLink justify-center" title="Expense home">
      <svg width="30" height="32" viewBox="0 0 30 32" fill="currentColor" aria-hidden>
        <path d="M1 8 15 16 1 24ZM29 8 15 16 29 24Z"/>
        <path opacity=".38" d="M1 8 15 0 29 8 15 16ZM1 24 15 16 29 24 15 32Z"/>
        <path opacity=".55" d="M15 0 29 8 15 16ZM15 16 1 24 15 32Z"/>
      </svg>
      <span className={compact?'sr-only':''}>Expense</span>
    </Link>
    <Navigation compact={compact}/>
    <button className="navLink justify-center" title={compact?'Expand sidebar':'Collapse sidebar'} aria-expanded={!compact} onClick={()=>setCompact(!compact)}>
      <PanelLeft size={18}/>{!compact && 'Collapse'}
    </button>
    <SignOutButton redirectUrl="/"><button className="navLink justify-center" title="Sign out"><LogOut size={18}/>{!compact && 'Sign out'}</button></SignOutButton>
  </aside>
}

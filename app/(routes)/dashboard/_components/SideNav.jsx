'use client'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import Image from 'next/image'
import Link from 'next/link'
import { LayoutGrid, PanelLeft, PiggyBank, Users } from 'lucide-react'

const links = [
  ['Groups','/dashboard/groups',Users],
  ['Personal','/dashboard',LayoutGrid],
  ['Budgets','/dashboard/budgets',PiggyBank],
]

export function Navigation({compact=false,mobile=false}) {
  const path = usePathname()
  return <nav aria-label="Dashboard" className={mobile?'grid w-full grid-cols-3 md:hidden':'space-y-1'}>
    {links.map(([label,href,Icon])=>{
      const active=path===href || (label==='Budgets' && path.startsWith('/dashboard/expenses/'))
      return <Link key={href} href={href} aria-current={active?'page':undefined} title={label}
        className={'flex min-h-11 items-center rounded-lg font-medium transition-colors hover:bg-stone-100 aria-[current=page]:bg-zinc-900 aria-[current=page]:text-white '+
          (mobile?'justify-center gap-1 text-xs':compact?'justify-center text-sm':'gap-3 px-4 text-sm text-zinc-600')}>
        <Icon size={mobile?16:18} aria-hidden/>
        <span className={compact?'sr-only':''}>{label}</span>
      </Link>
    })}
  </nav>
}

export default function SideNav(){
  const [compact,setCompact]=useState(false)
  return <aside className={'sticky top-0 hidden h-dvh shrink-0 flex-col overflow-y-auto border-r border-stone-200 bg-white px-3 md:flex '+(compact?'w-20':'w-56 lg:w-60')}>
    <div className={'mb-5 flex items-center '+(compact?'flex-col py-3':'h-[72px] justify-between pl-3')}>
      <Link href="/" className="flex min-h-11 items-center gap-2 text-lg font-semibold tracking-tight">
        <Image src="/logo.svg" alt="" width={24} height={28} className="brightness-0"/>
        <span className={compact?'sr-only':''}>Expense</span>
      </Link>
      <button type="button" aria-label={compact?'Expand sidebar':'Collapse sidebar'} aria-expanded={!compact}
        onClick={()=>setCompact(!compact)} className="grid size-11 cursor-pointer place-items-center rounded-lg text-zinc-500 hover:bg-stone-100">
        <PanelLeft size={18}/>
      </button>
    </div>
    <Navigation compact={compact}/>
  </aside>
}

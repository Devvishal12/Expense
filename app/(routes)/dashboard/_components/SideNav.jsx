'use client'
import ConfirmExit from '@/components/ConfirmExit'

import { useState } from 'react'
import { usePathname } from 'next/navigation'
import LayoutPill from '@/components/ui/LayoutPill'
import Link from 'next/link'
import {usePaisa} from "./Paisa"
import {Dialog,Drawer,DialogTrigger,DialogTitle,DialogClose} from '@/components/ui/dialog'
import {Menu,Plus, Trash2, Settings,Notebook,Sparkles,ChartColumn,House, PanelLeft, Wallet, Users, LogOut, ChartNoAxesCombined, ReceiptText } from 'lucide-react'

const links = [

  ['Groups','/dashboard/groups',Users],
  ['Overview','/dashboard',House],
  ['Notes','/notes',Notebook],
  ['Analytics','/dashboard/analytics',ChartNoAxesCombined],
  ['Paisa AI','/ask',Sparkles],
  ['Insights','/insights',ChartColumn],
  ['Transactions','/dashboard/transactions',ReceiptText],
  ['Recycle bin','/dashboard/recycle-bin',Trash2],
  ['Budgets','/dashboard/budgets',Wallet],
  ['Settings','/settings',Settings],

]

export function Navigation({compact=false,mobile=false}) {
  const {hi}=usePaisa()
  const path = usePathname()
  if(mobile)return <MobileNav path={path} hi={hi}/>
  return <nav aria-label="Dashboard" className="space-y-1">
    {links.map(([label,href,Icon],index)=>{
      const active=path===href || (label==='Groups'&&path.startsWith('/dashboard/groups/')) || (label==='Budgets' && path.startsWith('/dashboard/expenses/'))
      return <Link key={href} href={href} aria-current={active?'page':undefined} title={label}
        className={'navLink '+(compact?'justify-center':'px-4 text-sm')}>
        {active&&<LayoutPill className="navMarker" layoutId="rail-marker"/>}
        {label==='Paisa AI'?<img className="navCoin" width="24" src="/paisa.svg" alt=""/>:<Icon size={19} strokeWidth={1.8} aria-hidden/>}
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
      <PanelLeft size={18}/><span className={compact?"sr-only":""}>{compact?"Expand sidebar":"Collapse"}</span>
    </button>
    <ConfirmExit><button className="navLink justify-center" title="Sign out"><LogOut size={18}/><span className={compact?"sr-only":""}>Sign out</span></button></ConfirmExit>
    </div>
  </aside>
}

function MobileNav({path,hi}){
  return <nav className="mobileDock" aria-label="Dashboard">
    {[1,0,-1,6,9].map((index,i)=>{
      if(index===-1)return <Link key="add" className="fusionCTA" href="/dashboard/budgets" aria-label="Choose a budget to add an expense"><Plus/></Link>
      if(index===9)return <Dialog key="more"><DialogTrigger><Menu/>{hi?'और':'More'}</DialogTrigger>
        <Drawer aria-describedby={undefined}><DialogTitle>Menu</DialogTitle>
          <div className="drawerLinks">{links.map(([name,url,Icon])=>
            <DialogClose key={url} asChild><Link href={url} aria-current={path===url?'page':undefined}><Icon size={18}/>{name}</Link></DialogClose>)}</div>
          <ConfirmExit><button className="press">Sign out</button></ConfirmExit>
        </Drawer></Dialog>
      const [name,url,Icon]=links[index]
      const active=path===url||(index===0&&path.startsWith(url+'/'))
      return <Link key={url} href={url} aria-current={active?'page':undefined}>
        {active&&<LayoutPill className="dockMarker" layoutId="dock-marker"/>}<Icon/>{hi?['निजी','समूह','','लेनदेन'][i]:i===3?'History':name}</Link>
    })}
  </nav>
}

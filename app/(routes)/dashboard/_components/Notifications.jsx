'use client'

import { useEffect, useState } from 'react'
import { useAuth } from '@clerk/nextjs'
import { usePathname, useRouter } from 'next/navigation'
import Link from 'next/link'
import { Bell } from 'lucide-react'
import { toast } from 'sonner'
import { Dialog, DialogContent, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog'

const link = id => '/dashboard/groups?g='+id
const signature = groups => JSON.stringify(groups.map(g=>[g.id,g.members,g.total,g.latest,g.revision]))
const key = user => 'expense-alerts:'+user

export default function Notifications() {
  const {userId} = useAuth()
  return userId ? <Inbox key={userId} user={userId}/> : null
}

function Inbox({user}) {
  const router = useRouter()
  const path = usePathname()
  const [personal,setPersonal]=useState([])
  const [items,setItems] = useState([])
  const [read,setRead] = useState(0)
  const [open,setOpen] = useState(false)
  const [enabled,setEnabled] = useState(false)
  const [offline,setOffline] = useState(false)

  useEffect(()=>{
    let stopped=false, timer, busy=false, previous
    const controller=new AbortController()
    const pref=key(user)
    setEnabled(window.Notification?.permission==='granted' && localStorage.getItem(pref)==='on')
    async function sync(){
      if (stopped || busy) return
      busy=true
      clearTimeout(timer)
      try {
        const res=await fetch('/api/activity',{cache:'no-store',signal:controller.signal})
        if(!res.ok) throw new Error('Unavailable')
        const data=await res.json()
        if(stopped || data.userId!==user) return
        const groups=data.activity
        const next=groups.flatMap(g=>g.events.map(e=>({...e,group:g.id,title:g.title})))
          .sort((a,b)=>b.id-a.id).slice(0,20)
        const last=next[0]?.id ?? 0
        const seen=Number(localStorage.getItem(pref+':seen') ?? last)
        const notified=Number(localStorage.getItem(pref+':notified') ?? last)
        localStorage.setItem(pref+':seen',String(seen))
        localStorage.setItem(pref+':notified',String(Math.max(last,notified)))
        setRead(seen)
        setItems(next)
        const alerts=[...(data.alerts?.limits??[]).map(item=>({...item,
          title:'Budget alert',text:item.percent+'% used',href:'/dashboard/budgets'})),
          ...(data.alerts?.reminders??[]).map(item=>({...item,
          title:'Monthly reminder',text:'Due '+item.due,href:'/settings#reminder-'+item.reminderId}))]
        setPersonal(alerts)
        const alertKey=pref+':automation'
        const seenAlerts=new Set(JSON.parse(localStorage.getItem(alertKey)||'[]'))
        const freshAlert=alerts.find(item=>!seenAlerts.has(item.id))
        localStorage.setItem(alertKey,JSON.stringify(alerts.map(item=>item.id)))
        if(freshAlert)toast(freshAlert.title,{description:freshAlert.label+' · '+freshAlert.text,
          action:{label:'View',onClick:()=>router.push(freshAlert.href)}})
        setOffline(false)
        if(path.startsWith('/dashboard/groups')){
          const current=document.querySelector('[data-group]')?.dataset
          const active=groups.find(g=>g.id===Number(current?.group))
          const stale=current && (!active || active.total!==Number(current.count) ||
            (active.latest ?? 0)!==Number(current.latest))
          if(stale || (previous!==undefined && previous!==signature(groups))) router.refresh()
        }
        previous=signature(groups)
        const fresh=next.filter(e=>e.id>notified)
        if(fresh.length){
          const e=fresh[0]
          const title=fresh.length===1 ? e.nickname+' shared an expense in '+e.title : fresh.length+' new group expenses'
          toast(title,{description:e.purpose+' · ₹'+e.amount,duration:8000,
            action:{label:'View',onClick:()=>router.push(link(e.group))}})
          if(localStorage.getItem(pref)==='on' && window.Notification?.permission==='granted'){
            try {
              const alert=new Notification('New group expense',{body:'Open Expense to see the update.',tag:'expense-'+e.id})
              alert.onclick=()=>{window.focus();router.push(link(e.group));alert.close()}
            } catch { setEnabled(false) }
          }
        }
      } catch {
        if(!stopped) setOffline(true)
      } finally {
        busy=false
        if(!stopped) timer=setTimeout(sync,document.hidden?15000:5000)
      }
    }
    sync()
    window.addEventListener('online',sync)
    document.addEventListener('visibilitychange',sync)
    return ()=>{
      stopped=true
      controller.abort()
      clearTimeout(timer)
      window.removeEventListener('online',sync)
      document.removeEventListener('visibilitychange',sync)
    }
  },[user,router,path])

  useEffect(()=>{
    if(open && items.length){
      const latest=Math.max(read,items[0].id)
      localStorage.setItem(key(user)+':seen',String(latest))
      setRead(latest)
    }
  },[open,items,user,read])

  async function toggle(){
    if(!enabled && (!window.Notification || await Notification.requestPermission()!=='granted')){
      toast.error('Browser alerts unavailable. In-app alerts are still on.')
      return
    }
    localStorage.setItem(key(user),enabled?'off':'on')
    setEnabled(!enabled)
  }
  const count=items.filter(e=>e.id>read).length+personal.length
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger aria-label="Notifications" className="relative tool">
      <Bell size={20}/>
      {count>0 && <span className="absolute -right-1 -top-1 mono text-xs rounded-full px-1.5 bg-[var(--overspent)] text-[#09090b]">{count}</span>}
      {offline && <span className="sr-only">Reconnecting…</span>}
    </DialogTrigger>
    <DialogContent className="max-h-[85vh] overflow-y-auto">
      <DialogTitle>Notifications</DialogTitle>
      <DialogDescription>Budget alerts, due reminders and group activity. Browser alerts work while the dashboard is open.</DialogDescription>
      <button onClick={toggle} className="pill">{enabled?'Turn off':'Enable'} browser alerts</button>
      {personal.map(item=><Link key={item.id} href={item.href} onClick={()=>setOpen(false)} className="border-t border-dotted pt-3 break-words">
        <p className="text-sm text-[var(--faint)]">{item.title} · {item.text}</p>
        <p className="font-semibold">{item.label}</p>
      </Link>)}
      {!items.length && <p className="text-sm">No shared expenses from others yet.</p>}
      {items.map(e=><Link key={e.id} href={link(e.group)} onClick={()=>setOpen(false)} className="border-t border-dotted pt-3 break-words">
        <p className="text-sm text-slate-600">{e.nickname} · {e.title}</p>
        <p className="font-semibold">{e.purpose} · <span className="mono">₹{e.amount}</span></p>
      </Link>)}
    </DialogContent>
  </Dialog>
}

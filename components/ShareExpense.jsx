'use client'
import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { destinations, shareExpense } from '@/app/actions'
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'

export function useGroups(userId) {
  const [groups,setGroups] = useState(null)
  useEffect(()=>{
    let active=true
    setGroups(null)
    if(userId) destinations().then(items=>{if(active) setGroups(items)})
      .catch(()=>{if(active) setGroups(false)})
    return ()=>{active=false}
  },[userId])
  return groups
}

export function GroupPicker({groups,value,onChange,privateOption=false}) {
  return <div className="space-y-1 text-sm">
    <label className="block font-medium">Share with
      <select className="mt-1 w-full rounded-lg border bg-white p-2 text-slate-900" value={value}
        onChange={e=>onChange(e.target.value)} disabled={!groups?.length}>
        <option value="">{privateOption?'Only me (private)':'Choose a group'}</option>
        {groups && groups.map(g=><option key={g.id} value={g.id}>{g.title} · #{g.id}</option>)}
      </select>
    </label>
    {groups===false && <p role="alert">Groups unavailable. Refresh to try again.</p>}
    {groups===null && <p>Loading groups…</p>}
    {groups?.length===0 && <Link className="text-teal-800 underline" href="/dashboard/groups">Create or join a group</Link>}
    {value && <p className="text-slate-600">Members will see your nickname, expense name and amount. Deleting the personal expense removes its shares.</p>}
  </div>
}

export default function ShareExpense({expense,groups,refresh}) {
  const [open,setOpen]=useState(false)
  const [target,setTarget]=useState('')
  const [busy,setBusy]=useState(false)
  const shared=expense.shared ?? []
  const available=groups && groups.filter(g=>!shared.includes(g.id))
  async function send(){
    if(!target || busy) return
    setBusy(true)
    try {
      await shareExpense(expense.id,target)
      setOpen(false)
      toast.success('Expense shared')
    } catch {
      toast.error('Could not share. Check membership or existing shares.')
    } finally {
      await refresh()
      setBusy(false)
    }
  }
  return <Dialog open={open} onOpenChange={next=>{setTarget('');setOpen(next)}}>
    <DialogTrigger className="flex items-center gap-1 text-sm font-medium text-teal-800 cursor-pointer">
      <Share2 size={15}/>{shared.length?'Shared ('+shared.length+')':'Share'}
    </DialogTrigger>
    <DialogContent>
      <DialogHeader>
        <DialogTitle>Share expense</DialogTitle>
        <DialogDescription>{expense.name} · ₹{expense.amount}</DialogDescription>
      </DialogHeader>
      {groups && groups.filter(g=>shared.includes(g.id)).map(g=>
        <Link key={g.id} className="text-sm text-teal-800 underline" href={'/dashboard/groups?g='+g.id}>Shared with {g.title} · #{g.id}</Link>)}
      {groups?.length && !available.length ? <p>Shared with all your current groups.</p> :
        <GroupPicker groups={available} value={target} onChange={setTarget}/>}
      <button disabled={!target || busy} onClick={send} className="rounded-lg p-3 bg-teal-800 text-white disabled:opacity-40">{busy?'Sharing…':'Share expense'}</button>
    </DialogContent>
  </Dialog>
}

'use client'
import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus } from 'lucide-react'
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from '@/components/ui/dialog'
import { useActionState, useState } from 'react'
import { updateGroup } from './actions'

export function Form({action,group,children,label,confirmText}) {
  const [error,submit,pending] = useActionState(updateGroup,'')
  return <form action={submit} onSubmit={e=>{
    if(confirmText && !window.confirm(confirmText)) e.preventDefault()
  }}>
    <input type="hidden" name="action" value={action}/>
    <input type="hidden" name="group" value={group ?? ''}/>
    <fieldset disabled={pending} className={(action==="share"?"grid gap-3 @lg:grid-cols-[minmax(0,1fr)_8rem_auto] ":action==="create"||action==="join"?"grid gap-2 ":"flex flex-wrap gap-2 ")+"items-center text-sm disabled:opacity-60 [&_input]:p-3 [&_input]:border [&_input]:rounded-lg [&_input]:min-w-0 [&_input]:w-full [&_input]:border-stone-300 [&_input]:bg-white"}>
      {children}
      <button className={confirmText ? 'text-rose-700 text-xs underline cursor-pointer' : 'rounded-lg px-4 py-3 font-semibold text-white bg-zinc-900 hover:bg-zinc-800 cursor-pointer'}>{pending?'Saving…':label}</button>
    </fieldset>
    {error && <p role="alert" className="text-rose-700 text-sm">{error}</p>}
  </form>
}

export function Invite({code}) {
  const [message,setMessage] = useState('Copy code')
  return <div className="mt-3 text-sm">
    <code className="break-all select-all">{code}</code>
    <button className="ml-2 underline cursor-pointer" onClick={async()=>{
      try { await navigator.clipboard.writeText(code); setMessage('Copied') }
      catch { setMessage('Select the code to copy it') }
    }}>{message}</button>
  </div>
}

export function SetupDialog({children,activeId}) {
  const [open,setOpen]=useState(false)
  const path=useSearchParams().toString()
  useEffect(()=>setOpen(false),[path,activeId])
  return <Dialog open={open} onOpenChange={setOpen}>
    <DialogTrigger className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-stone-300 bg-white px-4 text-sm font-medium hover:bg-stone-100">
      <Plus size={16}/> Create or join
    </DialogTrigger>
    <DialogContent className="max-h-[90dvh] overflow-y-auto">
      <DialogTitle>Create or join a group</DialogTitle>
      <DialogDescription>Members can see the full group history. Personal budgets stay private.</DialogDescription>
      {children}
    </DialogContent>
  </Dialog>
}

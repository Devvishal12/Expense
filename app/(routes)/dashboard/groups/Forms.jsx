'use client'
import { useEffect } from 'react'
import { useSearchParams } from 'next/navigation'
import { Plus, Trash2 } from 'lucide-react'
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

export function DeleteGroup({group,title}) {
  const [open,setOpen] = useState(false)
  const [confirmation,setConfirmation] = useState('')
  const [error,submit,pending] = useActionState(updateGroup,'')
  function toggle(next) {
    if (pending) return
    setConfirmation('')
    setOpen(next)
  }

  return <Dialog open={open} onOpenChange={toggle}>
    <DialogTrigger className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg px-3 text-sm text-zinc-200 hover:bg-white/10 hover:text-rose-200">
      <Trash2 size={16}/> Delete group
    </DialogTrigger>
    <DialogContent>
      <DialogTitle className="break-all">Delete “{title}”?</DialogTitle>
      <DialogDescription>
        This permanently deletes the group, its shared expenses and invite code for everyone.
        Personal budgets and expenses stay private and intact. This cannot be undone.
      </DialogDescription>
      <form action={submit} className="space-y-4">
        <input type="hidden" name="action" value="deleteGroup"/>
        <input type="hidden" name="group" value={group}/>
        <label className="block text-sm">
          Type <strong className="break-all whitespace-pre-wrap">{title}</strong> to confirm
          <input required autoComplete="off" name="confirmation" maxLength={60}
            className="mt-2 w-full rounded-lg border border-stone-300 p-3"
            value={confirmation} onChange={e=>setConfirmation(e.target.value)}/>
        </label>
        {error && <p role="alert" className="text-sm text-rose-700">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2 text-sm font-medium">
          <button type="button" disabled={pending} onClick={()=>toggle(false)}
            className="min-h-11 cursor-pointer rounded-lg border px-4">Cancel</button>
          <button disabled={pending || confirmation.trim()!==title}
            className="min-h-11 cursor-pointer rounded-lg bg-rose-700 px-4 text-white disabled:cursor-not-allowed disabled:opacity-40">
            {pending?'Deleting…':'Delete permanently'}
          </button>
        </div>
      </form>
    </DialogContent>
  </Dialog>
}

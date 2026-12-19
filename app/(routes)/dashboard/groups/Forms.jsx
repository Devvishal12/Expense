'use client'
import { useActionState, useState } from 'react'
import { updateGroup } from './actions'

export function Form({action,group,children,label,confirmText}) {
  const [error,submit,pending] = useActionState(updateGroup,'')
  return <form action={submit} onSubmit={e=>{
    if(confirmText && !window.confirm(confirmText)) e.preventDefault()
  }}>
    <input type="hidden" name="action" value={action}/>
    <input type="hidden" name="group" value={group ?? ''}/>
    <fieldset disabled={pending} className="flex flex-wrap items-center gap-2 text-sm disabled:opacity-60 [&_input]:p-3 [&_input]:border [&_input]:rounded-xl [&_input]:min-w-0 [&_input]:grow [&_input]:bg-white">
      {children}
      <button className={confirmText ? 'text-rose-700 text-xs underline cursor-pointer' : 'rounded-xl px-4 py-3 font-semibold text-white bg-teal-800 hover:bg-teal-900 cursor-pointer'}>{pending?'Saving…':label}</button>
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

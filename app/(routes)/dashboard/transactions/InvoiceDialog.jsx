'use client'
import {useState} from 'react'
import {FileText,MessageCircle} from 'lucide-react'
import {toast} from 'sonner'
import {Dialog,DialogTrigger,DialogContent,DialogTitle,DialogDescription} from '@/components/ui/dialog'
import {createInvoice,listInvoices,revokeInvoice} from '@/app/invoice/actions'
import DownloadInvoice from '@/app/invoice/Download'
import {money,total} from '@/lib/spending.mjs'

export default function InvoiceDialog({rows}){
  const [draft,setDraft]=useState(null)
  const [links,setLinks]=useState([])
  const [busy,setBusy]=useState(false)
  const [active,setActive]=useState(null)
  async function show(open){
    if(!open){setDraft(null);return}
    setActive(null)
    setDraft({token:crypto.randomUUID(),issued:new Date(),entries:rows})
    setBusy(true)
    try{setLinks(await listInvoices())}catch{toast.error('Could not load links')}
    finally{setBusy(false)}
  }
  async function generate(){
    setBusy(true)
    try{
      const result=await createInvoice(draft.entries.map(e=>e.id))
      setActive(result.token)
      setDraft({...draft,...result})
      setLinks([result,...links])
    }catch{toast.error('Unable to share. Refresh your transactions and retry.')}
    finally{setBusy(false)}
  }
  async function revoke(token){
    if(!confirm('Disable this link for everyone? Downloaded PDFs will still work.'))return
    setBusy(true)
    try{
      await revokeInvoice(token)
      setLinks(links.filter(l=>l.token!==token))
      if(active===token)setActive(null)
    }catch{toast.error('Could not revoke link')}
    finally{setBusy(false)}
  }
  return <Dialog open={!!draft} onOpenChange={show}>
    <DialogTrigger className="pill"><FileText size={16}/>Invoice &amp; share</DialogTrigger>
    {draft && <DialogContent>
      <DialogTitle>Expense invoice</DialogTitle>
      <DialogDescription>Only the checked expenses are included. Anyone with the link can view and download a copy for 7 days, even if you later delete the original expense.</DialogDescription>
      {draft.entries.length>0 ? <>
        <strong>{draft.entries.length} selected · {money(total(draft.entries))}</strong>
        <ul className="max-h-36 overflow-auto text-sm">{draft.entries.map(e=>
          <li key={e.id} className="mono flex flex-wrap justify-between gap-2 border-t border-dotted py-2"><span className="break-all">{e.name} · {e.category} · {e.day}</span>{money(e.paise)}</li>)}</ul>
        <div className="flex flex-wrap gap-3">
          <DownloadInvoice invoice={draft}/>
          {!active && <button disabled={busy} onClick={generate} className="pill raisedAction">Create share link</button>}
        </div>
      </>:<p>Check one or more transactions first to create an invoice.</p>}
      {links.length>0 && <h3 className="font-semibold">Active links</h3>}
      {links.map(link=>{
        const url=location.origin+'/invoice#'+link.token
        return <div key={link.token} className="space-y-2 border-t pt-3 text-sm">
          <p>INV-{link.token.slice(0,8).toUpperCase()} · {link.count} expenses · Expires {new Date(link.expires).toLocaleString('en-IN')}</p>
          <input readOnly aria-label="Invoice link" onFocus={e=>e.target.select()} className="w-full rounded-lg border p-2" value={url}/>
          <div className="flex flex-wrap gap-2">
            <a className="pill" target="_blank" rel="noopener noreferrer" href={'https://wa.me/?text='+encodeURIComponent('Expense invoice · available for 7 days from creation\n'+url)}><MessageCircle size={15}/> WhatsApp</a>
            <button className="pill" onClick={async()=>{try{await navigator.clipboard.writeText(url);toast.success('Link copied')}catch{toast.error('Select the link to copy manually')}}}>Copy link</button>
            <button disabled={busy} className="pill danger" onClick={()=>revoke(link.token)}>Revoke</button>
          </div>
        </div>
      })}
    </DialogContent>}
  </Dialog>
}

'use client'
import {useState} from 'react'
import {Download} from 'lucide-react'
import {toast} from 'sonner'

export default function DownloadInvoice({invoice}){
  const [busy,setBusy]=useState(false)
  async function download(){
    setBusy(true)
    try{
      const {saveInvoice}=await import('./pdf')
      saveInvoice(invoice)
    }catch{toast.error('PDF failed. Please retry.')}
    finally{setBusy(false)}
  }
  return <button disabled={busy} onClick={download} className="pill primaryPill flex min-h-11 items-center justify-center gap-2 rounded-full bg-zinc-900 px-5 text-sm text-white">
    <Download size={16}/>{busy?'Preparing…':'Download PDF'}
  </button>
}

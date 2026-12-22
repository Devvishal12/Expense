'use client'

import {useState} from 'react'

export function copyGroupInvite(code,format='link'){
 const link=location.origin+'/dashboard/groups#join='+code
 return navigator.clipboard.writeText(format==='text'?'Join my Expense group: '+link:link)
}

export function downloadGroupLedger(rows,format='csv'){
 const csv=()=>[['Expense','Payer','Date','INR'],...rows.map(r=>[r.name,r.payer,r.date,r.amount])]
  .map(line=>line.map(value=>'"'+String(value).replace(/^[=+@\s-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')
 const json=format==='json'
 const url=URL.createObjectURL(new Blob([json?JSON.stringify(rows,null,2):'\ufeff'+csv()],
  {type:json?'application/json':'text/csv'}))
 const link=document.createElement('a')
 link.href=url
 link.download='group.'+(json?'json':'csv')
 link.click()
 setTimeout(()=>URL.revokeObjectURL(url),1000)
}

export default function PaisaBrowserAction({action}){
 const [status,setStatus]=useState('')
 const [busy,setBusy]=useState(false)
 const label=action.kind==='copy_invite'?(action.format==='text'?'Copy invite text':'Copy invite link'):
  action.kind==='export_group'?'Download group '+action.format.toUpperCase():'Download invoice PDF'
 async function execute(){
  if(busy)return
  setBusy(true)
  setStatus('')
  try{
   if(action.kind==='copy_invite')await copyGroupInvite(action.code,action.format)
   else if(action.kind==='export_group')downloadGroupLedger(action.rows,action.format)
   else if(action.kind==='download_invoice'){
    const {saveInvoice}=await import('../invoice/pdf')
    saveInvoice(action.invoice)
   }
   setStatus(action.kind==='copy_invite'?'Copied.':'Download started.')
  }catch{setStatus('Could not complete the browser action. Try again.')}
  finally{setBusy(false)}
 }
 return <div className="row">
  <button type="button" className="press" disabled={busy} onClick={execute}>{label}</button>
  {status&&<small role="status">{status}</small>}
 </div>
}

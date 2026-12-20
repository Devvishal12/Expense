'use client'

import {useRef, useState} from 'react'
import {useRouter} from 'next/navigation'
import {ArchiveRestore, Trash2} from 'lucide-react'
import {permanentlyDeleteGroupEntry, restoreGroupEntry} from '@/app/actions'
import {usePaisa} from '../_components/Paisa'

const money = new Intl.NumberFormat('en-IN',{style:'currency', currency:'INR',minimumFractionDigits:0})

export default function RecycleBin({items}){
  const {hi}=usePaisa()
  const t=(en,hindi)=>hi?hindi:en
  const router=useRouter()
  const dialog=useRef(null)
  const [query,setQuery]=useState('')
  const [choice,setChoice]=useState(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const visible=items.filter(row=>[row.title,row.purpose,row.amount].some(value=>
    String(value).toLowerCase().includes(query.trim().toLowerCase())))
  const restore=t('Restore','वापस लाएँ')
  const purge=t('Delete permanently','हमेशा के लिए हटाएँ')

  function review(row,remove){
    setChoice({row,remove})
    setMessage('')
    dialog.current.showModal()
  }

  async function confirm(){
    if(busy || !choice) return
    const {row,remove}=choice
    setBusy(true)
    try{
      const action=remove?permanentlyDeleteGroupEntry:restoreGroupEntry
      await action(row.id,row.token)
      setMessage(row.purpose+' · '+(remove?t('Permanently deleted','हमेशा के लिए हटा दिया'):t('Restored to ','वापस जोड़ा गया · ')+row.title))
      window.dispatchEvent(new Event('ledger-refresh'))
    }catch{
      setMessage(t('Could not complete this action. Check your connection, group membership and whether the expense is still available.','कार्रवाई पूरी नहीं हुई। कनेक्शन, समूह की सदस्यता और खर्च की उपलब्धता जाँचें।'))
    }finally{
      dialog.current.close()
      setBusy(false)
      router.refresh()
    }
  }

  return <div className="mx-auto max-w-4xl space-y-4 [overflow-wrap:anywhere]">
    <section className="tile space-y-4 p-5">
      <div className="flex items-center gap-3">
        <span className="rounded-2xl bg-[var(--butter)] p-3 text-zinc-900"><Trash2 size={25}/></span>
        <div>
          <h2 className="text-xl font-bold">{t('Deleted group expenses','हटाए गए समूह खर्च')}</h2>
          <p className="text-sm opacity-75">{t('Only your entries appear here. You can restore them for 30 days after deletion.','सिर्फ़ आपकी एंट्री यहाँ दिखती हैं। हटाने के बाद 30 दिन तक इन्हें वापस ला सकते हैं।')}</p>
        </div>
      </div>
      {items.length>0 && <input type="search" className="field" value={query} onChange={e=>setQuery(e.target.value)}
        placeholder={t('Search by expense, group or amount','खर्च, समूह या रकम खोजें')} aria-label={t('Search bin','खोजें')}/>}
    </section>
    <p role="status" className="text-sm font-medium empty:hidden">{message}</p>
    {!visible.length && <div className="tile p-8 text-center">
      {items.length?t('No matching expenses','कोई खर्च नहीं मिला'):t('Your recycle bin is empty','रीसायकल बिन खाली है')}
    </div>}
    {visible.map(row=><article className="tile space-y-3 p-5" key={row.token}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">{row.title}</p>
          <h3 className="text-lg font-bold">{row.purpose}</h3>
        </div>
        <strong className="text-xl tabular-nums">{money.format(row.amount)}</strong>
      </div>
      <p className="text-sm opacity-75">{t('Expense','खर्च')} · {row.day}<br/>{t('Deleted','हटाया गया')} · {row.deleted} IST</p>
      {!!row.splits?.length && <div className="flex flex-wrap gap-2">
        {row.splits.map((s,i)=><span className="rounded-xl bg-[var(--sand)] px-3 py-1 text-sm" key={i}>{s.member} · {money.format(s.owes)}</span>)}
      </div>}
      <div className="flex flex-wrap gap-3">
        <button className="press black" onClick={()=>review(row,false)}><ArchiveRestore size={17}/>{restore}</button>
        <button className="press" onClick={()=>review(row,true)}><Trash2 size={17}/>{purge}</button>
      </div>
    </article>)}
    <dialog ref={dialog} aria-labelledby="bin-title" onCancel={e=>{if(busy)e.preventDefault()}}
      className="fixed inset-0 m-auto w-[min(26rem,92vw)] rounded-3xl bg-[var(--card)] p-6 text-[var(--pen)] shadow-xl backdrop:bg-black/50">
      <h2 id="bin-title" className="text-xl font-bold">{choice?.remove?purge:restore}?</h2>
      {choice && <p className="my-4 font-medium">{choice.row.purpose} · {money.format(choice.row.amount)}<br/>{choice.row.title} · {choice.row.day}<br/>{t('Deleted','हटाया गया')} · {choice.row.deleted} IST</p>}
      <p className="mb-5 text-sm">{choice?.remove?
        t('This group entry cannot be recovered, even with Paisa. Your personal records stay unchanged.','यह समूह खर्च Paisa से भी वापस नहीं आएगा। आपके निजी रिकॉर्ड सुरक्षित रहेंगे।'):
        t('All members of this group will see this expense again.','समूह के सभी सदस्यों को यह खर्च फिर से दिखेगा।')}</p>
      <div className="flex flex-wrap gap-3">
        <button className="press" disabled={busy} onClick={()=>dialog.current.close()}>{t('Cancel','रद्द करें')}</button>
        <button className="rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-60" style={{background:choice?.remove?'#b42338':'#18181b'}}
          disabled={busy} onClick={confirm}>{busy?'…':choice?.remove?purge:restore}</button>
      </div>
    </dialog>
  </div>
}

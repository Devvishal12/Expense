'use client'

import {Receipt,Receipts} from '@/components/ui/fusion'
import {useRef, useState} from 'react'
import {useRouter} from 'next/navigation'
import {ArchiveRestore, Trash2} from 'lucide-react'
import {permanentlyDeletePersonalEntry, restorePersonalEntry, permanentlyDeleteGroupEntry, restoreGroupEntry} from '@/app/actions'
import {usePaisa} from '../_components/Paisa'

const money = new Intl.NumberFormat('en-IN',{style:'currency', currency:'INR',minimumFractionDigits:0})

export default function RecycleBin({items,budgets}){
  const {hi}=usePaisa()
  const t=(en,hindi)=>hi?hindi:en
  const router=useRouter()
  const dialog=useRef(null)
  const [query,setQuery]=useState('')
  const [choice,setChoice]=useState(null)
  const [busy,setBusy]=useState(false)
  const [message,setMessage]=useState('')
  const [scope,setScope]=useState('all')
  const [destination,setDestination]=useState('')
  const personal=t('Personal','निजी'), group=t('Group','समूह')
  const needsBudget=choice?.row.personal && !choice.remove && !choice.row.id
  const visible=items.filter(row=>scope==='all'||(row.personal?'personal':'group')===scope)
    .filter(row=>[row.title,row.purpose,row.amount].some(value=>
    String(value).toLowerCase().includes(query.trim().toLowerCase())))
  const restore=t('Restore','वापस लाएँ')
  const purge=t('Delete permanently','हमेशा के लिए हटाएँ')

  function review(row,remove){
    setDestination('')
    setChoice({row,remove})
    setMessage('')
    dialog.current.showModal()
  }

  async function confirm(){
    if(busy || !choice) return
    const {row,remove}=choice
    setBusy(true)
    try{
      if(row.personal){
        if(remove) await permanentlyDeletePersonalEntry(row.token)
        else await restorePersonalEntry(row.id||Number(destination),row.token)
      }else{
        const action=remove?permanentlyDeleteGroupEntry:restoreGroupEntry
        await action(row.id,row.token)
      }
      const target=needsBudget?budgets.find(b=>b.id===Number(destination))?.name:row.title
      setMessage(row.purpose+' · '+(remove?t('Permanently deleted','हमेशा के लिए हटा दिया'):t('Restored to ','वापस जोड़ा गया · ')+target))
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
          <h2 className="text-xl font-bold">{t('Deleted expenses','हटाए गए खर्च')}</h2>
          <p className="mono text-sm opacity-75">{t('Only your entries appear here. You can restore them for 30 days after deletion.','सिर्फ़ आपकी एंट्री यहाँ दिखती हैं। हटाने के बाद 30 दिन तक इन्हें वापस ला सकते हैं।')}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        {[['all',t('All','सभी')],['personal',personal],['group',group]].map(([key,label])=>
          <button key={key} className={'press '+(scope===key?'black':'')} aria-pressed={scope===key}
            onClick={()=>setScope(key)}>{label}</button>)}
      </div>
      {items.length>0 && <input type="search" className="field" value={query} onChange={e=>setQuery(e.target.value)}
        placeholder={t('Expense, budget, group or amount','खर्च, बजट, समूह या रकम खोजें')} aria-label={t('Search bin','खोजें')}/>}
    </section>
    <p role="status" className="text-sm font-medium empty:hidden">{message}</p>
    {!visible.length && <div className="tile p-8 text-center">
      {items.length?t('No matching expenses','कोई खर्च नहीं मिला'):t('Your recycle bin is empty','रीसायकल बिन खाली है')}
    </div>}
    {!!visible.length&&<section className="bento"><Receipts>{visible.map(row=><Receipt className="border-t border-dotted space-y-3 py-4" key={row.token}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-medium">{row.personal?personal:group} · {row.title}</p>
          <h3 className="text-lg font-bold">{row.purpose}</h3>
        </div>
        <strong className="mono text-xl">{money.format(row.amount)}</strong>
      </div>
      <p className="mono text-sm opacity-75">{t('Expense','खर्च')} · {row.day}<br/>{t('Deleted','हटाया गया')} · {row.deleted} IST</p>
      {!!row.splits?.length && <div className="flex flex-wrap gap-2">
        {row.splits.map((s,i)=><span className="rounded-xl bg-[var(--sand)] px-3 py-1 text-sm" key={i}>{s.member} · {money.format(s.owes)}</span>)}
      </div>}
      <div className="flex flex-wrap gap-3">
        <button className="press" onClick={()=>review(row,false)}><ArchiveRestore size={17}/>{restore}</button>
        <button className="press" onClick={()=>review(row,true)}><Trash2 size={17}/>{purge}</button>
      </div>
    </Receipt>)}</Receipts></section>}
    <dialog ref={dialog} aria-labelledby="bin-title" onCancel={e=>{if(busy)e.preventDefault()}}
      className="fixed inset-0 m-auto w-[min(26rem,92vw)] rounded-3xl bg-[var(--card)] p-6 text-[var(--pen)]  backdrop:bg-black/50">
      <h2 id="bin-title" className="text-xl font-bold">{choice?.remove?purge:restore}?</h2>
      {choice && <p className="my-4 font-medium">{choice.row.purpose} · {money.format(choice.row.amount)}<br/>{choice.row.personal?personal:group} · {choice.row.title} · {choice.row.day}<br/>{t('Deleted','हटाया गया')} · {choice.row.deleted} IST</p>}
      <p className="mb-5 text-sm">{choice?.row.personal?
        (choice.remove?t('This personal expense will be permanently deleted. This cannot be undone.','यह निजी खर्च हमेशा के लिए हट जाएगा। इसे वापस नहीं ला सकेंगे।'):
         t('This expense will return to your personal budget only. It won’t be shared with any group.','खर्च सिर्फ़ आपके निजी बजट में वापस आएगा। किसी समूह में शेयर नहीं होगा।')):
        choice?.remove?
        t('This group entry cannot be recovered, even with Paisa. Your personal records stay unchanged.','यह समूह खर्च Paisa से भी वापस नहीं आएगा। आपके निजी रिकॉर्ड सुरक्षित रहेंगे।'):
        t('All members of this group will see this expense again.','समूह के सभी सदस्यों को यह खर्च फिर से दिखेगा।')}</p>
      <div className="flex flex-wrap gap-3">
        {needsBudget && <label className="w-full text-sm">
          {budgets.length?t('Original budget deleted. Choose another budget.','पुराना बजट हट गया है। दूसरा बजट चुनें।'):
            t('Create a budget in Budgets before restoring.','वापस लाने से पहले एक बजट बनाएँ।')}
          {!!budgets.length && <select className="field mt-2" value={destination} disabled={busy} onChange={e=>setDestination(e.target.value)}>
            <option value="">{t('Choose budget','बजट चुनें')}</option>
            {budgets.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
          </select>}
        </label>}
        <button className="press" disabled={busy} onClick={()=>dialog.current.close()}>{t('Cancel','रद्द करें')}</button>
        <button className="rounded-xl px-4 py-3 font-semibold text-white disabled:opacity-60" style={{background:choice?.remove?'#b42338':'var(--cta-bg)',color:choice?.remove?'white':'var(--cta-fg)'}}
          disabled={busy||(needsBudget&&!destination)} onClick={confirm}>{busy?'…':choice?.remove?purge:restore}</button>
      </div>
    </dialog>
  </div>
}

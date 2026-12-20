'use client'

import {useEffect,useState} from 'react'
import Link from 'next/link'
import {Sparkles} from 'lucide-react'
import {budgets as loadBudgets} from '@/app/actions'
import {today} from '@/lib/paisa.mjs'
import {usePaisa} from '../dashboard/_components/Paisa'

export default function ReminderDraft({item,due,onClose}){
  const {save,busy,hi}=usePaisa()
  const [budgets,setBudgets]=useState(null)
  const [failed,setFailed]=useState(false)
  const t=(en,h)=>hi?h:en
  useEffect(()=>{
    let mounted=true
    loadBudgets().then(rows=>{if(mounted)setBudgets(rows)},()=>{if(mounted)setFailed(true)})
    return ()=>{mounted=false}
  },[])
  async function confirm(event){
    event.preventDefault()
    const data=new FormData(event.currentTarget)
    if(await save({kind:'save-reminder-expense',id:item.id,due,
      name:String(data.get('name')).trim(),date:data.get('date'),
      budget:Number(data.get('budget')),amount:String(data.get('amount'))})){
      onClose()
      window.dispatchEvent(new Event('ledger-refresh'))
    }
  }
  return <form className="tile stack mt-3" onSubmit={confirm} aria-label={t('Review expense draft','खर्च का ड्राफ्ट देखें')}>
    <h4 className="flex items-center gap-2 font-bold"><Sparkles size={17}/>{t('Paisa expense draft','Paisa का खर्च ड्राफ्ट')}</h4>
    <p className="text-sm text-[var(--faint)]">{t('Confirm to save this as a personal expense and complete this month’s reminder.','निजी खर्च सेव करने और इस महीने का रिमाइंडर पूरा करने के लिए पुष्टि करें।')}</p>
    <label className="grid gap-1 text-sm">{t('Expense name','खर्च का नाम')}
      <input name="name" className="field" defaultValue={item.label} maxLength={100} required disabled={busy}/>
    </label>
    <label className="grid gap-1 text-sm">{t('Amount (₹)','रकम (₹)')}
      <input name="amount" className="field" defaultValue={item.template?.amount??''} inputMode="decimal"
        pattern="[0-9]{1,10}(\.[0-9]{1,2})?" required disabled={busy}/>
    </label>
    <label className="grid gap-1 text-sm">{t('Expense date','खर्च की तारीख')}
      <input name="date" className="field min-w-0" type="date" defaultValue={due} max={today()} required disabled={busy}/>
    </label>
    {budgets?.length>0&&<label className="grid gap-1 text-sm">{t('Personal budget','निजी बजट')}
      <select name="budget" className="field" required disabled={busy}
        defaultValue={budgets.some(b=>b.id===item.template?.budget)?String(item.template.budget):''}>
        <option value="">{t('Choose a budget','बजट चुनें')}</option>
        {budgets.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
      </select>
    </label>}
    {failed&&<p role="alert">{t('Could not load budgets. Reopen the draft to retry.','बजट लोड नहीं हुए। ड्राफ्ट दोबारा खोलें।')}</p>}
    {budgets?.length===0&&<Link href="/dashboard/budgets">{t('Create a personal budget first','पहले एक निजी बजट बनाएँ')}</Link>}
    {!failed&&!budgets&&<p role="status">{t('Loading budgets…','बजट लोड हो रहे हैं…')}</p>}
    <div className="flex flex-wrap gap-2">
      <button type="button" className="press" onClick={onClose} disabled={busy}>{t('Cancel','रद्द करें')}</button>
      <button className="press black" disabled={busy||!budgets?.length}>{t('Confirm & save expense','पुष्टि करके खर्च सेव करें')}</button>
    </div>
  </form>
}

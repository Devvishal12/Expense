'use client'

import {useState} from 'react'
import {BellRing, CalendarClock, Trash2} from 'lucide-react'
import {usePaisa} from '../dashboard/_components/Paisa'
import {emptyAutomation, reminderDates} from '@/lib/website-alerts.mjs'
import ReminderDraft from './ReminderDraft'
import {today} from '@/lib/paisa.mjs'

export default function Automation(){
  const {state,save,busy,hi}=usePaisa()
  const [label,setLabel]=useState('')
  const [draft,setDraft]=useState(null)
  const [start,setStart]=useState('')
  const settings=state.automation??emptyAutomation
  const day=today()
  const t=(en,h)=>hi?h:en
  function update(changes){
    return save({kind:'automation',previous:settings,value:{...settings,...changes}})
  }
  async function add(event){
    event.preventDefault()
    if(!label.trim()||!start||busy||settings.reminders.length>=30)return
    if(await update({reminders:[...settings.reminders,{id:crypto.randomUUID(),label:label.trim(),start,done:null}]})){
      setLabel('')
      setStart('')
    }
  }
  function complete(id,due){
    return update({reminders:settings.reminders.map(item=>item.id===id?{...item,done:due}:item)})
  }
  return <section className="tile stack">
    <h2>{t('Automation','ऑटोमेशन')}</h2>
    <section className="space-y-2">
      <label className="flex items-center gap-2 font-bold" htmlFor="budget-alert"><BellRing size={17}/>{t('Budget alerts','बजट अलर्ट')}</label>
      <p className="text-sm text-[var(--faint)]">{t('See alerts in the notification bell when a personal budget reaches your threshold.','निजी बजट तय सीमा पर पहुँचे तो बेल में अलर्ट देखें।')}</p>
      <select className="field" id="budget-alert" disabled={busy} value={settings.threshold}
        onChange={e=>update({threshold:Number(e.target.value)})}>
        <option value="0">{t('Off','बंद')}</option>
        <option value="80">{t('At 80% and 100%','80% और 100% पर')}</option>
        <option value="100">{t('At 100%','100% पर')}</option>
      </select>
    </section>
    <section className="space-y-3 border-t border-[var(--rule)] pt-4">
      <h3 className="flex items-center gap-2 font-bold"><CalendarClock size={17}/>{t('Monthly reminders','मासिक रिमाइंडर')}</h3>
      <p className="text-sm text-[var(--faint)]">{t('Due reminders appear in the bell while you’re on the website. Open a due reminder to review and confirm a personal expense draft.','देय रिमाइंडर वेबसाइट की बेल में दिखेंगे। देय रिमाइंडर से निजी खर्च का ड्राफ्ट खोलकर पुष्टि करें।')}</p>
      <form className="grid gap-2 min-w-0" onSubmit={add}>
        <label className="grid gap-1 text-sm">{t('Reminder name','रिमाइंडर का नाम')}
          <input className="field" value={label} onChange={e=>setLabel(e.target.value)} maxLength={80} required placeholder={t('Rent or Wi-Fi','किराया या Wi-Fi')}/>
        </label>
        <label className="grid gap-1 text-sm">{t('First due date','पहली तारीख')}
          <input className="field min-w-0" type="date" min={day} value={start} onChange={e=>setStart(e.target.value)} required/>
        </label>
        <button className="press black justify-self-start" disabled={busy||settings.reminders.length>=30}>{t('Add reminder','रिमाइंडर जोड़ें')}</button>
        {settings.reminders.length>=30&&<p className="text-sm">{t('Up to 30 reminders per account.','एक खाते में अधिकतम 30 रिमाइंडर।')}</p>}
      </form>
      {settings.reminders.map(item=>{
        const dates=reminderDates(item,day)
        return <article className="border-t border-[var(--rule)] pt-3" key={item.id} id={'reminder-'+item.id}>
          <div className="flex flex-wrap items-center gap-2">
          <div className="min-w-0 flex-1 break-words"><strong>{item.label}</strong>
            <small>{dates.due?t('Due','देय'):t('Next due','अगली तारीख')} · {dates.next}</small>
          </div>
          {dates.due&&draft!==item.id&&<button className="press black" disabled={busy} onClick={()=>setDraft(item.id)}>{t('Review expense','खर्च देखें')}</button>}
          {dates.due&&draft!==item.id&&<button className="press" disabled={busy} onClick={()=>complete(item.id,dates.due)}>{t('Mark done','पूरा हुआ')}</button>}
          <button className="press" disabled={busy} aria-label={t('Remove reminder','रिमाइंडर हटाएँ')+' '+item.label}
            onClick={()=>update({reminders:settings.reminders.filter(row=>row.id!==item.id)})}><Trash2 size={16}/></button>
          </div>
          {dates.due&&draft===item.id&&<ReminderDraft key={dates.due} item={item} due={dates.due} onClose={()=>setDraft(null)}/>}
        </article>
      })}
    </section>
  </section>
}

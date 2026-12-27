'use client'
import ConfirmExit from '@/components/ConfirmExit'
import {useUser,UserButton} from '@clerk/nextjs'
import Link from 'next/link'
import {usePaisa} from '../dashboard/_components/Paisa'
import dynamic from 'next/dynamic'
import Automation from './Automation'
import {LogOut} from 'lucide-react'
const Appearance = dynamic(() => import('./Appearance'), {
  ssr: false,
  loading: () => <p role="status" className="p-4" style={{minHeight: 460}}>Loading appearance settings…</p>
})

export default function Settings(){
 const {user}=useUser()
 const {save,hi,data}=usePaisa()
 const t=(en,h)=>hi?h:en
 function csv(){
 const lines=[['Date','Name','Amount INR','Type','Account'],...data.records.map(r=>[r.date,r.name,(r.cost/100).toFixed(2),['Income','Expense','Transfer','Settlement'][r.mode],r.wallet])]
 const url=URL.createObjectURL(new Blob(['\ufeff'+lines.map(row=>row.map(v=>'"'+String(v).replace(/^[\s=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\r\n')],{type:'text/csv'}))
 const a=document.createElement('a');a.href=url;a.download='expense.csv';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)
 }
 const option=(name,description)=><div className="row py-3 border-b" key={name}><div className="flex-1">{name}<small>{description}</small></div><input type="checkbox" disabled aria-label={name}/></div>
 return <main className="duo"><section className="stack">
 <Appearance/>
 <section className="tile stack"><h2>{t('Language','भाषा')}</h2><div className="row">{['English','हिन्दी'].map((v,i)=><button key={v} className="tag" aria-pressed={i===Number(hi)} onClick={()=>save({lang:i?'hi':'en'})}>{v}</button>)}</div></section>
 <section className="tile stack"><h2>{t('Account','खाता')}</h2><div className="row"><UserButton/><div className="min-w-0 flex-1 break-words"><strong className="expense-account-name">{user.fullName||user.username}</strong>{user.username&&<small className="expense-account-username">@{user.username}</small>}<small>{user.primaryEmailAddress?.emailAddress}</small></div><ConfirmExit><button className="press"><LogOut size={17}/>{t('Log out','लॉग आउट')}</button></ConfirmExit></div></section></section>
  <section className="stack">
 <section className="tile stack"><div className="row"><h2>{t('Linked devices','जुड़े डिवाइस')}</h2><Link className="press ml-auto" href="/dashboard/connect">{t('Manage','प्रबंधित करें')}</Link></div><p>{t('Connect the Expense Android app to scan the sign-in QR and sync your expenses.','साइन-इन QR स्कैन करने और खर्च सिंक करने के लिए Expense Android ऐप जोड़ें।')}</p></section>
 <Automation/>
 <section className="tile"><h2>{t('Security and data','सुरक्षा और डेटा')}</h2><h3 className="settingsLabel">{t('Privacy','निजता')}</h3>{option('App lock','Use your device lock')}{option('Offline sync','Online connection required')}<h3 className="settingsLabel">{t('Export','एक्सपोर्ट')}</h3><div className="row mt-1"><button disabled={!data} className="press" onClick={csv}>Export CSV</button><Link className="press" href="/dashboard/transactions">Export PDF</Link></div></section></section></main>
}

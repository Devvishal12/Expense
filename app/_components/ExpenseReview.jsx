import {edited,editReview} from '@/lib/voice-expense.mjs'
import Link from 'next/link'
export default function ExpenseReview({draft:d,act,hi}){
 if(!d)return null
 if(d.options)return <section className="expenseReview"><strong>Choose a saved expense</strong>
 <div className="max-h-40 overflow-auto">{d.options.map((r,i)=><button key={r.id} onClick={()=>act({id:r.id})}>
 {i+1}. {r.name} · ₹{Number(r.amount)} · {r.category} · {new Date(r.createdAt).toLocaleString('en-IN',{timeZone:'Asia/Kolkata'})} · #{r.id}</button>)}</div>
 <button onClick={()=>act('cancel')}>Cancel</button></section>
 if(d.original)return <section className="expenseReview">
 <strong>#{d.original.id} · {d.original.category}</strong>
 <small>{editReview(d,hi)}</small>
 <select aria-label="Replace sharing" value={d.group===null?'private':d.group} onChange={e=>act({group:e.target.value==='private'?null:e.target.value==='keep'?'keep':+e.target.value})}>
 <option value="keep">Keep current sharing</option><option value="private">Private · Remove shares</option>
 {d.groups.map(g=><option key={g.id} value={g.id}>{g.title} · #{g.id}</option>)}</select>
 {d.unclear?<small>Repeat the new amount or group</small>:edited(d)&&<button onClick={()=>act('save')}>{hi?'बदलाव की पुष्टि करें':'Confirm changes'}</button>}
 <button onClick={()=>act('cancel')}>{hi?'रद्द करें':'Cancel edit'}</button></section>
 return <section className="expenseReview">
 <strong>{d.name} · ₹{Number(d.amount)} · Today (IST)</strong>
 {!d.budgets.length?<Link href="/dashboard/budgets">Create a budget first →</Link>:<>
 <select aria-label="Expense budget" value={d.budget||''} onChange={e=>act({budget:+e.target.value})}>
 <option value="" disabled>Choose budget</option>
 {d.budgets.map(b=><option key={b.id} value={b.id}>{b.name} · #{b.id}</option>)}</select>
 <select aria-label="Share expense with" value={d.group===null?'private':d.group??''} onChange={e=>act({group:e.target.value==='private'?null:+e.target.value})}>
 <option value="" disabled>Share with…</option><option value="private">Private · Only me</option>
 {d.groups.map(g=><option key={g.id} value={g.id}>{g.title} · #{g.id}</option>)}</select>
 <small>{hi?'बोलें “200 नहीं 300 रुपये” या “कार नहीं फैमिली में”।':'Say “Change amount to 300” or “Switch to Family”.'}</small>
 {d.unclear&&<strong>{hi?'सही रकम या ग्रुप फिर से बोलें।':'Repeat the amount or group.'}</strong>}
 {!d.unclear&&d.budget&&d.group!==undefined?<button onClick={()=>act('save')}>{hi?'पुष्टि करें':'Confirm'} · {d.group?'Save & share':'Save privately'}</button>:null}</>}
 <button onClick={()=>act('cancel')}>{hi?'रद्द करें':'Cancel expense'}</button></section>
}

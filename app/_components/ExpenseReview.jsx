import Link from 'next/link'
export default function ExpenseReview({draft:d,act,hi}){
 if(!d)return null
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

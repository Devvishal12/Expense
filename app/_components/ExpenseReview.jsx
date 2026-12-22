import {previousSplit,changedSplit} from '@/lib/saved-split.mjs'
import {edited,editReview,review} from '@/lib/voice-expense.mjs'
import Link from 'next/link'
export default function ExpenseReview({draft:d,act,hi}){
 if(!d)return null
 if(d.toolToken)return <section className="expenseReview">
  <strong className="whitespace-pre-line">{d.summary}</strong>
  <button onClick={()=>act('save')}>Confirm change</button>
  <button onClick={()=>act('cancel')}>Cancel</button>
 </section>
 if(d.reminder)return <section className="expenseReview" aria-label="Recurring expense review">
  <strong>{hi?'देय रिमाइंडर':'Due reminder'}</strong>
  {d.items?d.items.map((item,i)=><button key={item.id} onClick={()=>act({id:item.id})}>
   {i+1}. {item.label} · {item.due}
  </button>):<>
   <b>{d.name} · {d.date}{d.amount?' · ₹'+d.amount:''}</b>
   {!d.amount&&<small>{hi?'रकम बोलें':'Say the amount'}</small>}
   {d.amount&&!d.budget&&d.budgets.map(b=><button key={b.id} onClick={()=>act({budget:b.id})}>{b.name}</button>)}
   {d.amount&&d.budget&&<>
    <small>{d.budgets.find(b=>b.id===d.budget)?.name}</small>
    <button onClick={()=>act('save')}>{hi?'पुष्टि करके सेव करें':'Confirm & save expense'}</button>
   </>}
  </>}
  <button onClick={()=>act('cancel')}>{hi?'रद्द करें':'Cancel'}</button>
 </section>
 if(d.undoing)return <section className="expenseReview" aria-label={d.personal?"Restore personal expense":"Restore group expense"}>
  <strong>{hi?'हटाए गए खर्च · पिछले 30 दिन':'Deleted expenses · Last 30 days'}</strong>
  {d.item?<><b>{d.item.title} · #{d.item.expense}</b>
   <div>{d.item.purpose} · ₹{Number(d.item.amount)} · {d.item.day}</div>
   <small>{hi?'हटाया गया':'Deleted'} · {d.item.deleted} IST</small>
   <small>{d.item.splits?.map(x=>x.member+' ₹'+x.owes).join(' · ')}</small>
   <small>{d.personal?(hi?'खर्च निजी बजट में वापस आएगा।':'This expense will return to your personal budget.'):hi?'सभी ग्रुप सदस्य इसे फिर देख सकेंगे।':'Everyone in the group will see it again.'}</small>
   <button onClick={()=>act('restore')}>{hi?'हाँ, वापस लाएँ':'Confirm restore'}</button>
   {d.all.length>1&&<button onClick={()=>act('back')}>{hi?'दूसरा खर्च चुनें':'Choose another'}</button>}</>:
   <>{d.items.map((g,i)=><button key={g.token} onClick={()=>act({token:g.token})}>
    {d.start+i+1}. {g.title} · {g.purpose} · ₹{Number(g.amount)} · {g.day} · #{g.expense}
   </button>)}
   <div className="flex flex-wrap gap-1">
    {d.page>0&&<button onClick={()=>act('prev')}>{hi?'पीछे':'Previous'}</button>}
    {d.start+d.items.length<d.rows.length&&<button onClick={()=>act('next')}>{hi?'आगे':'Next'}</button>}
    {d.rows.length<d.all.length&&<button onClick={()=>act('back')}>{hi?'सभी':'All entries'}</button>}
   </div></>}
  <button onClick={()=>act('cancel')}>{hi?'रद्द करें':'Cancel'}</button>
 </section>
 if(d.deleting&&d.saved)return <section className="expenseReview" aria-label="Confirm group expense deletion">
  <strong>{hi?'ग्रुप से खर्च हटाएँ?':'Delete group expense?'}</strong>
  <b>{d.group.title} · #{d.saved.id}</b>
  <div>{d.saved.entry.title} · ₹{d.saved.entry.totalAmount} · {d.saved.entry.date}</div>
  {!d.saved.manual&&<small>{d.saved.entry.splits.map(x=>x.member+' ₹'+x.owes).join(', ')}</small>}
  <small>{hi?'यह खर्च ग्रुप के सभी सदस्यों के लिए हट जाएगा।':'This removes the entry for everyone in this group.'}</small>
  {d.saved.linked&&<small>{hi?'निजी खर्च सुरक्षित रहेगा।':'Your personal expense will stay.'}</small>}
  <button onClick={()=>act('delete')}>{hi?'हाँ, खर्च हटाएँ':'Confirm deletion'}</button>
  <button onClick={()=>act('cancel')}>{hi?'रद्द करें':'Cancel'}</button>
 </section>
 if(d.split)return <section className="expenseReview" aria-label="Group split">
  {d.deleting&&<b>{hi?'हटाने के लिए चुनें':'Select for deletion'}</b>}
  <strong>{d.group?.title|| (hi?'ग्रुप चुनें':'Choose group')}</strong>
  {!d.group?<div className="max-h-40 overflow-auto">{d.groups.map((g,i)=><button key={g.id} onClick={()=>act({id:g.id})}>{i+1}. {g.title} · #{g.id}</button>)}</div>:
   d.options?<div className="max-h-40 overflow-auto">{d.options.map(({id,entry},i)=><button key={id} onClick={()=>act({id})}>{i+1}. {entry.title} · ₹{entry.totalAmount} · {entry.date} · #{id}</button>)}</div>:
   d.entry?<>
    {d.saved&&<small>#{d.saved.id} · {previousSplit(d.saved,hi)}</small>}
    {d.corrected&&<b>{hi?'सुधारा हुआ हिसाब · फिर से पुष्टि करें':'Updated split · Confirm again'}</b>}
    <strong>{d.entry.title} · ₹{d.entry.totalAmount}</strong>
    <small>{d.entry.category} · {d.entry.date} · {d.entry.splitType}</small>
    <b>{hi?'भुगतान':'Paid by'}</b>
    {d.entry.paidBy.map(x=><div key={x.member}>{x.member} · ₹{x.amount}</div>)}
    {!d.saved?.manual&&<><b>{d.entry.splitType==='settlement'?'Received by':hi?'हिस्से':'Split breakdown'}</b>
    {d.entry.splits.map(x=><div key={x.member}>{x.member} · ₹{x.owes}</div>)}
    <small>{hi?'बदलने के लिए बोलें “1800 नहीं 1500” या “रोहन नहीं मीरा के साथ”।':'Say “1800 nahi 1500” or “Rohan nahi Meera ke saath”.'}</small></>}
    {(!d.saved||changedSplit(d.saved,d.entry,d.names))&&<button onClick={()=>act('save')}>{d.saved?(hi?'बदलाव की पुष्टि करें':'Confirm update'):(hi?'पुष्टि करें और सेव करें':'Confirm & Save Expense')}</button>}
   </>:<small>{d.question} · {d.names.join(', ')}</small>}
  {!d.editing&&d.group&&d.groups.length>1&&<button onClick={()=>act('choose')}>{hi?'ग्रुप बदलें':'Change group'}</button>}
  <button onClick={()=>act('cancel')}>{hi?'रद्द करें':'Cancel'}</button>
 </section>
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
 if(d.groupOnly)return <section className="expenseReview">
 <strong>{review(d,hi)}</strong>
 {!d.unclear&&<button onClick={()=>act('save')}>Confirm &amp; save</button>}
 <button onClick={()=>act('cancel')}>Cancel</button>
 </section>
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

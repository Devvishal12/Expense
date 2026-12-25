'use client'

import {useState,useRef} from 'react'
import {useRouter} from 'next/navigation'
import {confirmPaisaTool,confirmWorkspaceExpense} from '@/app/assistant'

function ToolReview({draft,onDone}){
 const [busy,wait]=useState(false)
 const [error,warn]=useState('')
 const active=useRef(false)
 const router=useRouter()
 async function approve(){
  if(active.current)return
  active.current=true
  wait(true)
  try{
   const answer=await confirmPaisaTool(draft.toolToken)
   window.dispatchEvent(new Event('ledger-refresh'))
   router.refresh()
   onDone(answer)
  }catch{
   warn('This change could not be confirmed. Check the current state and prepare a fresh review.')
  }finally{wait(false)}
 }
 return <section className="stack rounded-xl border p-3 reviewCard">
  <p className="mono whitespace-pre-line">{draft.summary}</p>
  <div className="row">
   <button type="button" className="press" disabled={busy} onClick={()=>onDone('Cancelled.')}>Cancel</button>
   <button type="button" className="press black" disabled={busy||!!error} onClick={approve}>{busy?'Applying…':'Confirm change'}</button>
  </div>
  {error&&<p role="alert">{error}</p>}
 </section>
}

export default function PaisaWorkspaceReview(props){
 return props.draft.toolToken?<ToolReview {...props}/>:<ExpenseReview {...props}/>
}

function ExpenseReview({draft,onDone}){
 const [budget,select]=useState(draft.budget??'')
 const [busy,wait]=useState(false)
 const [error,warn]=useState('')
 const saving=useRef(false)
 const router=useRouter()

 async function save(){
  if((!budget&&!draft.groupOnly)||saving.current)return
  saving.current=true
  wait(true)
  try{
   const row=await confirmWorkspaceExpense({...draft,budget:Number(budget)})
   window.dispatchEvent(new Event('ledger-refresh'))
   router.refresh()
   const amount=Number(row.amount).toLocaleString('en-IN')
   onDone(draft.groupOnly?`Saved ${row.name}, ₹${amount}, in ${row.groupName}.`:`Saved ${row.name}, ₹${amount}, in Personal under ${row.budget}.`+
    (row.groupName?` Shared with ${row.groupName}.`:''))
  }catch{
   warn('Could not verify the save. Check Transactions before trying again.')
  }finally{
   wait(false)
  }
 }
 return <div className="stack rounded-xl border p-3 reviewCard">
  <strong>{draft.name} · ₹{Number(draft.amount).toLocaleString('en-IN')}</strong>
  <span>{draft.category}</span>
  <span>{draft.groupName?`Share with ${draft.groupName}`:`Personal workspace · ${draft.workspaceName}`}</span>
  {draft.payer&&<span>Paid by {draft.payer}</span>}
  {!draft.groupOnly&&<label>Personal budget <select value={budget} onChange={e=>select(e.target.value)} disabled={busy}>
   <option value="">Choose a budget</option>
   {draft.budgets.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
  </select></label>}
  <div className="row">
   <button type="button" className="press" disabled={busy} onClick={()=>onDone('Cancelled.')}>Cancel</button>
   <button className="press black" type="button" onClick={save} disabled={(!budget&&!draft.groupOnly)||busy||!!error}>{busy?'Saving…':'Confirm & save'}</button>
  </div>
  {error&&<p role="alert">{error}</p>}
 </div>
}

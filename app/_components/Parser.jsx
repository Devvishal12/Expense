'use client'

import {Receipts,Receipt} from '@/components/ui/fusion'
import {useState,useRef} from 'react'
import {ArrowUp,LoaderCircle,Sparkles} from 'lucide-react'
import {categories,todayIST,validExpense,resize} from '@/lib/expense-review.mjs'
import './parser.css'

const money=n=>'₹ '+n.toLocaleString('en-IN',{maximumFractionDigits:2})
export default function Parser({names,me,onSave,admin=false,demo=false}){
 const [text,type]=useState('')
 const [entry,set]=useState(null)
 const [busy,wait]=useState('')
 const [error,warn]=useState('')
 const [notice,notify]=useState('')
 const input=useRef(null)
 const pending=useRef(false)
 const others=names.filter(n=>n!==me)
 const examples=[others.length?'Dinner 1800 split with '+others[0]:'Dinner 1800','Kal cab 450 paid by '+(others[1]||others[0]||me)]
 function edit(){
  set(null);warn('');notify('')
  requestAnimationFrame(()=>input.current?.focus())
 }
 async function parse(value){
  if(pending.current||!value.trim())return
  pending.current=true
  type(value);wait('Paisa AI is thinking...');warn('');notify('')
  try{
   const result=await fetch('/api/parse-expense',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({text:value,currentDate:todayIST(),currentUser:me,groupMembers:names})})
   const data=await result.json()
   if(!result.ok){warn(data.error||'Please try again.');return}
   set(data)
  }catch{warn('Could not reach Paisa. Check your connection and retry.')}
  finally{wait('');pending.current=false}
 }
 const valid=validExpense(entry,names)
 async function save(){
  if(!valid||pending.current)return
  pending.current=true;wait('Saving…');warn('')
  try{
   await onSave(entry)
   set(null);type('');notify(demo?'Added to this demo.':'Saved to the group.')
  }catch{warn('Could not verify this save. Check the group and member names before retrying.')}
  finally{pending.current=false;wait('')}
 }
 const patch=values=>set({...entry,...values})
 function allocations(list,key,label){
  return <fieldset><legend>{label}</legend>
   <div className={list==='paidBy'?'flex flex-wrap gap-2':'grid gap-1'}>
    {entry[list].map((x,i)=><label key={x.member} className={list==='paidBy'?'payer':'share'}>
     <span>{x.member}</span>
     {entry[list].length===1||(list==='splits'&&entry.splitType==='equal')?<strong>{money(x[key])}</strong>:
      <span>₹ <input aria-label={label+' '+x.member} type="number" step=".01" min="0" value={x[key]??''}
       onChange={e=>patch({[list]:entry[list].map((r,j)=>i===j?{...r,[key]:e.target.value===''?null:Number(e.target.value)}:r)})}/></span>}
    </label>)}
   </div>
  </fieldset>
 }
 return <div className="paisaParser">
  <div className="flex items-center gap-2 font-bold"><Sparkles size={17}/>Paisa AI
   {demo&&<small className="ml-auto">Demo • You’re {me}</small>}</div>
  <Receipts>{!entry?<form key="prompt" onSubmit={e=>{e.preventDefault();parse(text)}}>
   <div className="prompt"><input ref={input} aria-label="Describe an expense" maxLength={800} disabled={!!busy}
    placeholder="Try typing: Dinner 1800 split with Rohan" value={text} onChange={e=>{type(e.target.value);warn('');notify('')}}/>
    <button aria-label="Review expense" disabled={!!busy||!text.trim()}><ArrowUp size={19}/></button>
   </div>
   <div className="examples">{examples.map(q=><button key={q} type="button" disabled={!!busy} onClick={()=>parse(q)}>{q}</button>)}</div>
   <small>Text and member names go to Google Gemini. Review before saving.</small>
  </form>:entry.needsClarification?<Receipt key="clarify" className="clarify" role="alert">
   <strong>One more detail</strong><p>{entry.clarificationQuestion}</p>
   {!!entry.unrecognizedMembers.length&&<p>Not recognized · {entry.unrecognizedMembers.join(', ')}</p>}
   <p>Members · {names.join(', ')}</p>
   <button onClick={edit}>Edit text</button>
   {admin&&<a href="#invite">Invite a member</a>}
  </Receipt>:<Receipt key="review" className="review grid gap-3">
   <div className="flex items-center justify-between"><strong>Review &amp; Save</strong><button disabled={!!busy} onClick={edit}>Edit text</button></div>
   <label>Title<input maxLength={100} value={entry.title} onChange={e=>patch({title:e.target.value})}/></label>
   <div className="values">
    <label>Total Amount (₹)<input type="number" min=".01" step=".01" value={entry.totalAmount??''} onChange={e=>set(resize(entry,e.target.value===''?null:Number(e.target.value)))}/></label>
    <label>Date<input type="date" value={entry.date} onChange={e=>patch({date:e.target.value})}/></label>
   </div>
   <label>Category<select value={entry.category} onChange={e=>patch({category:e.target.value,splitType:e.target.value==='Settlement'?'settlement':entry.splitType==='settlement'?'exact':entry.splitType})}>
    {categories.map(c=><option key={c}>{c}</option>)}</select></label>
   {allocations('paidBy','amount','Paid By')}
   {allocations('splits','owes',entry.splitType==='settlement'?'Received by':'Split Breakdown · '+entry.splitType)}
   {!valid&&<small role="alert">Check the fields. Payments and shares must each add up to the total, to the paise.</small>}
   <div className="flex gap-2 flex-wrap"><button className="press" disabled={!!busy} onClick={()=>{edit();type('')}}>Cancel</button>
    <button className="press black flex-1" onClick={save} disabled={!!busy||!valid}>Confirm &amp; Save Expense</button></div>
  </Receipt>}</Receipts>
  {busy&&<div role="status" className="flex items-center gap-2"><LoaderCircle size={17} className="animate-spin"/>{busy}</div>}
  {error&&<small role="alert">{error}</small>}
  {notice&&<small role="status">{notice}</small>}
 </div>
}

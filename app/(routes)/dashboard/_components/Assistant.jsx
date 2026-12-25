'use client'

import GeminiChat from './GeminiChat'
import {useState} from 'react'
import {ArrowUpRight,Maximize2,Send, Sparkles} from 'lucide-react'
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog'
import {ask} from '@/app/assistant'
import {dateKey,money,shift} from '@/lib/spending.mjs'

export default function Assistant({view,budgets,anchor,period}){
  const [open,toggle]=useState(false)
  const [draft,setDraft]=useState('')
  const [busy,setBusy]=useState(false)
  const [reply,setReply]=useState(null)
  const limit=budgets.reduce((sum,b)=>sum+Math.round(Number(b.amount)*100),0)
  const used=budgets.reduce((sum,b)=>sum+Math.round(b.totalSpend*100),0)
  const {spent,previous,items,bars}=view
  const range=bars[0].day+' to '+dateKey(shift(new Date(bars.at(-1).end),-1))
  const recap=items.length?'You spent '+money(spent)+' across '+items.length+' expenses. '+
    (previous===spent?'Spending matched the previous period.':previous?money(Math.abs(spent-previous))+(spent>previous?' more':' less')+' than the previous period.':
    'Average expense was '+money(Math.round(spent/items.length))+'.'):'Choose a period with expenses, or ask about your budget.'
  async function send(question){
    if(!question.trim()||busy)return
    setBusy(true)
    setReply(null)
    try{
      const result=await ask(question,period,dateKey(anchor))
      setReply({...result,question})
      if(result.fallback)setDraft('')
    }catch{setReply({error:'Could not connect. Try again.',question})}
    finally{setBusy(false)}
  }
  const title=<span className="flex items-center gap-2"><Sparkles size={19} color="currentColor"/> How can I help you?</span>
  function composer(){
    return <form className="askBox" onSubmit={e=>{e.preventDefault();send(draft)}}>
      <input value={draft} onChange={e=>setDraft(e.target.value)} disabled={busy} required maxLength={350}
        placeholder="Ask me anything…" aria-label="Ask about spending" autoComplete="off"/>
      <button disabled={busy||!draft.trim()} aria-label="Send question"><Send size={17}/></button>
    </form>
  }
  const answer=<div aria-live="polite" className="text-sm leading-relaxed break-words">
    {busy?'Checking your spending…':reply?.error || reply?.fallback || recap}
    {reply?.tip && <p className="mt-2"><strong>Gemini tip · </strong>{reply.tip}</p>}
  </div>
  const notice=<small>Questions and expenses stay on our server. 20 requests/day.</small>
  const summary=<button onClick={()=>send('Summarize my spending and suggest one practical step.')} disabled={busy} className="text-xs font-medium text-blue-400 hover:underline">Generate AI summary</button>
  return <section className="box flex flex-col gap-3">
    <div className="flex items-center justify-between gap-1">
      <h2>{title}</h2>
      <button className="tool" aria-label="Expand assistant" onClick={()=>toggle(true)}><Maximize2 size={15}/></button>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <small>{reply?.fallback?'Local assistant':'Spending insights'}</small>{summary}
    </div>
    <div className="max-h-48 overflow-auto">{answer}</div>
    <div className="grid grid-cols-2 gap-2 mt-auto">
      <div className="inset"><small>All budgets</small><strong>{money(limit)}</strong></div>
      <div className="inset"><small>{used>limit?'Over budget':'Remaining'}</small><strong>{money(Math.abs(limit-used))}</strong></div>
    </div>
    {composer()}
    {notice}
    <a href="/ask" className="press lav">Ask Paisa →</a>
    <GeminiChat view={view} budgets={budgets} range={range}/>
    <a className="flex items-center gap-1 text-sm" href="#budgets">Manage budgets <ArrowUpRight size={15}/></a>
    <Dialog open={open} onOpenChange={toggle}>
      <DialogContent>
        <DialogTitle>{title}</DialogTitle>
        <DialogDescription>{period} · {range} (IST) · Personal expenses</DialogDescription>
        {reply?.question && <p className="inset break-words">{reply.question}</p>}
        {answer}
        <div className="flex flex-wrap gap-2">
          {['Where did I spend most?','Budget kitna bacha hai?','How can I save?'].map(q=>
            <button className="pill" key={q} disabled={busy} onClick={()=>send(q)}>{q}</button>)}
        </div>
        {composer()}
        {notice}
        <small>AI answers may contain mistakes. Verify figures in Analytics.</small>
      </DialogContent>
    </Dialog>
  </section>
}

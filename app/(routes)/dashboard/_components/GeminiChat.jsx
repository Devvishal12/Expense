'use client'
import {useEffect,useRef,useState} from 'react'
import {Sparkles,Send} from 'lucide-react'
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog'
import {askLedger} from '@/app/assistant'
import {ledgerQuestion} from '@/lib/paisa-questions.mjs'
import {snapshot,options,promptFor} from '@/lib/nano.mjs'

export default function GeminiChat(props){
  const [open,setOpen]=useState(false)
  return <>
    <button className="pill min-h-11 w-full justify-center gap-2" onClick={()=>setOpen(true)}>
      <Sparkles size={16} color="#83afff"/> Chat with Gemini
    </button>
    <Dialog open={open} onOpenChange={setOpen}>
      {open && <Chat {...props}/>}
    </Dialog>
  </>
}

function Chat({view,budgets,range}){
  const [status,setStatus]=useState('checking')
  const [draft,setDraft]=useState('')
  const [history,setHistory]=useState([])
  const [busy,setBusy]=useState('')
  const [error,setError]=useState('')
  const [copied,setCopied]=useState(false)
  const active=useRef(null), end=useRef(null), lastLedger=useRef('')
  const {overview,details}=snapshot(view,budgets,range)
  useEffect(()=>{
    globalThis.LanguageModel?.availability(options).then(setStatus).catch(()=>setStatus('unavailable'))
    if(!globalThis.LanguageModel)setStatus('unavailable')
    return ()=>active.current?.abort()
  },[])
  useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[history,busy])
  async function send(e){
    e.preventDefault()
    const question=draft.trim()
    if(!question||busy)return
    const controller=new AbortController()
    active.current=controller
    const {signal}=controller
    let session
    setError('')
    setBusy(status==='available'?'Thinking…':'Preparing Gemini Nano…')
    try{
      const intent=ledgerQuestion(question,lastLedger.current)
      if(intent){
        const answer=await askLedger(question,0,lastLedger.current)
        if(answer&&!signal.aborted){
          if(!intent.missingContext)lastLedger.current=intent.question
          setHistory(old=>[...old,{question,answer}])
          setDraft('')
        }
        return
      }
      if(!globalThis.LanguageModel||status==='unavailable'){
        setError('On-device Gemini is unavailable. You can still ask about your saved expenses and budgets.')
        return
      }
      session=await LanguageModel.create({...options,signal,monitor(m){
        m.addEventListener('downloadprogress',e=>setBusy('Downloading model · '+Math.round(e.loaded*100)+'%'))
      }})
      setStatus('available')
      setBusy('Thinking…')
      const input=promptFor(details,history,question)
      if(session.measureContextUsage && await session.measureContextUsage(input)>session.contextWindow){
        setError('Too much data. Clear chat or choose a shorter dashboard period.')
        return
      }
      const answer=await session.prompt(input,{signal})
      if(!answer.trim())throw Error()
      setHistory([...history,{question,answer}])
      setDraft('')
    }catch{
      if(!signal.aborted)setError('Gemini could not reply. Try English, clear chat or choose a shorter period.')
    }finally{
      session?.destroy()
      active.current=null
      setBusy('')
    }
  }
  const manual=status==='unavailable'
  return <DialogContent className="max-h-[90dvh] overflow-y-auto">
    <DialogTitle>Chat with Gemini</DialogTitle>
    <DialogDescription>Personal expenses · {range} IST · All-time budgets</DialogDescription>
    {status==='checking'?<p>Checking device support…</p>:manual?<>
      <p className="text-sm">On-device chat needs a supported desktop Chrome with Gemini Nano. You can review and copy this summary, then paste it into Gemini with your question.</p>
      <textarea aria-label="Review summary" className="w-full rounded-xl border bg-transparent p-3 text-sm" rows={7} readOnly value={overview}/>
      <small>Includes category names and amounts. Pasting shares these with Google under your Gemini account settings. Nothing is sent automatically.</small>
      <button className="pill min-h-11" onClick={async()=>{
        try{await navigator.clipboard.writeText(overview);setCopied(true)}
        catch{setError('Select and copy the summary manually.')}
      }}>{copied?'Summary copied':'Copy summary'}</button>
      <a className="text-blue-400 underline" href="https://gemini.google.com/app" target="_blank" rel="noreferrer">Open Gemini ↗</a>
    </>:<>
      <small>Gemini Nano runs on this device. Includes period totals and up to 50 recent entries. English works best. Verify answers in Analytics. Closing clears chat.</small>
      {status!=='available'&&<p className="text-sm">Sending starts a model download of several GB. Use Wi-Fi.</p>}
    </>}
      <div role="log" className="max-h-[36dvh] overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed">
        {history.map(({question,answer},i)=><div key={i}>
          <p className="ml-8 rounded-xl bg-blue-500/15 p-3">{question}</p>
          <p className="py-4">{answer}</p>
        </div>)}
        {busy}<div ref={end}/>
      </div>
      <form className="askBox" onSubmit={send}>
        <input aria-label="Ask Gemini" placeholder="How can I stay within budget?" maxLength={500} disabled={!!busy} value={draft} onChange={e=>setDraft(e.target.value)}/>
        <button aria-label="Send to Gemini" disabled={!!busy||!draft.trim()}><Send size={17}/></button>
      </form>
      {busy?<button onClick={()=>active.current?.abort()}>Cancel</button>:
        history.length>0&&<button onClick={()=>{lastLedger.current='';setHistory([]);setError('')}}>Clear chat</button>}
    {error&&<p role="alert">{error}</p>}
  </DialogContent>
}

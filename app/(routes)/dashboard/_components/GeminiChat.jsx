'use client'
import {Receipts,Receipt} from '@/components/ui/fusion'
import {useRouter} from 'next/navigation'
import {useEffect,useRef,useState} from 'react'
import {Sparkles,Send} from 'lucide-react'
import {Dialog,DialogContent,DialogDescription,DialogTitle} from '@/components/ui/dialog'
import {workspaceReply} from '@/app/assistant'
import PaisaBrowserAction from '@/app/_components/PaisaBrowserAction'
import PaisaWorkspaceReview from '@/app/_components/PaisaWorkspaceReview'

export default function GeminiChat({quick=false}){
  const [prompt,setPrompt]=useState('')
  const [open,setOpen]=useState(false)
  return <>
    {quick?<form className="bento quickComposer" onSubmit={e=>{e.preventDefault();setOpen(true)}}>
      <label htmlFor="quick-expense"><Sparkles size={17}/> Quick add with Paisa</label>
      <div className="askBox">
        <input id="quick-expense" placeholder="Dinner ₹450 with friends" maxLength={500} value={prompt} onChange={e=>setPrompt(e.target.value)}/>
        <button aria-label="Continue to Gemini chat"><Send size={17}/></button>
      </div>
    </form>:<button className="pill min-h-11 w-full justify-center gap-2" onClick={()=>setOpen(true)}>
      <Sparkles size={16} color="currentColor"/> Chat with Gemini
    </button>}
    <Dialog open={open} onOpenChange={setOpen}>
      {open && <Chat initialDraft={prompt}/>}
    </Dialog>
  </>
}

function Chat({initialDraft}){
 const router=useRouter()
 const [draft,setDraft]=useState(initialDraft),[history,setHistory]=useState([])
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[review,setReview]=useState(null)
 const active=useRef(false),end=useRef(null),lastLedger=useRef(''),scope=useRef(0)
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[history,busy])
 async function send(e){
  e.preventDefault()
  const question=draft.trim()
  if(!question||review||active.current)return
  active.current=true
  setBusy(true);setError('')
  try{
   const result=await workspaceReply(question,scope.current,lastLedger.current)
   if(result?.href){router.push(result.href);return}
   if(Number.isSafeInteger(result?.scope)){scope.current=result.scope;lastLedger.current=''}
   if(result?.draft)setReview(result.draft)
   if(result?.answer)lastLedger.current=question
   if(result?.error)setError(result.error)
   setHistory(old=>[...old,{question,action:result?.uiAction,answer:result?.draft?'Review the change below before confirming.':result?.answer}])
   setDraft('')
  }catch{setError('Could not reach Paisa. Try again.')}
  finally{active.current=false;setBusy(false)}
 }
 return <DialogContent className="chatSheet max-h-[90dvh] overflow-y-auto">
  <DialogTitle>Chat with Gemini</DialogTitle>
  <DialogDescription>Personal and groups · Recent expenses and member names are sent to Gemini for AI replies.</DialogDescription>
  <div role="log" className="max-h-[36dvh] overflow-y-auto whitespace-pre-wrap break-words text-sm leading-relaxed">
   {history.map(({question,answer,action},i)=><div key={i}>
    {question&&<p className="ml-8 rounded-xl bg-[var(--bg-inset)] p-3">{question}</p>}
    {answer&&<p className="py-4">{answer}</p>}{action&&<PaisaBrowserAction action={action}/>}
   </div>)}
   {busy&&'Thinking…'}<div ref={end}/>
  </div>
  <Receipts>{review&&<Receipt key="review"><PaisaWorkspaceReview draft={review} onDone={answer=>{setReview(null);setHistory(old=>[...old,{answer}])}}/></Receipt>}</Receipts>
  <form className="askBox" onSubmit={send}>
   <input aria-label="Ask Gemini" placeholder="Where did I spend ₹231?" maxLength={500} disabled={busy||!!review} value={draft} onChange={e=>setDraft(e.target.value)}/>
   <button aria-label="Send to Gemini" disabled={busy||!!review||!draft.trim()}><Send size={17}/></button>
  </form>
  {!busy&&!review&&history.length>0&&<button onClick={()=>{lastLedger.current='';setHistory([]);setError('')}}>Clear chat</button>}
  {error&&<p role="alert">{error}</p>}
 </DialogContent>
}

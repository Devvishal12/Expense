'use client'
import Link from 'next/link'
import {useRef} from 'react'
import {Users,MessageCircle,Sparkles,Plus} from 'lucide-react'
import './landing.css'
import Preview from './_components/Preview'
const features=[
 ['Private Groups','Create a private space for trips, roommates or households.','/dashboard/groups'],
 ['Shared Visibility','Everyone sees every entry in real time. No follow-ups.','/dashboard/groups'],
 ['Clear Group Budgets','Track limits with a safe-to-spend balance.','/dashboard/groups'],
 ['Paisa AI','Type “dinner 1800 split with Rohan” and review it before saving.','/ask']]
const steps=[
 [Users,'Create a Private Group','Start a diary for a trip, flat, or household in seconds.'],
 [MessageCircle,'Share Link on WhatsApp','Invite friends with a single tap. No app download or complex setup needed.'],
 [Sparkles,'Type Naturally with Paisa AI','Log expenses in plain English and see who owes whom instantly.']
]
const faq=[
 ['Do I need to link my bank account or UPI?','No. Expense needs no bank access. Log expenses manually or with Paisa AI.'],
 ["Who can see my group's expenses?",'Only members of your private group can see shared expenses. Share your invite link only with people you want to join.'],
 ['Is it completely free to use?','Yes. Trips, roommates, and families can log unlimited entries for free.'],
 ['Does it work on both mobile and desktop?','Yes. The app adapts to your screen and syncs your entries in real time across devices.']
]
function Info({name,children}){
 const dialog=useRef(null)
 return <><button onClick={()=>dialog.current.showModal()}>{name}</button>
 <dialog ref={dialog} aria-label={name} className="tile m-auto w-[min(90vw,420px)] backdrop:bg-black/30">
  <h2>{name}</h2><p className="my-5">{children}</p>
  <button className="press black" onClick={()=>dialog.current.close()}>Close</button>
 </dialog></>
}
export default function Landing(){
 return <main className="paper"><div className="sheet">
 <header className="row"><Link className="brand" href="/"><img src="/paisa.svg" alt=""/>Expense</Link>
 <nav className="row" aria-label="Main"><a href="#features">Features</a><a href="#how-it-works">How it Works</a><a href="#faq">FAQ</a></nav>
 <Link className="press black" href="/dashboard/groups">Get Started</Link></header>
 <div className="spread"><section><span className="tag yellow">Private • Real-time • Zero spreadsheets</span>
 <h1>Family &amp; friends.<br/>One shared<br/>expense diary.</h1>
 <p>Make a private group, invite your people, and see what everyone spent, wherever they live. Paisa AI does the typing.</p>
 <div className="row"><Link className="press black" href="/dashboard/groups">Get Started</Link><Link className="press" href="/dashboard/groups">Open groups</Link></div>
 <small>Free to use • Instant invite links • Works on mobile &amp; desktop</small></section>
 <Preview/></div>
 <div id="features">{features.map(([name,description,url],i)=><Link className="tile" key={name} href={url}><small>0{i+1}</small><h3>{name}</h3><p>{description}</p></Link>)}</div>
 <section id="how-it-works" className="guide">
  <h2>How it Works</h2>
  <ol className="grid md:grid-cols-3 gap-8">{steps.map(([Icon,title,copy],i)=><li key={title}>
   <div className="flex items-center gap-3 mb-4"><span className="step"><Icon size={22}/></span><small>Step {i+1}</small></div>
   <h3>{title}</h3><p>{copy}</p></li>)}</ol>
 </section>
 <section id="faq" className="guide grid gap-6 md:grid-cols-[1fr_2fr]">
  <h2>FAQ</h2><div>{faq.map(([q,a])=><details key={q} name="questions">
   <summary className="flex items-center justify-between gap-4 py-5 cursor-pointer font-bold">{q}<Plus size={19} className="shrink-0"/></summary>
   <p className="pb-5">{a}</p></details>)}</div>
 </section>
 <footer className="row">
  <Link className="brand" href="/"><img src="/paisa.svg" alt=""/>Expense</Link>
  <p>Made for trips, flatmates &amp; families</p>
  <div className="row"><Link href="/dashboard/groups">Open Groups</Link>
   <Info name="Privacy">Demo entries stay in this page until you reload. Signed-in expenses sync across devices. Only share group invites with people you trust. Using voice chat sends audio and spending totals to Google.</Info>
   <Info name="Terms">Use Expense to track your own spending and expenses you have permission to share. Check amounts and balances before settling with friends. The UPI preview does not transfer money.</Info>
  </div>
 </footer>
 </div></main>
}

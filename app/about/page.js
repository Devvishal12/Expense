'use client'
import Link from 'next/link'
import {useRef} from 'react'
import '../landing.css'
import Preview from '../_components/Preview'
const features=[
 ['Private Groups','Spaces for trips, roommates or home budgets in seconds.','/dashboard/groups'],
 ['Shared Visibility','Everyone sees every entry in real time. No awkward follow-ups.','/dashboard/groups'],
 ['Clear Group Budgets','Monthly or trip limits with a safe-to-spend balance.','/dashboard/groups'],
 ['Paisa AI','Type “dinner 1800 split with Rohan” and it is logged.','/ask']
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
 <header className="row"><Link className="brand" href="/about"><img src="/paisa.svg" alt=""/>Expense</Link>
 <nav className="row" aria-label="Main"><a href="#features">Features</a><Link href="/dashboard/groups">Groups</Link><Link href="/ask">Paisa AI</Link></nav>
 <Link href="/dashboard/groups">Open groups</Link>
 <Link className="press black" href="/dashboard/groups">Get Started</Link></header>
 <div className="spread"><section><span className="tag yellow">Private • Real-time • Zero spreadsheets</span>
 <h1>Family &amp; friends.<br/>One shared<br/>expense diary.</h1>
 <p>Make a private group, invite your people, and see what everyone spent, wherever they live. Paisa AI does the typing.</p>
 <div className="row"><Link className="press black" href="/dashboard/groups">Get Started</Link><Link className="press" href="/dashboard/groups">Open groups</Link></div>
 <small>Free to use • Instant invite links • Works on mobile &amp; desktop</small></section>
 <Preview/></div>
 <div id="features">{features.map(([name,description,url],i)=><Link className="tile" key={name} href={url}><small>0{i+1}</small><h3>{name}</h3><p>{description}</p></Link>)}</div>
 <footer className="row">
  <Link className="brand" href="/about"><img src="/paisa.svg" alt=""/>Expense</Link>
  <p>Made for trips, flatmates &amp; families</p>
  <div className="row"><Link href="/dashboard/groups">Open Groups</Link>
   <Info name="Privacy">Demo entries stay in this page until you reload. Signed-in expenses sync across devices. Only share group invites with people you trust. Paisa may send your question and relevant spending records to Google Gemini for a reply.</Info>
   <Info name="Terms">Use Expense to track your own spending and expenses you have permission to share. Check amounts and balances before settling with friends. The UPI preview does not transfer money.</Info>
  </div>
 </footer>
 </div></main>
}

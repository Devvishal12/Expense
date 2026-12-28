'use client'
import Link from 'next/link'
import {useRef} from 'react'
import '../landing.css'
import Preview from '../_components/Preview'
const features=[
 ['Group invites','Invite flatmates or family with a group link.','/dashboard/groups'],
 ['Shared ledger','Check who paid for groceries and what each person owes.','/dashboard/groups'],
 ['Group budgets','Set a trip limit and check the remaining balance after each bill.','/dashboard/groups'],
 ['Paisa AI','Type “dinner 1800 split with Rohan” and review the split before saving.','/ask']
]
function Info({name,children}){
 const dialog=useRef(null)
 return <><button onClick={()=>dialog.current.showModal()}>{name}</button>
 <dialog ref={dialog} aria-label={name} className="tile m-auto w-[min(90vw,420px)] backdrop:bg-scrim/30">
  <h2>{name}</h2><p className="my-5">{children}</p>
  <button className="press black" onClick={()=>dialog.current.close()}>Close</button>
 </dialog></>
}
export default function Landing(){
 return <main className="paper expenseAbout"><div className="sheet">
 <header className="row"><Link className="brand" href="/about"><img src="/paisa.svg" alt=""/>Expense</Link>
 <nav className="row" aria-label="Main"><a href="#features">Features</a><Link href="/dashboard/groups">Groups</Link><Link href="/ask">Paisa AI</Link></nav>
 <Link className="press black" href="/dashboard/groups">Open groups</Link></header>
 <div className="spread"><section>
 <h1>Who paid for what?</h1>
 <p>Add rent, groceries or a shared cab ride to a group. Each member can check their share and record a repayment.</p>
 <div className="row"><Link className="press black" href="/dashboard/groups">Open groups</Link></div>
 <small>Try a split in the demo. It won’t affect your account.</small></section>
 <Preview/></div>
 <div id="features">{features.map(([name,description,url],i)=><Link className="tile" key={name} href={url}><small className="mono">0{i+1} / 04</small><h3>{name}</h3><p>{description}</p></Link>)}</div>
 <footer className="row">
  <Link className="brand" href="/about"><img src="/paisa.svg" alt=""/>Expense</Link>

  <div className="row"><Link href="/dashboard/groups">Open Groups</Link>
   <Info name="Privacy">Demo entries stay in this page until you reload. Signed-in expenses sync across devices. Only share group invites with people you trust. Paisa may send your question and relevant spending records to Google Gemini for a reply.</Info>
   <Info name="Terms">Use Expense to track your own spending and expenses you have permission to share. Check amounts and balances before settling with friends. The UPI preview does not transfer money.</Info>
  </div>
 </footer>
 </div></main>
}

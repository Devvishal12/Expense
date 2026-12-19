'use client'
import Link from 'next/link'
import {UserButton,useUser} from '@clerk/nextjs'
import Preview from './_components/Preview'
const features=[
 ['Private Groups','Create a private space for trips, roommates or households.','/dashboard/groups'],
 ['Shared Visibility','Everyone sees every entry in real time. No follow-ups.','/dashboard/groups'],
 ['Clear Group Budgets','Track limits with a safe-to-spend balance.','/dashboard/groups'],
 ['Paisa AI','Type “dinner 1800 split with Rohan” and review it before saving.','/ask']]
export default function Landing(){
 const {isSignedIn}=useUser()
 return <main className="paper"><div className="sheet">
 <header className="row"><Link className="brand" href="/"><img src="/paisa.svg" alt=""/>Expense</Link>
 <nav className="row"><a href="#features">Features</a><Link href="/dashboard/groups">Groups</Link><Link href="/ask">Paisa AI</Link></nav>
 <Link className="press" href="/dashboard/groups">Open groups</Link>
 {isSignedIn?<UserButton/>:<Link className="press black" href="/dashboard/groups">Get Started</Link>}</header>
 <div className="spread"><section><span className="tag yellow">Private • Real-time • Zero spreadsheets</span>
 <h1>Family &amp; friends.<br/>One shared<br/>expense diary.</h1>
 <p>Make a private group, invite your people, and see what everyone spent, wherever they live. Paisa AI does the typing.</p>
 <div className="row"><Link className="press black" href="/dashboard/groups">Get Started</Link><Link className="press" href="/dashboard/groups">Open groups</Link></div>
 <small>Free to use • Instant invite links • Works on mobile &amp; desktop</small></section>
 <Preview/></div>
 <div id="features">{features.map(([name,description,url],i)=><Link className="tile" key={name} href={url}><small>0{i+1}</small><h3>{name}</h3><p>{description}</p></Link>)}</div>
 </div></main>
}

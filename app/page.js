import Link from 'next/link'
import {auth} from '@clerk/nextjs/server'
import {ArrowUpRight} from 'lucide-react'
import Hero from './_components/Hero'
import PublicFrame from './_components/PublicFrame'

const features = [
  ['Shared groups', 'Record who paid, split the bill and track repayments.', '/dashboard/groups'],
  ['Budgets', 'Set a grocery limit and see how much you have left.', '/dashboard/budgets'],
  ['Paisa AI', 'Say “Lunch ₹180” and review the entry before saving.', '/ask'],
]

export default async function Home({searchParams}) {
  const {userId} = await auth()
  const signedOut = !userId && (await searchParams)?.signedOut === '1'
  const timestamp = new Date()
  return <PublicFrame>
    {signedOut ? <main className="signedOut">
      <h1>You’re signed out</h1>
      <time dateTime={timestamp.toISOString()}>{timestamp.toLocaleString('en-IN', {
        dateStyle:'medium', timeStyle:'short', timeZone:'Asia/Kolkata'
      })} IST</time>
      <Link className="publicAction" href="/sign-in">Link this browser again</Link>
    </main> : <main className="frontPage">
      <Hero signedIn={Boolean(userId)}/>
      <nav className="featureIndex" aria-label="Explore Expense">
        {features.map(([title, text, url], i) => <Link key={url} href={url}>
          <span>0{i+1}</span><strong>{title}</strong><span>{text}</span><ArrowUpRight size={18} aria-hidden/>
        </Link>)}
      </nav>
    </main>}
  </PublicFrame>
}

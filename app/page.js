import Link from 'next/link'
import {auth} from '@clerk/nextjs/server'
import {ArrowUpRight} from 'lucide-react'
import PublicFrame, {Example} from './_components/PublicFrame'

const features = [
  ['Shared groups', 'See who paid and what each person owes.', '/dashboard/groups'],
  ['Budgets', 'Track spending against your limits.', '/dashboard/budgets'],
  ['Paisa AI', 'Review expenses by text or voice.', '/ask'],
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
      <div className="signInGrid">
        <section className="signInProof">
          <h1>Shared bills that split themselves.</h1>
          <p className="signInIntro">Keep personal spending and shared bills in one place. Link your phone to get started.</p>
          <Link className="publicAction" href={userId?'/dashboard/groups':'/sign-in'}>
            {userId?'Open groups':'Sign in with your phone'} <ArrowUpRight size={18}/>
          </Link>
        </section>
        <Example/>
      </div>
      <nav className="featureIndex" aria-label="Explore Expense">
        {features.map(([title, text, url], i) => <Link key={url} href={url}>
          <span>0{i+1}</span><strong>{title}</strong><span>{text}</span><ArrowUpRight size={18}/>
        </Link>)}
      </nav>
    </main>}
  </PublicFrame>
}

import '@fontsource-variable/inter'
import Link from 'next/link'
import Header from './_components/Header'
import Hero from './_components/Hero'
import Preview from './_components/Preview'

const benefits = [
  ['Private Groups', 'Create a dedicated space for trips, roommates, or household budgets in seconds.'],
  ['Shared Visibility', 'Everyone sees every entry in real time—no awkward follow-ups or manual spreadsheets.'],
  ['Clear Group Budgets', 'Set monthly or trip spending limits and track remaining safe-to-spend balances effortlessly.'],
]

export default function Home() {
  return (
    <div style={{fontFamily: '"Inter Variable", sans-serif'}} className="min-h-screen bg-stone-50 text-zinc-900 tabular-nums">
      <Header/>
      <main>
        <Hero/>
        <Preview/>
        <section aria-label="Features" className="mx-auto mt-16 grid max-w-[68rem] divide-y divide-stone-200 border-y border-stone-200 md:mt-24 md:grid-cols-3 md:divide-x md:divide-y-0">
          {benefits.map(([title, copy], index) => (
            <article key={title} className="p-6 md:px-8 md:py-10">
              <h2 className="text-lg font-semibold tracking-tight">
                <span className="mr-3 text-sm font-normal text-zinc-500">0{index+1} /</span>{title}
              </h2>
              <p className="mt-3 text-sm leading-6 text-zinc-600">{copy}</p>
            </article>
          ))}
        </section>
      </main>
      <footer className="mx-auto flex max-w-[68rem] flex-wrap items-center justify-between gap-x-4 px-6 py-7 text-xs text-zinc-600 sm:px-8 sm:text-sm">
        <span className="font-medium text-zinc-900">Expense | Family &amp; friends</span>
        <Link href="/dashboard/groups" className="inline-flex min-h-11 items-center hover:underline">Open groups</Link>
        <span>Built for effortless shared tracking.</span>
      </footer>
    </div>
  )
}

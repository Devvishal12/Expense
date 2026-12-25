import Link from 'next/link'
import { ArrowRight, LockKeyhole } from 'lucide-react'

export default function Hero() {
  return (
    <section className="mx-auto flex flex-col items-center px-4 pb-10 pt-14 text-center sm:pb-12 sm:pt-20">
      <p className="inline-flex items-center gap-2 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-[11px] font-medium text-zinc-600 sm:text-xs">
        <LockKeyhole size={13} aria-hidden/> Private • Real-time • Zero spreadsheets
      </p>
      <h1 className="mt-6 text-[clamp(2.4rem,5.4vw,4.75rem)] leading-[1.08] tracking-[-0.055em]">
        <span className="block font-medium text-zinc-500">Family &amp; friends.</span>
        <span className="block text-balance font-semibold text-zinc-900">One shared expense diary.</span>
      </h1>
      <p className="mt-5 max-w-[60ch] text-balance text-lg leading-7 text-zinc-600">
        Make a private group, invite your people, and see what everyone spent—wherever they live.
      </p>
      <div className="mt-7 flex w-full max-w-xs flex-col gap-3 text-sm font-medium sm:w-auto sm:max-w-none sm:flex-row">
        <Link href="/dashboard/groups" className="group inline-flex min-h-12 items-center justify-center gap-3 rounded-lg fusionCTA px-6 text-white transition-transform hover:bg-zinc-800">
          Get Started <ArrowRight size={16} aria-hidden className="motion-safe:transition-transform group-hover:translate-x-0.5"/>
        </Link>
        <Link href="/dashboard/groups" className="inline-flex min-h-12 items-center justify-center rounded-lg border border-stone-300 bg-white px-6 text-zinc-800 transition-transform hover:bg-stone-100">Open groups</Link>
      </div>
      <p className="mt-4 text-balance text-xs leading-5 text-zinc-600">Free to use • Instant invite links • Works on mobile &amp; desktop</p>
    </section>
  )
}

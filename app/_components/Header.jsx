'use client'

import { UserButton, useUser } from '@clerk/nextjs'
import Image from 'next/image'
import Link from 'next/link'

export default function Header() {
  const { isSignedIn } = useUser()
  return (
    <header className="sticky top-0 z-30 border-b border-border bg-card">
      <nav className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-2 px-4 py-3 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2 text-lg font-semibold tracking-tight">
          <Image src="/logo.svg" alt="" width={24} height={28} className="brightness-0 dark:invert" />
          Expense <span className="hidden font-light text-stone-300 sm:inline">|</span>
          <span className="hidden text-sm font-normal tracking-normal text-zinc-600 sm:inline">Family &amp; friends</span>
        </Link>
        <div className="flex items-center gap-3 text-xs font-medium sm:gap-7 sm:text-sm">
          <Link href="/dashboard/groups" className="inline-flex min-h-11 items-center text-zinc-600 transition-transform hover:text-zinc-900">Open groups</Link>
          {isSignedIn ? <UserButton appearance={{elements:{avatarBox:'size-11'}}}/> :
            <Link href="/sign-in" className="inline-flex min-h-11 items-center rounded-lg fusionCTA px-3 text-primary-foreground transition-transform hover:underline sm:px-5">Sign in with your phone</Link>}
        </div>
      </nav>
    </header>
  )
}

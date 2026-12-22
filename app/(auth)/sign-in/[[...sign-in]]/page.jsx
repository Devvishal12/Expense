import { SignIn } from '@clerk/nextjs'
import Link from 'next/link'
import QrSignIn from './QrSignIn'

export default function Page() {
  return (
    <main className="paper">
      <header className="mx-auto flex max-w-6xl items-center px-5 py-5 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2">
          <img src="/paisa.svg" width="36" height="36" alt="" />
          <span className="text-xl font-extrabold">Expense</span>
          <span aria-hidden="true" className="opacity-50">|</span>
          <span className="text-sm text-[var(--faint)]">Family &amp; friends</span>
        </Link>
      </header>
      <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-12 pt-4 sm:px-8 lg:grid-cols-[1fr_minmax(0,28rem)] lg:gap-14 lg:py-20">
        <section className="expense-sign-in-intro tile relative">
          <img src="/paisa.svg" className="mb-5 size-16 lg:size-24" alt="" />
          <h1 className="max-w-xl text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">
            One shared expense diary.
          </h1>
          <p className="mt-4 max-w-sm text-base">
            Sign in to see your budgets and share expenses in private groups with family and friends.
          </p>
        </section>
        <div className="expense-sign-in mx-auto w-full max-w-md min-w-0">
          <QrSignIn />
          <SignIn />
        </div>
      </div>
    </main>
  )
}

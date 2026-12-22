import { SignIn } from '@clerk/nextjs'
import Link from 'next/link'
import QrSignIn from './QrSignIn'
import AuthSwitch from './AuthSwitch'

export default function Page() {
  return (
    <main className="paper flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center px-5 py-3 sm:px-8">
        <Link href="/" className="flex min-h-11 items-center gap-2">
          <img src="/paisa.svg" width="36" height="36" alt="" />
          <span className="text-xl font-extrabold">Expense</span>
          <span aria-hidden="true" className="opacity-50">|</span>
          <span className="text-sm text-[var(--faint)]">Family &amp; friends</span>
        </Link>
      </header>
      <div className="authGrid mx-auto grid w-full max-w-7xl flex-1 items-center gap-5 px-5 pb-6 sm:px-8 lg:grid-cols-[1fr_minmax(0,21rem)_minmax(0,23rem)] lg:gap-6">
        <section className="expense-sign-in-intro tile relative">
          <img src="/paisa.svg" className="mb-3 size-10 sm:size-12 lg:size-16" alt="" />
          <h1 className="max-w-xl text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl">
            One shared expense diary.
          </h1>
          <p className="mt-2 max-w-sm text-sm sm:mt-3 sm:text-base">
            Sign in to see your budgets and share expenses in private groups with family and friends.
          </p>
        </section>
        <AuthSwitch
          qr={<QrSignIn />}
          form={<div className="expense-sign-in mx-auto w-full max-w-md min-w-0">
            <SignIn appearance={{ variables: { spacingUnit: '0.85rem' } }} />
          </div>}
        />
      </div>
    </main>
  )
}

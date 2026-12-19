import Notifications from './Notifications'
import { UserButton } from '@clerk/nextjs'
import Link from 'next/link'

export default function DashboardHeader() {
  return <header className="p-5 border-b flex flex-wrap justify-between gap-4 items-center">
    <Link href="/dashboard/groups" className="font-semibold text-teal-800">Family & friends</Link>
    <Notifications/><UserButton/>
    <nav className="md:hidden flex w-full gap-5 text-sm">
      <Link href="/dashboard/groups">Groups</Link><Link href="/dashboard">Personal</Link>
      <Link href="/dashboard/budgets">Budgets</Link>
    </nav>
  </header>
}

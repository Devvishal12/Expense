import Notifications from './Notifications'
import { Navigation } from './SideNav'
import { UserButton } from '@clerk/nextjs'
import Link from 'next/link'

export default function DashboardHeader() {
  return <header className="border-b border-stone-200 bg-white px-4 pb-2 md:px-6 md:pb-0 lg:px-8">
    <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 md:h-[72px]">
      <Link href="/dashboard/groups" className="inline-flex min-h-11 items-center font-medium tracking-tight">Family &amp; friends</Link>
      <Notifications/><UserButton appearance={{elements:{avatarBox:'size-10'}}}/>
    </div>
    <Navigation mobile/>
  </header>
}

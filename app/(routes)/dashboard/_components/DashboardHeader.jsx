import { UserButton, OrganizationSwitcher } from '@clerk/nextjs'
import Link from 'next/link'

export default function DashboardHeader() {
  return <header className="p-5 border-b flex flex-wrap justify-between gap-4 items-center">
    <OrganizationSwitcher afterSelectOrganizationUrl="/dashboard/team" afterCreateOrganizationUrl="/dashboard/team" />
    <UserButton/>
    <nav className="md:hidden flex w-full gap-5 text-sm">
      <Link href="/dashboard/team">Approvals</Link><Link href="/dashboard">Personal</Link>
      <Link href="/dashboard/budgets">Budgets</Link>
    </nav>
  </header>
}

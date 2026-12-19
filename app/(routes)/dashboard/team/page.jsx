import { auth } from '@clerk/nextjs/server'
import { OrganizationList } from '@clerk/nextjs'
import { database } from '@/lib/database'
import { claims } from '@/lib/ledger.mjs'
import ClaimForm from './ClaimForm'

const money = new Intl.NumberFormat('en-IN', {style:'currency', currency:'INR'})
const colors = {pending:'text-amber-800 bg-amber-50', approved:'text-teal-800 bg-teal-50', rejected:'text-rose-800 bg-rose-50'}

export default async function Team() {
  const session = await auth()
  const {orgId,userId} = session
  if (!orgId) return <section className="p-8 grid justify-items-center gap-5">
    <h1 className="text-2xl font-bold">Choose or create a team</h1>
    <OrganizationList hidePersonal afterSelectOrganizationUrl="/dashboard/team" afterCreateOrganizationUrl="/dashboard/team"/>
  </section>
  const team = claims(database(), session)
  const rows = await team.list()
  return <main key={orgId} className="min-h-screen bg-slate-50 text-slate-900 p-5 lg:p-10">
    <div className="max-w-5xl mx-auto space-y-6">
      <h1 className="text-3xl font-bold">{team.admin ? 'Team approvals' : 'My claims'}</h1>
      <div className="grid sm:grid-cols-3 gap-3">
        {Object.keys(colors).map(status => {
          const items = rows.filter(row => row.status === status)
          const paise = items.reduce((sum,row) => sum + Math.round(Number(row.amount)*100),0)
          return <div key={status} className="rounded-xl border bg-white p-5">
            <p className="capitalize text-sm text-slate-600">{status} · {items.length}</p>
            <p className="text-2xl font-semibold mt-2">{money.format(paise/100)}</p>
          </div>
        })}
      </div>
      <section className="bg-white border rounded-xl p-5">
        <h2 className="font-semibold">New claim</h2>
        {team.admin && <p className="text-sm text-slate-600">Another admin must review your own claims. Manage members in the team menu above.</p>}
        <ClaimForm org={orgId}/>
      </section>
      <h2 className="font-semibold text-xl">Expense history</h2>
      {!rows.length && <p>Submitted expenses will appear here.</p>}
      {rows.map(row => <article key={row.id} className="bg-white rounded-xl border p-5 break-words">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="font-semibold flex-1 min-w-32">{row.purpose}</h3>
          <strong>{money.format(row.amount)}</strong>
          <span className={'capitalize text-xs font-medium rounded-full px-3 py-1 '+colors[row.status]}>{row.status}</span>
        </div>
        <p className="text-sm text-slate-600 mt-2">{row.email} · {row.submitted.toLocaleDateString('en-IN')}</p>
        {row.note && <p className="mt-2">{row.note}</p>}
        {team.admin && row.author !== userId && row.status === 'pending' && <ClaimForm org={orgId} id={row.id}/>}
      </article>)}
    </div>
  </main>
}

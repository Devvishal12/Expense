import { auth } from '@clerk/nextjs/server'
import Link from 'next/link'
import { database } from '@/lib/database'
import { circles } from '@/lib/ledger.mjs'
import { Form, Invite } from './Forms'

const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'})
const date = new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})
const panel = 'border rounded-2xl p-5 bg-white shadow-sm space-y-3'

function Setup({empty}) {
  return <details open={empty} className={panel}>
    <summary className="font-semibold cursor-pointer">Create or join a group</summary>
    <div className="grid lg:grid-cols-2 gap-6">
      {['create','join'].map(action => <Form key={action} action={action} label={action==='create'?'Create group':'Join group'}>
        {action==='create'
          ? <input required name="title" maxLength={60} aria-label="Group name" placeholder="Group name, e.g. Family"/>
          : <input required name="code" maxLength={36} aria-label="Invite code" placeholder="Paste invite code"/>}
        <input required name="nick" maxLength={40} aria-label="Your group name" placeholder="Your nickname"/>
      </Form>)}
    </div>
    <p className="text-sm text-slate-600">Members can see the full group history. Your personal budgets stay private.</p>
  </details>
}

async function Diary({group,account}) {
  const {id,title,creator,code} = group
  const [members,rows] = await Promise.all([account.members(id),account.feed(id)])
  const totals = new Map(members.map(m=>[m.member_id,{...m,paise:0}]))
  let total=0
  for(const row of rows) {
    const person=totals.get(row.author) ?? {nickname:row.nickname+' (former member)',paise:0}
    const paise=Math.round(Number(row.amount)*100)
    person.paise+=paise
    total+=paise
    totals.set(row.author,person)
  }
  return <>
    <section data-group={id} data-count={rows.length} data-latest={rows.reduce((max,r)=>Math.max(max,r.id),0)} className="bg-teal-950 text-white p-6 rounded-2xl">
      <p className="text-teal-100 break-words">{title} · {members.length} members</p>
      <h2 className="text-4xl font-semibold my-3 break-words">{rupees.format(total/100)}</h2>
      <p className="text-teal-100 text-sm">All shared spending · {rows.length} entries</p>
    </section>
    <div className="grid xl:grid-cols-[2fr_1fr] gap-5 items-start">
      <div className="space-y-5 min-w-0">
        <section className={panel}>
          <h2 className="font-semibold break-words">Share an expense with {title}</h2>
          <Form action="share" group={id} label="Share expense">
            <input required name="name" maxLength={100} placeholder="What did you spend on?" aria-label="Expense description"/>
            <input required className="w-32" name="amount" type="number" step="0.01" min="0.01" max="9999999999.99" placeholder="Amount (₹)" aria-label="Amount in rupees"/>
          </Form>
        </section>
        <section className={panel}>
          <div className="flex justify-between"><h2 className="font-semibold">Group activity</h2>
            <span className="text-xs text-teal-700">Auto-updates on</span></div>
          {!rows.length && <p className="text-slate-600">Your group’s first shared expense will appear here.</p>}
          {rows.map(row=><article key={row.id} className="border-t pt-4 flex flex-wrap justify-between gap-2">
            <div className="min-w-0 break-words"><h3 className="font-medium">{row.purpose}</h3>
              <p className="text-sm text-slate-600">{row.nickname}{row.mine?' (you)':''} · {date.format(row.posted)} IST</p></div>
            <div><strong>{rupees.format(row.amount)}</strong>
              {row.mine && <Form action="unshare" group={id} label="Delete" confirmText="Delete this entry for everyone?">
                <input type="hidden" name="expense" value={row.id}/>
              </Form>}
            </div>
          </article>)}
        </section>
      </div>
      <aside className="space-y-5 min-w-0">
        <section className={panel}>
          <h2 className="font-semibold">Spending by member</h2>
          {Array.from(totals,([key,person])=><div key={key} className="space-y-2">
            <div className="flex flex-wrap justify-between text-sm gap-1"><span className="break-all">{person.nickname}{person.me?' (you)':''}</span>
              <strong>{rupees.format(person.paise/100)}</strong></div>
            <div className="rounded-full bg-slate-100 h-2"><div className="bg-teal-600 h-full rounded-full" style={{width:(total?person.paise*100/total:0)+'%'}}/></div>
            {creator && !person.me && person.member_id && <Form action="remove" group={id} label="Remove member" confirmText={'Remove '+person.nickname+'? Their past expenses will stay visible.'}>
              <input type="hidden" name="member" value={key}/>
            </Form>}
          </div>)}
        </section>
        {creator && <section className={panel}>
          <h2 className="font-semibold">Invite someone</h2>
          <p className="text-sm text-slate-600">Send the code privately. One person can use it within 24 hours. A new code replaces the previous one.</p>
          <Form action="invite" group={id} label={code?'Replace code':'Get invite code'}/>
          {code && <Invite key={code} code={code}/>}
        </section>}
      </aside>
    </div>
  </>
}

export default async function Groups({searchParams}) {
  const {userId}=await auth()
  const account=circles(database(),userId)
  const groups=await account.list()
  const {g}=await searchParams
  const active=g ? groups.find(item=>String(item.id)===g) : groups[0]
  return <main className="min-h-screen bg-slate-50 text-slate-900 p-4 lg:p-8">
    <div className="max-w-6xl mx-auto space-y-5">
      <h1 className="text-3xl font-bold">My groups</h1>
      <Setup empty={!groups.length}/>
      <nav className="flex flex-wrap gap-2">{groups.map(item=>
        <Link key={item.id} href={'?g='+item.id} className={'break-all rounded-full border px-4 py-2 text-sm '+(active===item?'bg-teal-800 text-white':'bg-white')}>{item.title}</Link>)}</nav>
      {active ? <Diary key={active.id} group={active} account={account}/> : g && <p>Group unavailable.</p>}
    </div>
  </main>
}

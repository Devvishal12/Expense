import SplitBar from '@/components/SplitBar'
import {Receipts,Receipt,Progress} from '@/components/ui/fusion'
import {Export,Board,Stats,AddAI} from './Board'
import { auth } from '@clerk/nextjs/server'
import Link from 'next/link'
import { database } from '@/lib/database'
import { circles } from '@/lib/ledger.mjs'
import { InviteInput,Form, Invite, SetupDialog, DeleteGroup } from './Forms'

const rupees = new Intl.NumberFormat('en-IN',{style:'currency',currency:'INR'})
const date = new Intl.DateTimeFormat('en-IN',{dateStyle:'medium',timeStyle:'short',timeZone:'Asia/Kolkata'})
import { Users, ReceiptText, UserPlus, Wallet } from 'lucide-react'

const panel = 'border border-stone-200 rounded-2xl p-4 sm:p-6 bg-card space-y-4'

function Setup({initial=false}) {
  return <div className={initial?'grid gap-5 sm:grid-cols-2':'grid gap-6'}>
    {['create','join'].map(action => <section key={action} className={initial?panel:'space-y-3'}>
      <h2 className="font-semibold">{action==='create'?'Start a new group':'Have an invite code?'}</h2>
      <Form action={action} label={action==='create'?'Create group':'Join group'}>
        {action==='create'
          ? <input required name="title" maxLength={60} aria-label="Group name" placeholder="Group name, e.g. Family"/>
          : <InviteInput/>}
        <input required name="nick" maxLength={40} aria-label="Nickname" placeholder="Your nickname"/>
      </Form>
    </section>)}
  </div>
}

async function Diary({group,account}) {
  const {id,title,creator,code} = group
  const [members,rows] = await Promise.all([account.members(id),account.feed(id)])
  const totals = new Map(members.map(m=>[m.member_id,{...m,paise:0,net:0}]))
  function person(id,nickname){
    if(!totals.has(id))totals.set(id,{nickname:nickname+' (former member)',paise:0,net:0})
    return totals.get(id)
  }
  let total=0
  for(const row of rows){
    const transfer=row.review?.splitType==='settlement'
    if(!transfer)total+=Math.round(Number(row.amount)*100)
    const paid=row.review?.paidBy||[{memberId:row.author,member:row.nickname,amount:row.amount}]
    for(const x of paid){
      const p=person(x.memberId,x.member)
      if(!transfer)p.paise+=Math.round(x.amount*100)
      if(row.review)p.net+=Math.round(x.amount*100)
    }
    for(const x of row.review?.splits||[])person(x.memberId,x.member).net-=Math.round(x.owes*100)
  }
  const net=Array.from(totals.values()).find(person=>person.me)?.net
  return <>
    <div data-group={id} data-count={rows.length} data-latest={rows.reduce((max,r)=>Math.max(max,r.id),0)} className="row groupTitle">
      <Link href="/dashboard/groups">← All groups</Link><h2 className="headline mr-auto">{title}</h2>
      {creator&&<a className="press" href="#invite">Invite</a>}
      <Export id={id}/>{creator&&<DeleteGroup group={id} title={title}/>}
    </div>
    <div className="duo detail"><div className="stack"><Stats id={id} spent={total} admin={creator} net={net}/>
        <section id="expenses" className={panel}>
          <div className="flex flex-wrap gap-2 justify-between"><h2 className="font-semibold">Recent expenses</h2>
            <span className="inline-flex items-center gap-2 text-xs text-zinc-600 before:size-1.5 before:rounded-full before:bg-muted-foreground">Auto-updating</span></div>
          {!rows.length && <div className="border-t border-stone-200 py-8 text-center">
            <ReceiptText className="mx-auto mb-3 text-zinc-400" size={28}/>
            <p className="text-sm font-medium">No expenses yet</p>
            <p className="mt-1 text-sm text-zinc-600">Share your first expense above to start the diary.</p>
          </div>}
          <Receipts>{rows.map((row,i)=>{const day=date.format(row.posted).split(',')[0],prev=i?date.format(rows[i-1].posted).split(',')[0]:''
            return <Receipt key={row.id}>{day!==prev&&<p className="expenseDay">{day}</p>}<article className="border-t pt-4 flex flex-wrap justify-between gap-2">
            <b className="avatar">{row.nickname[0]}</b><div className="min-w-0 flex-1 break-words"><h3 className="font-medium">{row.purpose}</h3>
              <p className="mono text-sm text-zinc-600"> {row.review&&<>{row.paisa_category??row.review.category} · {row.review.date}<br/>Paid by {row.review.paidBy.map(x=>x.member+' '+rupees.format(x.amount)).join(', ')}<br/>{row.review.splitType==='settlement'?'Received by':'Shares'} · {row.review.splits.map(x=>x.member+' '+rupees.format(x.owes)).join(', ')}<br/>Logged by </>}{row.nickname}{row.mine?' (you)':''} · {date.format(row.posted)} IST</p></div>
            <div><strong className="mono">{rupees.format(row.amount)}</strong>
              {row.mine && <Form action="unshare" group={id} label="Delete" confirmText="Delete this entry for everyone?">
                <input type="hidden" name="expense" value={row.id}/>
              </Form>}
            </div>
          {row.review?.splits?.length>0&&<SplitBar shares={row.review.splits}/>}
          </article></Receipt>})}</Receipts>
        </section>

        <section id="balances" className={panel}>
          <h2 className="font-semibold">Member contributions</h2>
          {Array.from(totals,([key,person])=><div key={key} className="space-y-2">
            <div className="flex flex-wrap justify-between items-center text-sm gap-1"><span className="flex min-w-0 items-center gap-2 break-all"><span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-stone-100 font-semibold">{Array.from(person.nickname)[0].toUpperCase()}</span>{person.nickname}{person.me?' (you)':''}</span>
              <strong className="mono">{rupees.format(person.paise/100)}</strong></div>
            <Progress label="Contribution share" value={total?person.paise*100/total:0} neutral/>
             {!!person.net&&<small className={person.net>0?"mono okText":"mono overText"}>{person.net>0?'To receive':'Owes'} {rupees.format(Math.abs(person.net)/100)} · reviewed splits only</small>}
            {creator && !person.me && person.member_id && <Form action="remove" group={id} label="Remove member" confirmText={'Remove '+person.nickname+'? Their past expenses will stay visible.'}>
              <input type="hidden" name="member" value={key}/>
            </Form>}
          </div>)}
        </section>
      </div><aside className="stack"><AddAI admin={creator} key={id} id={id} names={members.map(m=>m.nickname)} me={members.find(m=>m.me)?.nickname}/>
        <details className="tile manualEntry"><summary>Add expense manually</summary><Form action="share" group={id} label="Share expense">
          <input required name="name" maxLength={100} placeholder="Expense description"/>
          <input required name="amount" type="number" step="0.01" min="0.01" placeholder="Amount (₹)"/>
        </Form></details>
        {creator && <section id="invite" className={panel}>
          <h2 className="flex items-center gap-2 font-semibold"><UserPlus size={18}/>Invite someone</h2>
          <p className="text-sm text-zinc-600">Send the code privately. One person can use it within 24 hours. A new code replaces the previous one.</p>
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
  const active=g ? groups.find(item=>String(item.id)===g) : null
  const stats=!g?await account.activity():[]
  const totals=!g?await database().query(`SELECT e.circle_id,sum(e.amount) FILTER (WHERE e.review->>'splitType' IS DISTINCT FROM 'settlement') AS spent FROM shared_expenses e JOIN circle_members m ON m.circle_id=e.circle_id WHERE m.member_id=$1 GROUP BY e.circle_id`,[userId]):null
  return <main>
    <div className="groupPage max-w-6xl mx-auto space-y-5">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link className="press" href="/dashboard/recycle-bin">Recycle Bin</Link>
        {groups.length>0 && !active && <SetupDialog activeId={active?.id}><Setup/></SetupDialog>}
      </div>
      {groups.length===0 ? <div className="tile stack emptyGroups">
        <h2 className="headline">Start your first group</h2>
        <p>Share expenses with family and friends. Your personal budgets stay private.</p>
        <Setup initial/>
      </div> : !g && <Board groups={stats.map(({id,title,members})=>({id,title,members,admin:groups.some(g=>g.id===id&&g.creator),spent:Math.round(Number(totals.rows.find(r=>r.circle_id===id)?.spent||0)*100)}))}/>}
      {active ? <Diary key={active.id} group={active} account={account}/> : g && <p>Group unavailable.</p>}
    </div>
  </main>
}

import {auth} from '@clerk/nextjs/server'
import {groupUndoOptions} from '@/app/actions'
import {ledger} from '@/lib/ledger.mjs'
import {database} from '@/lib/database'
import {dateKey,indiaDate} from '@/lib/spending.mjs'
import RecycleBin from './RecycleBin'

export default async function Page(){
  const {userId}=await auth()
  const account=ledger(database(),userId)
  const [groups,personal]=await Promise.all([groupUndoOptions(),account.personalBin()])
  const budgets=personal.some(row=>!row.id)?await account.budgets():[]
  const items=groups.concat(personal.map(({created_at,...row})=>({
    ...row,day:Number.isFinite(+indiaDate(created_at))?dateKey(indiaDate(created_at)):created_at
  }))).sort((a,b)=>b.deleted.localeCompare(a.deleted))
  return <main><RecycleBin items={items} budgets={budgets.map(({id,name})=>({id,name}))}/></main>
}

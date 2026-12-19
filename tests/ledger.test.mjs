import {test, after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {ledger, claims} from '../lib/ledger.mjs'

const db = new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
after(() => db.close())
const data = {name:'Travel',amount:'100.25',icon:'🚕'}
const team = (userId,orgRole='org:member',orgId='a') => claims(db,{userId,orgRole,orgId})

test('personal records are private and removed atomically',async () => {
  const me = ledger(db,'me'), other = ledger(db,'other')
  const [{id}] = await me.saveBudget(data)
  const [expense] = await me.addExpense(id,data)
  assert.deepEqual(await other.budgets(id),[])
  assert.deepEqual(await other.expenses(id),[])
  await assert.rejects(other.addExpense(id,data))
  await assert.rejects(other.removeExpense(expense.id))
  await assert.rejects(other.saveBudget(data,id))
  await assert.rejects(other.removeBudget(id))
  assert.equal((await me.budgets())[0].totalSpend,100.25)
  await me.removeBudget(id)
  assert.deepEqual((await db.query('SELECT * FROM expenses')).rows,[])
})

test('role, tenant and pending status are enforced',async () => {
  assert.throws(()=>claims(db,{}))
  const member=team('member'), admin=team('manager','org:admin')
  const outsider=team('manager','org:admin','b')
  for (const amount of ['0','-1','1.001','NaN']) await assert.rejects(member.submit({...data,amount},'a@example.com'))
  await member.submit(data,'a@example.com')
  const [{id}] = await admin.list()
  assert.deepEqual(await outsider.list(),[])
  assert.deepEqual(await team('peer').list(),[])
  await assert.rejects(outsider.review(id,'approved',''))
  await assert.rejects(team('peer').review(id,'approved',''))
  await assert.rejects(team('member','org:admin').review(id,'approved',''))
  await assert.rejects(admin.review(id,'rejected',' '))
  await admin.review(id,'rejected','Missing receipt')
  await assert.rejects(admin.review(id,'approved',''))
  assert.equal((await member.list())[0].note,'Missing receipt')
  await member.submit(data,'a@example.com')
  const [pending]=await admin.list()
  await admin.review(pending.id,'approved','')
  assert.equal((await member.list()).find(row=>row.id===pending.id).status,'approved')
})

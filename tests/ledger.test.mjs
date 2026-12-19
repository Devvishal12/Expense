import {test, after} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PGlite} from '@electric-sql/pglite'
import {ledger, circles} from '../lib/ledger.mjs'

const db = new PGlite()
await db.exec(readFileSync('schema.sql','utf8'))
after(() => db.close())
const data = {name:'Travel',amount:'100.25',icon:'🚕'}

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

test('one-use invites, group privacy, shared history and author controls',async () => {
  const a=circles(db,'a'), b=circles(db,'b'), c=circles(db,'c')
  const {circle_id:g}=await a.create('Family','Vishal')
  const {circle_id:other}=await a.create('Friends','Vishal')
  const {invite}=await a.invite(g)
  await b.join(invite,'Sis')
  await assert.rejects(c.join(invite,'Friend'))
  await assert.rejects(b.invite(g))
  assert.equal((await b.list()).length,1)
  assert.equal((await b.list())[0].code,null)
  const {id}=await b.share(g,data)
  await a.share(g,data)
  await a.share(other,data)
  assert.equal((await b.feed(g)).length,2)
  assert.equal((await a.feed(g)).find(x=>x.id===id).nickname,'Sis')
  assert.deepEqual(await b.feed(other),[])
  assert.deepEqual(await c.members(g),[])
  await assert.rejects(c.share(g,data))
  await assert.rejects(a.unshare(g,id))
  await assert.rejects(b.remove(g,'a'))
  await b.unshare(g,id)
  assert.equal((await a.feed(g)).length,1)
  await a.remove(g,'b')
  assert.deepEqual(await b.feed(g),[])
  await assert.rejects(b.share(g,data))
})

test('replaced and expired codes fail, nickname conflicts do not burn an invite',async () => {
  const owner=circles(db,'owner'), friend=circles(db,'friend')
  const {circle_id:g}=await owner.create('Home','A')
  const old=await owner.invite(g)
  const current=await owner.invite(g)
  await assert.rejects(friend.join(old.invite,'B'))
  await assert.rejects(friend.join(current.invite,'A'))
  await friend.join(current.invite,'B')
  const last=await owner.invite(g)
  await db.query("UPDATE circles SET expires=now()-interval '1 hour' WHERE id=$1",[g])
  await assert.rejects(circles(db,'late').join(last.invite,'C'))
  assert.equal((await owner.members(g)).length,2)
})

import test from 'node:test'
import assert from 'node:assert/strict'
import {allowQuestion} from '../lib/assistant.mjs'
import {allowWebsiteQr} from '../lib/website-qr.mjs'

function setup(t) {
  const env = process.env
  process.env = {...env, UPSTASH_REDIS_REST_URL:'https://fixture.invalid', UPSTASH_REDIS_REST_TOKEN:'fake-key'}
  t.after(()=>{process.env=env})
  const cache=new Map(), writes=[]
  t.mock.method(globalThis,'fetch',async(url,opts)=>{
    assert.equal(url,'https://fixture.invalid')
    const [op,key,val,ex,ttl]=JSON.parse(opts.body)
    if(op==='SET'){
      cache.set(key,val)
      writes.push({key,ex,ttl})
      return Response.json({result:'OK'})
    }
    return Response.json({result:cache.get(key)??null})
  })
  return writes
}
test('AI caches only denied requests and resets at midnight IST',async t=>{
  const writes=setup(t)
  let now=Date.parse('2026-01-01T18:29:58Z')
  t.mock.method(Date,'now',()=>now)
  const db={query:t.mock.fn(async()=>({rows:[]}))}
  assert.equal(await allowQuestion(db,'synthetic-user'),false)
  assert.equal(await allowQuestion(db,'synthetic-user'),false)
  assert.equal(db.query.mock.callCount(),1)
  assert.equal(writes[0].ttl,2)
  assert.equal(writes[0].ex,'EX')
  assert.ok(!writes[0].key.includes('synthetic-user'))
  await allowQuestion(db,'other-user')
  now+=2000
  await allowQuestion(db,'synthetic-user')
  assert.equal(db.query.mock.callCount(),3)
})
test('QR blocks are network scoped and expire on the fixed bucket boundary',async t=>{
  const writes=setup(t)
  const db={query:t.mock.fn(async()=>({rowCount:0}))}
  assert.equal(await allowWebsiteQr(db,'fixture-net',1000),299)
  assert.equal(await allowWebsiteQr(db,'fixture-net',2000),298)
  assert.equal(writes[0].ttl,299)
  assert.ok(!writes[0].key.includes('fixture-net'))
  await allowWebsiteQr(db,'other-net',2000)
  await allowWebsiteQr(db,'fixture-net',300000)
  assert.equal(db.query.mock.callCount(),3)
})
test('no cached grants, and Redis failures preserve database decisions',async t=>{
  const writes=setup(t)
  const db={query:t.mock.fn(async()=>({rows:[1]}))}
  for(let i=0;i<2;i++)assert.equal(await allowQuestion(db,'a'),true)
  assert.equal(db.query.mock.callCount(),2)
  assert.equal(writes.length,0)
  fetch.mock.mockImplementation(async()=>{throw Error('offline')})
  assert.equal(await allowQuestion(db,'a'),true)
  assert.equal(await allowWebsiteQr({query:async()=>({rowCount:0})},'a',0),300)
  await assert.rejects(allowQuestion({query:async()=>{throw Error('DB unavailable')}},'a'),/DB unavailable/)
})

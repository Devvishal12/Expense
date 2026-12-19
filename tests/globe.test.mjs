import {test} from 'node:test'
import assert from 'node:assert/strict'
import {ledger} from '../lib/ledger.mjs'
test('City changes are scoped to membership and accept only supported cities or removal',async()=>{
  const calls=[]
  const account=ledger({query:async(sql,params)=>{calls.push([sql,params]);return {rows:[{}]}}},'me')
  await account.setCity(1,'Patna')
  await account.setCity(1,null)
  await account.globe(1)
  assert.deepEqual(calls.map(c=>c[1]),[['me',1,'Patna'],['me',1,null],['me',1]])
  assert.match(calls[2][0],/EXISTS/)
  assert.throws(()=>account.setCity(1,'unknown'))
  assert.throws(()=>account.setCity(1,'constructor'))
})

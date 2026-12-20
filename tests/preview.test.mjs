import test from 'node:test'
import assert from 'node:assert/strict'
import {groups,ledger,parseEntry} from '../lib/preview.mjs'

test('each preview total includes every displayed item',()=>{
 assert.deepEqual(groups.map(g=>ledger(g.rows).spent),[7680,5100,12600])
 assert.deepEqual(ledger(groups[0].rows).transfers,[[1,0,280],[2,0,1360]])
})
test('chips and named splits recalculate balances in paise',()=>{
 const rows=['Uber 450 by Meera','Coffee 320 by Rohan','Dinner 1800 split with Rohan'].map(parseEntry)
 assert.deepEqual(rows,[['Uber',450,2],['Coffee',320,1],['Dinner',1800,0,[0,1]]])
 assert.deepEqual(ledger([...groups[0].rows,...rows]),{spent:10250,transfers:[[1,0,1116.67],[2,0,1166.66]]})
 assert.deepEqual(parseEntry('Chai ₹1,200.50 by meera'),['Chai',1200.5,2])
 for(const text of ['Coffee -100','Coffee 0','Coffee 123 by Bob','Taxi 200 split with Ananya'])assert.equal(parseEntry(text),null)
})

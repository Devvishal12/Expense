import test from 'node:test'
import assert from 'node:assert/strict'
import {analyze,dateKey,indiaDate} from '../lib/spending.mjs'

test('IST day boundary and rolling periods include leap day and partition totals',()=>{
  assert.equal(dateKey(indiaDate('2024-02-28T18:30:00Z')),'2024-02-29')
  const rows=['2023-02-28','2024-01-31','2024-02-01','2024-02-29','2024-03-01'].map(day=>({day,paise:101,category:'Travel'}))
  for(const [period,count,amount] of [['Weekly',7,101],['Monthly',5,202],['Yearly',12,303]]){
    const result=analyze(rows,new Date('2024-02-29'),period)
    assert.equal(result.spent,amount)
    assert.equal(result.bars.length,count)
    assert.equal(result.bars.reduce((s,b)=>s+b.amount,0),amount)
    assert.equal(result.parts[0][1],amount)
  }
})

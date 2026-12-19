import {test} from 'node:test'
import assert from 'node:assert/strict'
import {periods,highlights} from '../lib/wrapped.mjs'
test('Wrapped separates calendar years and combines daily and category totals in paise',()=>{
 const rows=['2026-01-02','2026-01-02','2026-03-01','2025-12-31'].map((day,i)=>({day,category:i===1?'Bus':'Food',paise:[150,201,300,500][i],name:'Tea'}))
 assert.deepEqual(periods(rows),['2026-03','2026-01','2026','2025-12','2025'])
 const slides=highlights(rows,'2026')
 assert.equal(slides[0].value,'₹6.51')
 assert.deepEqual(slides[1].bars[0],['Food',450])
 assert.match(slides[2].note,/3.51/)
 assert.equal(slides[3].value,'₹3')
 assert.equal(slides[4].value,'₹2.17')
 assert.equal(highlights(rows,'2026-01')[0].value,'₹3.51')
 assert.deepEqual(highlights([],'2026'),[])
})

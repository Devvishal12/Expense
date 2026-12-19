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

import {classify} from '../lib/intent.mjs'
test('spending intent model identifies common English and Hindi requests',()=>{
  for(const [question,intent] of [
    ['Maine kitna kharch kiya?', 'total'],['Budget kitna bacha hai?', 'balance'],
    ['Where did I spend most?', 'top'],['How can I save?', 'save'],
    ['Summarize my spending and suggest one practical step.', 'summary'],
    ['कितना खर्च हुआ?', 'total'],['show my average per expense','average'],
    ['Who is the president?', 'unknown']
  ])assert.equal(classify(question),intent,question)
})

import {generateTips} from '../scripts/gemini-tips.mjs'
test('Gemini receives fixed design prompts only and the API key stays in the header',async()=>{
  assert.equal(await generateTips(null),null)
  const sample=Object.fromEntries(['start','rising','steady','over','saving'].map(k=>[k,{en:'Review spending.',hi:'Kharcha dekho.'}]))
  const result=await generateTips('fake-secret',async(url,init)=>{
    assert.equal(init.headers['x-goog-api-key'],'fake-secret')
    assert.doesNotMatch(url+init.body,/fake-secret|createdBy|@|userId/)
    return Response.json({candidates:[{content:{parts:[{text:JSON.stringify(sample)}]}}]})
  })
  assert.deepEqual(result,sample)
  await assert.rejects(generateTips('fake',async()=>new Response(null,{status:403})),/403/)
})

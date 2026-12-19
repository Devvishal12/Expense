import {analyze, dateKey, indiaDate, money, shift, total} from './spending.mjs'

export async function allowQuestion(db,userId){
  if(!userId) throw new Error('Sign in required')
  const result=await db.query(`INSERT INTO assistant_usage AS q (owner_id,usage_day,requests)
    VALUES ($1,(now() AT TIME ZONE 'Asia/Kolkata')::date,1)
    ON CONFLICT (owner_id) DO UPDATE SET usage_day=excluded.usage_day,
    requests=CASE WHEN q.usage_day=excluded.usage_day THEN q.requests+1 ELSE 1 END
    WHERE q.usage_day<>excluded.usage_day OR q.requests<20 RETURNING requests`,[userId])
  return result.rows.length>0
}

export function factsFor(budgets,expenses,period,day,question){
  const rows=expenses.map(e=>({category:e.category,paise:Math.round(Number(e.amount)*100),day:dateKey(indiaDate(e.createdAt))}))
  const view=analyze(rows,new Date(day),period)
  const limit=budgets.reduce((sum,b)=>sum+Math.round(Number(b.amount)*100),0)
  const names=[...new Set([...view.parts.map(([name])=>name),...budgets.map(b=>b.name)])]
  let prompt=question
  const tokens=names.map((name,i)=>({name,code:'B'+(i+1)}))
  const requested=new Set()
  for(const {name,code} of [...tokens].sort((a,b)=>b.name.length-a.name.length)){
    if(!name.trim())continue
    const pattern=new RegExp('(?<![\\p{L}\\p{N}])'+name.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(?![\\p{L}\\p{N}])','giu')
    prompt=prompt.replace(pattern,()=>{requested.add(code);return code})
  }
  const byBudget=new Map(view.parts)
  const selected=tokens.filter(({code},i)=>i<8||requested.has(code)).slice(0,16)
  const facts={
    period,from:view.bars[0].day,to:dateKey(shift(new Date(view.bars.at(-1).end),-1)),
    expenses:view.items.length,spent:money(view.spent),previous:money(view.previous),
    averagePerExpense:view.items.length?money(Math.round(view.spent/view.items.length)):null,
    allTime:{limit:money(limit),spent:money(total(rows)),remaining:money(limit-total(rows))},
    spendingByBudget:selected.map(({name,code})=>[code,money(byBudget.get(name)??0)]),
    periods:view.bars.map(b=>[b.day,money(b.amount)])
  }
  const restore=text=>text.replace(/\bB([1-9]\d*)\b/g,(match,i)=>tokens[Number(i)-1]?.name??match)
  const summary='You spent '+facts.spent+' across '+facts.expenses+' expenses, compared with '+facts.previous+' in the previous period.'+
    (view.parts.length?' Your largest budget category was '+view.parts[0][0]+' at '+money(view.parts[0][1])+'.':'')
  return {prompt,facts,restore,summary}
}

export function localAnswer({facts:f,prompt:q,summary,restore}){
  const hindi=/kitna|kitne|kharch|bach|maine|mera|[\u0900-\u097f]/i.test(q)
  const named=f.spendingByBudget.find(([key])=>q.split(/\W+/).includes(key))
  const top=f.spendingByBudget[0]
  if(named)return restore(named[0])+(hindi?' par kharch: ':' spending: ')+named[1]
  if(/remain|balance|bach[ai]|बाकी|बचा/i.test(q))return (hindi?'Sabhi budgets ka balance: ':'All-time budget balance: ')+f.allTime.remaining
  if(/save|saving|bachat|बचत/i.test(q) && top && f.expenses)return (hindi?'Sabse pehle is budget ke expenses check karo: ':'Review your largest spending category first: ')+restore(top[0])+' ('+top[1]+').'
  if(/most|highest|zyada|ज्यादा/i.test(q) && top && f.expenses)return (hindi?'Sabse zyada kharch: ':'Top budget: ')+restore(top[0])+' · '+top[1]
  if(/average|avg|औसत/i.test(q)&&f.expenses)return 'Average per expense: '+f.averagePerExpense
  if(hindi)return f.from+' – '+f.to+' mein '+f.expenses+' entries ka total kharch '+f.spent+' hai.'
  return summary
}

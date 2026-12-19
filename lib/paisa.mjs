export function category(s){
 return [/food|coffee|chai|lunch|dinner|breakfast|swiggy|zomato|grocery|pizza/i,/bill|rent|wifi|electric|recharge/i,/travel|uber|taxi|flight|hotel|bus|stay|train/i].reduce((c,re,i)=>re.test(s)?['Food','Bills','Travel'][i]:c,'Other')
}
export const cash=p=>'₹'+(p/100).toLocaleString('en-IN',{maximumFractionDigits:2})
export function parseExpense(text){
 const [base,people]=text.trim().split(/\s+split with\s+/i)
 const match=base.match(/(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d{1,2})?)(?![.\d])/i)
 const cost=Math.round(Number(match?.[1].replaceAll(',',''))*100)
 const name=base.replace(match?.[0],' ').trim()
 if(!name||!cost||!Number.isSafeInteger(cost)||cost>999999999999||/\d/.test(name))return null
 const names=[...new Set((people||'').split(/,|\band\b|&/i).map(s=>s.trim()).filter(Boolean))]
 const count=names.length+1
 return {name,cost,names,category:category(name),each:Math.floor(cost/count),extra:cost%count}
}
export const today=(date=Date.now())=>new Date(+new Date(date)+19800000).toISOString().slice(0,10)
export function streak(items){
 const days=new Set(items.map(r=>today(r.date)))
 let i=0
 while(days.has(today(Date.now()-86400000*i)))i++
 return i
}
export const total=rows=>rows.reduce((sum,r)=>sum+r.cost,0)
export function reply(q,data,limits,selected){
 const group=data.groups.find(g=>(' '+q.toLowerCase().replace(/[?!.,]/g,' ')+' ').includes(' '+g.name.toLowerCase()+' '))||data.groups.find(g=>g.id===selected)
 const all=group?group.items:data.records.filter(r=>r.mode===1&&r.payer==='You')
 const limit=group?limits[group.id]:data.limits.reduce((a,b)=>a+b,0)
 const available=limit-total(all)
 const price=Math.round(Number(q.replaceAll(',','').match(/\d+(?:\.\d+)?/)?.[0])*100)
 if(/afford|safe to spend|can i buy/i.test(q)){
 if(!limit)return 'Set a budget first to estimate how much is left.'
 if(!price)return cash(available)+' left across the selected budgets. Include a price to check a purchase.'
 return (available>=price?'Yes, '+cash(available-price)+' would remain.':'That would put you '+cash(price-available)+' over budget.')+' Based on recorded spending, excluding future bills.'
 }
 let rows=all
 if(/week/i.test(q))rows=all.filter(r=>today(r.date)>=today(Date.now()-6*86400000)&&today(r.date)<=today())
 else if(/month/i.test(q))rows=all.filter(r=>today(r.date).slice(0,7)===today().slice(0,7))
 if(/today/i.test(q))rows=rows.filter(r=>today(r.date)===today())
 if(/yesterday/i.test(q))rows=rows.filter(r=>today(r.date)===today(Date.now()-86400000))
 if(/largest expense|most expensive|biggest purchase/i.test(q)&&rows.length){
 const top=rows.reduce((a,b)=>a.cost>b.cost?a:b)
 return top.name+' · '+cash(top.cost)+' on '+today(top.date)+'.'
 }
 if(/remaining|left|balance/i.test(q))return limit?cash(available)+' remaining from '+cash(limit)+' after '+cash(total(all))+' in recorded expenses.':'Set a spending limit to see a remaining balance.'
 if(group){
 const person=rows.find(r=>(' '+q.toLowerCase().replace(/[?!.,]/g,' ')+' ').includes(' '+r.payer.toLowerCase()+' '))?.payer
 if(person) return person+' paid '+cash(total(rows.filter(r=>r.payer===person)))+' in '+group.name+'.'
 }
 const cat=category(q)
 if(cat!=='Other')rows=rows.filter(r=>category(r.name+' '+(group?'':data.labels[r.cat]))===cat)
 const totals=new Map()
 for(const r of rows){
 const key=group?r.payer:data.labels[r.cat]
 totals.set(key,(totals.get(key)||0)+r.cost)
 }
 const best=[...totals].sort((a,b)=>b[1]-a[1])[0]
 if(!best)return 'No matching spending found in '+(group?.name||'Personal')+'.'
 return (group?.name||'Personal')+' · '+cash(total(rows))+' across '+rows.length+' entries. '+best[0]+(group?' paid the most':' was the largest category')+' ('+cash(best[1])+'). '+(limit?'Overall budget balance '+cash(available)+'. ':'')+(/cut|save|reduce/i.test(q)?'Cutting this spend by 10% would save '+cash(Math.round(total(rows)/10))+'.':'')
}

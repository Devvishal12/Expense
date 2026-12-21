import {dateKey,indiaDate,money,shift,monthStart} from './spending.mjs'
import {reminderDates} from './website-alerts.mjs'

const normalize=value=>String(value??'').normalize('NFKC').toLowerCase()
 .replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()
const includes=(text,term)=>!!term&&(' '+text+' ').includes(' '+term+' ')
const paymentAliases=[
 ['cash',/\b(?:cash|nakad|nag(ad|di))\b|कैश|केसेस|नकद/iu,/cash|नकद|कैश/u],
 ['upi',/\bupi\b|यूपीआई/u,/upi|यूपीआई/u],
 ['card',/\b(?:card|credit card|debit card)\b|कार्ड/u,/card|कार्ड/u],
]
const categoryAliases=[
 ['petrol',/\b(?:petrol|fuel|diesel)\b|पेट्रोल|डीज़ल|डीजल/u,/petrol|fuel|diesel|पेट्रोल|डीजल|डीज़ल/u],
 ['food',/\b(?:food|groceries|khana)\b|खाना|खाने|किराना/u,/food|grocer|khana|dinner|lunch|breakfast|chai|coffee|pizza|खाना|खाने|किराना|चाय/u],
 ['travel',/\b(?:travel|transport|safar)\b|सफ़र|यात्रा/u,/travel|transport|train|uber|taxi|cab|bus|petrol|fuel|यात्रा|पेट्रोल/u],
]
export function spendingQuestion(q){
 return /\b(?:spent|spend|spending|expenses?|transactions?|budget|balance|remaining|kharch\w*|kharcha|bach[ae]?|summary|report|afford|cut|save|goal|reminders?|notes?)\b|how much.*\b(?:pay|paid)\b|कितने रुपए|कितने रुपये|खर्च|बजट|बाकी|बचा|लक्ष्य|रिमाइंडर|याद दिला|नोट/u.test(normalize(q))
  && !/^(?:add|delete|restore|edit|change|create|update|save|हटाओ|जोड़ो|बदलो)\s/u.test(normalize(q))
}
const sum=rows=>rows.reduce((amount,row)=>amount+Number(row.cost||0),0)

export function answerPaisa(question,data,settings={},scope=0,now=Date.now()){
 const q=normalize(question)
 if(!spendingQuestion(q))return null
 const hi=/[\u0900-\u097f]|\b(?:aaj|kal|kitn[aei]|kharch\w*|maine|mera|bacha|dikhao)\b/u.test(q)
 const say=(en,hindi)=>hi?hindi:en
 const groups=data.groups??[]
 const personal=/\bpersonal\b|पर्सनल|निजी/u.test(q)
 const namedGroup=/\bgroups?\b|ग्रुप/u.test(q)
  ?[...groups].sort((a,b)=>b.name.length-a.name.length).find(g=>includes(q,normalize(g.name)))
  :null
 const group=personal?null:namedGroup??groups.find(g=>g.id===scope)
 if(!group&&!personal&&/\b(?:group|groups)\b|ग्रुप/u.test(q)){
  if(groups.length&&/\b(?:most|top|compare|list)\b|सबसे|तुलना/u.test(q))
   return say('Group totals: ','ग्रुप का कुल खर्च: ')+[...groups].sort((a,b)=>sum(b.items)-sum(a.items)).map(g=>g.name+' '+money(sum(g.items))).join(' · ')
  return groups.length?say('Which group? '+groups.map(g=>g.name).join(', '),'कौन-सा ग्रुप? '+groups.map(g=>g.name).join(', ')):say('You have no groups.','आपका कोई ग्रुप नहीं है।')
 }
 if(/\b(?:goal|goals)\b|लक्ष्य/u.test(q)){
  const goal=settings.goal
  return goal?goal.name+' · '+money(goal.saved)+' / '+money(goal.amount)+say(' saved. ',' जमा हैं। ')+money(Math.max(0,goal.amount-goal.saved))+say(' left.',' बाकी हैं।'):say('You have no savings goal yet.','अभी कोई savings goal सेट नहीं है।')
 }
 if(/\b(?:reminders?)\b|रिमाइंडर|याद दिला/u.test(q)){
  const reminders=(settings.automation?.reminders??[]).filter(row=>row.enabled!==false)
  const current=dateKey(indiaDate(now))
  const due=reminders.filter(row=>reminderDates(row,current).due)
  return say('Recurring reminders: ','Recurring reminders: ')+reminders.length+say(' · Due: ',' · बाकी: ')+(due.map(row=>row.label).join(', ')||say('none','कोई नहीं'))
 }
 if(/\bnotes?\b|नोट/u.test(q)){
  const notes=settings.notes??[]
  return notes.length?say('Money notes: ','Money notes: ')+notes.slice(0,8).map(row=>row.title).join(', '):say('You have no money notes.','अभी कोई money note नहीं है।')
 }
 const all=group?group.items:(data.records??[]).filter(r=>r.mode===1&&r.payer==='You')
 const labels=data.labels??[]
 const label=row=>labels[row.cat]??'Other'
 const labelOf=row=>group?row.payer:label(row)
 const matchingLabel=[...labels].sort((a,b)=>b.length-a.length).find(name=>!group&&includes(q,normalize(name)))
 const wallet=[...new Set(all.map(r=>r.wallet).filter(Boolean))].find(name=>!group&&includes(q,normalize(name)))
 const person=group?[...new Set(all.map(r=>r.payer).filter(Boolean))].find(name=>includes(q,normalize(name))):null
 const merchant=all.map(row=>row.name).filter(Boolean).sort((a,b)=>b.length-a.length).find(name=>includes(q,normalize(name)))
 const payment=paymentAliases.find(([,pattern])=>pattern.test(q))
 const alias=categoryAliases.find(([,pattern])=>pattern.test(q))
 if(group&&payment)return say('Shared entries do not record a payment method. Ask about personal spending instead.','ग्रुप में payment method दर्ज नहीं है। Personal खर्च के बारे में पूछो।')
 const scoped=(matchingLabel||wallet||person||merchant||alias||payment)?all.filter(row=>{
  if(matchingLabel&&label(row)!==matchingLabel)return false
  if((wallet||payment)&&row.walletRecorded===false)return false
  if(wallet&&row.wallet!==wallet)return false
  if(person&&row.payer!==person)return false
  if(merchant&&normalize(row.name)!==normalize(merchant))return false
  if(payment&&!payment[2].test(normalize(row.wallet)))return false
  return !alias||!!matchingLabel||alias[2].test(normalize(row.name+' '+label(row)))
 }):all
 const anchor=indiaDate(now)
 const dateInput=question.match(/\b20\d{2}-\d{2}-\d{2}\b/u)?.[0]
 const exactDate=dateInput&&Number.isFinite(Date.parse(dateInput))&&dateKey(new Date(dateInput))===dateInput?new Date(dateInput):null
 let start=null,end=shift(anchor,1),description=say('All recorded spending','अब तक का खर्च')
 if(exactDate){
  start=exactDate;end=shift(start,1);description=dateInput
 }else if(/\byesterday\b|\bkal\b|कल/u.test(q)){
  start=shift(anchor,-1);end=anchor;description=say('Yesterday','कल')
 }else if(/\btoday\b|\baaj\b|आज/u.test(q)){
  start=anchor;description=say('Today','आज')
 }else if(/\b(?:last|previous) month\b|पिछले महीने|pichle mahine/u.test(q)){
  end=monthStart(anchor);start=shift(end,0,-1);description=say('Last month','पिछले महीने')
 }else if(/\bmonth\b|महीन|mahine/u.test(q)){
  start=monthStart(anchor);description=say('This month','इस महीने')
 }else if(/\bweek\b|सप्ताह|हफ्त|hafte|सात दिन/u.test(q)){
  const last=/last week|previous week|पिछले हफ्ते|pichle hafte/u.test(q)
  start=shift(anchor,last?-13:-6)
  if(last)end=shift(anchor,-6)
  description=last?say('Previous seven days','उससे पिछले सात दिन'):say('Last seven days','पिछले सात दिन')
 }else if(/\byear\b|साल/u.test(q)){
  const last=/last year|previous year|पिछले साल/u.test(q)
  start=new Date(Date.UTC(anchor.getUTCFullYear()-(last?1:0),0,1))
  if(last) end=new Date(Date.UTC(anchor.getUTCFullYear(),0,1))
  description=last?say('Last year','पिछले साल'):say('This year','इस साल')
 }
 const rows=start?scoped.filter(row=>{
  const day=row.date
  if(typeof day!=='string')return false
  const parsed=/^\d{4}-\d{2}-\d{2}$/.test(day)?day:(Number.isFinite(Date.parse(day))?dateKey(indiaDate(day)):'')
  return parsed>=dateKey(start)&&parsed<dateKey(end)
 }):scoped
 const limit=group?settings.limits?.[group.id]:matchingLabel?labels.reduce((n,name,i)=>n+(name===matchingLabel?(data.limits?.[i]??0):0),0):(data.limits??[]).reduce((a,b)=>a+b,0)
 const budgetSpent=matchingLabel?sum(all.filter(row=>label(row)===matchingLabel)):sum(all)
 const spent=sum(rows)
 const prefix=[group?.name??say('Personal','पर्सनल'),description,matchingLabel,wallet??person??payment?.[0]??(matchingLabel?null:alias?.[0]),merchant].filter(Boolean).join(' · ')
 if(/afford|safe to spend|can i buy/u.test(q)){
  const price=Math.round(Number(question.replaceAll(',','').match(/\d+(?:\.\d+)?/)?.[0])*100)
  if(!limit)return say('Set a budget first to estimate how much is left.','पहले बजट सेट करो।')
  const available=limit-budgetSpent
  if(!price)return money(available)+say(' available. Include a purchase price to check.',' बाकी हैं। खरीद की कीमत भी बताओ।')
  return available>=price?say('Yes, ','हाँ, ')+money(available-price)+say(' would remain.',' बचेंगे।'):money(price-available)+say(' over budget after that purchase.',' बजट से ज़्यादा होगा।')
 }
 if(/\b(?:remaining|balance|left|bach[ae]?)\b|बाकी|बचा/u.test(q)){
  if((payment||wallet)&&!/\bbudget\b|बजट/u.test(q))
   return say('I can total recorded spending by payment method. Ask for budget remaining to check your spending limit.','मैं payment method के हिसाब से दर्ज खर्च बता सकती हूँ। बची limit के लिए बजट का balance पूछो।')
  return limit?prefix+' · '+money(limit-budgetSpent)+say(' remaining out of ',' बाकी, कुल ')+money(limit):say('That budget has no limit set.','इस बजट की limit सेट नहीं है।')
 }
 if(/\b(?:budget limit|total budget|kitna budget|budget kitn[aei]|how much.*budget)\b|कुल बजट|बजट कितना/u.test(q))
  return prefix+' · '+(limit?money(limit):say('No limit set.','कोई limit सेट नहीं है।'))
 const breakdown=[...rows.reduce((result,row)=>result.set(labelOf(row),(result.get(labelOf(row))??0)+row.cost),new Map())].sort((a,b)=>b[1]-a[1])
 if(/\b(?:largest expense|biggest purchase|most expensive)\b/u.test(q)&&rows.length){
  const row=rows.reduce((a,b)=>a.cost>=b.cost?a:b)
  return prefix+' · '+row.name+' · '+money(row.cost)
 }
 if(/\b(?:average|avg|ausat)\b|औसत/u.test(q))return prefix+say(' · Average: ',' · औसत: ')+money(rows.length?Math.round(spent/rows.length):0)
 if(/how many|transaction count|kitni entries|कितनी एंट्री|कितने खर्च/u.test(q))return prefix+' · '+rows.length+say(' entries.',' entries।')
 const result=prefix+' · '+money(spent)+say(' across ',' का खर्च · ')+rows.length+say(' entries.',' entries।')
 if((wallet||payment)&&all.some(row=>row.walletRecorded===false)){
  return result+say(' Entries without a recorded payment method are excluded.',' जिन entries में payment method दर्ज नहीं है, वे शामिल नहीं हैं।')
 }
 if(!rows.length)return result
 if(/\b(?:cut|save|reduce)\b|बचत/u.test(q))
  return result+say(' A 10% cut would save ',' 10% कम करने पर बचेंगे ')+money(Math.round(spent/10))+'.'
 if(/\b(?:where|breakdown|categories|category|kis|kaha|kahan|top|report|summary)\b|किस|किन|चीज|कहाँ|सबसे|सारांश/u.test(q))
  return result+' '+breakdown.slice(0,6).map(([name,value])=>name+' '+money(value)).join(' · ')
 return result
}

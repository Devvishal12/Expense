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
const changes=/^(?:add|delete|restore|edit|change|create|update|save|हटाओ|जोड़ो|बदलो)\s/u
const detailQuestion=/\b(?:what did i spend|what was (?:that|it) spent|what did i buy|which (?:items?|transactions?|entries|entities)|(?:entries|entities) (?:in detail|mein kya|me kya|kya kya)|list (?:my |the )?(?:expenses|transactions)|kis (?:cheez|chiz)|kin (?:cheezo|chizo))\b|किस (?:चीज|सेज|में)|किसमें खर्च|किन (?:चीज|खर्च)|कौन से खर्च|खर्चों की लिस्ट|(?:एंट्री(?:ज़|ज)?|एंटिटीज़?|एंटिटीज|प्रविष्टियों) (?:में |मे )?क्या|क्या क्या (?:खर्च|एंट्री)/u
const breakdownQuestion=/\b(?:breakdown|category wise|which categories|where did)\b|किस कैटेगरी|श्रेणीवार|कहाँ खर्च/u
const nonExpense=/\b(?:goals?|notes?|reminders?)\b|लक्ष्य|नोट|रिमाइंडर/u
const referential=/^(?:and|aur|और)\b|^और(?: |$)|\b(?:that money|those expenses|it on|un paiso|woh rupaye)\b|वो रुपये|वह रकम|वे रुपये|उन रुपयों|उसी खर्च/u

export function ledgerQuestion(question,previous=''){
 const q=normalize(question)
 if(changes.test(q))return null
 const previousFeature=readFeature(previous)
 if(['groups','members'].includes(previousFeature)&&/^(?:और |aur |and )?(?:कौन कौन|कोन कोन|who are (?:they|the members))(?: |$)/iu.test(q))
  return {question:'उस ग्रुप में कौन कौन है',detail:false,breakdown:false}
 if(previousFeature==='members'&&!spendingQuestion(question)&&q&&q.split(' ').length<=4)
  return {question:q+' group members',detail:false,breakdown:false}
 const entryCount=/how many (?:entries|entities|transactions)|kitn[ei] (?:entries|entities)|कितने (?:एंट्री|एंटिटी|entities|entries|खर्च)|कितनी (?:एंट्री|प्रविष्टि)|(?:कुल|total) (?:तीन|three|\d+) (?:entries|entities|एंट्री)/iu.test(q)
 const entryMention=/\b(?:entries|entities)\b|एंट्री|एंटिटीज|प्रविष्टि/u.test(q)
 const detail=detailQuestion.test(q)||entryMention&&/क्या|kya|what|show|dikhao/u.test(q)
 const breakdown=breakdownQuestion.test(q)
 const explicitDate=/\b(?:today|yesterday|aaj|kal|week|month|year)\b|आज|कल|हफ्त|सप्ताह|महीन|साल|\d{4}-\d{2}-\d{2}/iu.test(question)
 const followUp=!explicitDate&&(detail||breakdown||entryCount)&&(referential.test(q)||entryMention||!spendingQuestion(question))
 if(followUp&&spendingQuestion(previous)&&!readFeature(previous)&&!nonExpense.test(normalize(previous))){
  return {question:previous,detail,breakdown:true,entryCount}
 }
 if(followUp&&referential.test(q))return {question,missingContext:true}
 if(spendingQuestion(question)||detail||breakdown||entryCount)return {question,detail,breakdown,entryCount}
 return null
}

export function readFeature(question){
 const q=normalize(question).replace(/ग्रूप/gu,'ग्रुप')
 if(changes.test(q))return null
 if(/\b(?:recycle bin|deleted expenses|deleted transactions|trash)\b|डिलीट हुए खर्च|हटाए गए खर्च|रीसायकल/u.test(q))return 'trash'
 if(/\b(?:invoice|invoices)\b|इनवॉइस|चालान/u.test(q))return 'invoices'
 if(/\b(?:members|member list|who is in|who s in)\b|(?:group|ग्रुप) (?:में|मे) (?:कौन|कोन)|(?:group|ग्रुप) के सदस्य|सदस्य/u.test(q))return 'members'
 if(/\b(?:group names?|which groups|list (?:my )?groups|name of (?:my|the|that) group|what (?:is|s) my group called)\b|(?:group|ग्रुप) का नाम|कौन से ग्रुप|मेरे ग्रुप दिखाओ/u.test(q))return 'groups'
 if(/\b(?:who owes|owe whom|how much .* owe|recorded (?:splits?|settlements?)|(?:show|list|which|view) .*\b(?:splits?|settlements?))\b|किसको कितना देना|किसे कितने देने|दर्ज हिस्से|सेटलमेंट दिखाओ/u.test(q))return 'splits'
 if(/\b(?:budget alerts?|spending alerts?)\b|बजट अलर्ट/u.test(q))return 'alerts'
 if(/\b(?:wallets?|accounts?|books|income|transfers?)\b|वॉलेट|अकाउंट|आमदनी|आय|ट्रांसफर/u.test(q)&&!/\b(?:spent|spending|expense|kharch)\w*\b|खर्च/u.test(q))return 'accounts'
 return null
}

export function spendingQuestion(q){
 return !!readFeature(q)||(/\b(?:spent|spend|spending|expenses?|transactions?|budget|balance|remaining|kharch\w*|kharcha|bach[ae]?|summary|report|afford|cut|save|goal|reminders?|notes?)\b|how much.*\b(?:pay|paid)\b|कितने रुपए|कितने रुपये|खर्च|बजट|बाकी|बचा|लक्ष्य|रिमाइंडर|याद दिला|नोट/u.test(normalize(q))
  && !changes.test(normalize(q)))
}
const normalizeGroupName=value=>normalize(value)
 .replace(/गोवा|गोआ/gu,'goa')
 .replace(/(^| )कार(?= |$)/gu,'$1car')
 .replace(/ग्रूप/gu,'ग्रुप')

export function findPaisaGroup(groups,question,scope=0){
 const q=normalizeGroupName(question)
 const feature=readFeature(question)
 if(/\bgroups?\b|ग्रुप/u.test(q)||feature==='members'||feature==='splits'){
  const exact=[...groups].sort((a,b)=>b.name.length-a.name.length).find(g=>includes(q,normalizeGroupName(g.name)))
  if(exact)return exact
  // A short spoken name such as Goa can refer to Goa Trip when it is unique.
  const partial=groups.filter(g=>{
   const first=normalizeGroupName(g.name).split(' ')[0]
   return first.length>=3&&includes(q,first)
  })
  if(partial.length===1)return partial[0]
 }
 return groups.find(g=>g.id===scope)
}
const sum=rows=>rows.reduce((amount,row)=>amount+Number(row.cost||0),0)

export function answerPaisa(question,data,settings={},scope=0,now=Date.now(),previous=''){
 const intent=ledgerQuestion(question,previous)
 if(!intent)return null
 if(intent.missingContext)return /[\u0900-\u097f]/u.test(question)?'किस दिन या किस खर्च की बात कर रहे हो?':'Which day or expenses do you mean?'
 const q=normalize(intent.question)
 const hi=/[\u0900-\u097f]|\b(?:aaj|kal|kitn[aei]|kharch\w*|maine|mera|bacha|dikhao)\b/u.test(normalize(question))
 const say=(en,hindi)=>hi?hindi:en
 const groups=data.groups??[]
 const personal=/\bpersonal\b|पर्सनल|निजी/u.test(q)
 const group=personal?null:findPaisaGroup(groups,intent.question,scope)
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
  const note=notes.find(row=>includes(q,normalize(row.title)))
  if(note)return note.title+' · '+note.body.slice(0,650)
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
 const dateInput=intent.question.match(/\b20\d{2}-\d{2}-\d{2}\b/u)?.[0]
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
 if(intent.entryCount&&!intent.detail||/how many|transaction count|kitni entries|कितनी एंट्री|कितने खर्च/u.test(q)&&!intent.detail)return prefix+' · '+rows.length+say(rows.length===1?' entry.':' entries.',' खर्च।')
 const result=prefix+' · '+money(spent)+say(' across ',' का खर्च · ')+rows.length+say(rows.length===1?' entry.':' entries.',' खर्च।')
 if((wallet||payment)&&all.some(row=>row.walletRecorded===false)){
  return result+say(' Entries without a recorded payment method are excluded.',' जिन entries में payment method दर्ज नहीं है, वे शामिल नहीं हैं।')
 }
 if(!rows.length)return result
 if(intent.detail){
  const entries=rows.slice(0,8).map(row=>row.name+' '+money(row.cost)).join(' · ')
  const remaining=rows.length-8
  const more=remaining>0?say(' · '+remaining+' more in Transactions.',' · '+remaining+' और entries Transactions में।'):''
  return result+' '+breakdown.slice(0,6).map(([name,value])=>name+' '+money(value)).join(' · ')+'. '+entries+more
 }
 if(/\b(?:cut|save|reduce)\b|बचत/u.test(q))
  return result+say(' A 10% cut would save ',' 10% कम करने पर बचेंगे ')+money(Math.round(spent/10))+'.'
 if(intent.breakdown||/\b(?:where|breakdown|categories|category|kis|kaha|kahan|top|report|summary)\b|किस|किन|चीज|कहाँ|सबसे|सारांश/u.test(q))
  return result+' '+breakdown.slice(0,6).map(([name,value])=>name+' '+money(value)).join(' · ')
 return result
}

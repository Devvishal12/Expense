import {snapshot} from './cloud.mjs'
import {circles,ledger} from './ledger.mjs'
import {answerPaisa,ledgerQuestion,readFeature,findPaisaGroup} from './paisa-questions.mjs'
import {dateKey,indiaDate,money} from './spending.mjs'
import {websiteAlerts,emptyAutomation} from './website-alerts.mjs'

const amount=value=>money(Math.round(Number(value)*100))
const names=rows=>rows.slice(0,8).join(' · ')+(rows.length>8?' · +'+(rows.length-8)+' more':'')
const scopeError='This group is no longer available.'

export async function ledgerAnswer(db,owner,question,scope=0,previous=''){
 if(!owner)throw Error('Sign in required')
 const intent=ledgerQuestion(question,previous)
 if(!intent)return null
 const [{state},{rows:[settings]}]=await Promise.all([
  snapshot(db,owner),
  db.query(`SELECT
    (SELECT payload FROM website_paisa WHERE owner_id=$1) AS personal,
    (SELECT jsonb_object_agg(c.id,p.payload->'limits'->(c.id::text))
       FROM circle_members m JOIN circles c ON c.id=m.circle_id
       JOIN website_paisa p ON p.owner_id=c.owner_id
       WHERE m.member_id=$1) AS limits`,[owner])
 ])
 if(scope&&!state.groups.some(group=>group.id===scope))return scopeError
 const personal={...settings?.personal,limits:settings?.limits}
 const feature=readFeature(intent.question)
 if(feature)return readAnswer(db,owner,intent.question,scope,state,personal,feature,previous)
 return answerPaisa(question,state,personal,scope,Date.now(),previous)
}

async function readAnswer(db,owner,question,scope,state,settings,feature,previous){
 const hi=/[\u0900-\u097f]|\b(?:mera|maine|batao|kitn[aei]|kaun)\b/i.test(question)
 const say=(en,hindi)=>hi?hindi:en
 const account=ledger(db,owner)
 const groups=circles(db,owner)
 const createdByMe=q=>/\b(?:i (?:made|created)|maine .*banaya)\b|मैंने.*बनाया|मेरे बनाए/iu.test(q)
 if(feature==='groups'){
  const titles=createdByMe(question)?(await groups.list()).filter(group=>group.creator).map(group=>group.title):state.groups.map(group=>group.name)
  return titles.length?say('Your groups: ','आपके ग्रुप: ')+names(titles):say('No matching groups.','ऐसा कोई ग्रुप नहीं मिला।')
 }
 if(feature==='members'||feature==='splits'){
  const referring=/उस (?:ग्रुप|group)|मेरे (?:ग्रुप|group)|\b(?:that|my) group\b/i.test(question)
  const authored=referring&&createdByMe(previous)?(await groups.list()).filter(group=>group.creator):[]
  const group=findPaisaGroup(state.groups,question,scope)??
   (referring?findPaisaGroup(state.groups,previous)??(authored.length===1?state.groups.find(g=>g.id===authored[0].id):null)??(state.groups.length===1?state.groups[0]:null):null)
  if(!group)return state.groups.length?say('Which group? ','कौन-सा ग्रुप? ')+names(state.groups.map(g=>g.name)):say('You have no groups.','आपका कोई ग्रुप नहीं है।')
  if(feature==='members'){
   const members=await groups.members(group.id)
   return group.name+say(' has ',' में ')+members.length+say(' members. ',' सदस्य हैं। ')+(names(members.map(m=>m.nickname))||scopeError)
  }
  const records=await groups.feed(group.id)
  const splits=records.filter(row=>row.review?.paidBy?.length&&row.review?.splits?.length)
  if(!splits.length)return group.name+say(' has no recorded splits.',' में कोई split दर्ज नहीं है।')
  if(/who owes|owe whom|किसको कितना देना|किसे कितने देने/i.test(question)){
   const net=new Map()
   for(const {review} of splits){
    for(const row of review.paidBy)net.set(row.member,(net.get(row.member)??0)+Math.round(Number(row.amount)*100))
    for(const row of review.splits)net.set(row.member,(net.get(row.member)??0)-Math.round(Number(row.owes)*100))
   }
   const balances=[...net].filter(([,value])=>value!==0).map(([member,value])=>member+' '+(value<0?say('owes ','को देना है '):say('to receive ','को मिलना है '))+money(Math.abs(value)))
   return group.name+' · '+(names(balances)||say('Recorded splits are settled.','दर्ज splits का balance शून्य है।'))+
    say(' Based on recorded splits and settlements.',' यह दर्ज splits और settlements का हिसाब है।')
  }
  return group.name+' · '+names(splits.map(({purpose,review})=>purpose+' ('+review.splits.map(row=>row.member+' '+amount(row.owes)).join(', ')+')'))
 }
 if(feature==='trash'){
  const onlyGroup=/\bgroup\b|ग्रुप/i.test(question)||scope>0
  const onlyPersonal=/\bpersonal\b|पर्सनल|निजी/i.test(question)
  const [mine,shared]=await Promise.all([onlyGroup&&!onlyPersonal?[]:account.personalBin(),onlyPersonal?[]:groups.undoOptions()])
  const records=[...mine,...shared.filter(row=>!scope||row.id===scope)].sort((a,b)=>b.deleted.localeCompare(a.deleted))
  return records.length?say('Deleted in the last 30 days: ','पिछले 30 दिनों में हटाए गए खर्च: ')+names(records.map(row=>row.purpose+' · '+row.title+' · '+amount(row.amount))):say('No expenses in your recycle bin.','आपके recycle bin में कोई खर्च नहीं है।')
 }
 if(feature==='invoices'){
  const {rows:[entry]}=await db.query('SELECT count(*)::int AS total FROM invoice_links WHERE owner_id=$1 AND expires>now()',[owner])
  return say('Your active invoice links: ','आपके active invoice links: ')+entry.total
 }
 if(feature==='alerts'){
  const automation=settings.automation??emptyAutomation
  const alerts=websiteAlerts(automation,await account.budgets(),dateKey(indiaDate(Date.now()))).limits
  if(!automation.threshold)return say('Budget alerts are off.','Budget alerts बंद हैं।')
  return say('Budget alert threshold: ','Budget alert limit: ')+automation.threshold+'% · '+(names(alerts.map(alert=>alert.label+' '+alert.percent+'%'))||say('No budget has reached the threshold.','कोई बजट alert limit तक नहीं पहुँचा।'))
 }
 const income=/\bincome\b|आमदनी|आय/u.test(question)
 const transfers=/\btransfers?\b|ट्रांसफर/u.test(question)
 if(income||transfers){
  const now=Date.now(), today=/today|aaj|आज/i.test(question), yesterday=/yesterday|kal|कल/i.test(question)
  const day=today||yesterday?dateKey(indiaDate(now-(yesterday?86400000:0))):null
  const rows=(state.records??[]).filter(row=>row.mode===(income?0:2)&&(!day||row.date===day))
  const total=rows.reduce((sum,row)=>sum+row.cost,0)
  return (day?day+' · ':'')+(income?say('Recorded income: ','दर्ज आमदनी: '):say('Recorded transfers: ','दर्ज ट्रांसफर: '))+money(total)+' · '+rows.length+say(' entries.',' entries।')
 }
 if(/\bbooks\b|बुक/u.test(question))return say('Your synced books: ','आपकी synced books: ')+names((state.books??[]).map(book=>book.name))
 return say('Your recorded accounts: ','आपके दर्ज accounts: ')+names(Object.keys(state.wallets??{}))+
  say('. Account names are from Expense. Bank balances are unavailable.','। ये Expense के accounts हैं। Bank balance उपलब्ध नहीं है।')
}

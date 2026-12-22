import {createHash} from 'node:crypto'
import {ledger} from './ledger.mjs'
const defaults=['Food','Travel','Home','Shopping']
const empty={wallets:{Cash:0,Bank:0,Savings:0},books:[{name:'Personal',type:'Personal',members:['You'],target:0}],records:[]}
const amount=v=>Math.round(Number(v)*100)
const day=v=>new Date(Date.parse(v)+19800000).toISOString().slice(0,10)
export const digest=v=>createHash('sha256').update(v).digest('hex')
function check(ok,status=400){if(!ok)throw Object.assign(Error('Rejected'),{status})}
export async function snapshot(db,user){
 const {rows:[row]}=await db.query(`SELECT
 (SELECT data FROM mobile_ledgers WHERE owner_id=$1) AS data,
 (SELECT version FROM mobile_ledgers WHERE owner_id=$1) AS revision,
 (SELECT json_agg(json_build_array(id,name,amount) ORDER BY id) FROM budgets WHERE "createdBy"=$1) AS budgets,
 (SELECT json_agg(json_build_array(e.id,e.name,e.amount,e."createdAt",e."budgetId") ORDER BY e.id DESC) FROM expenses e JOIN budgets b ON b.id=e."budgetId" WHERE b."createdBy"=$1) AS expenses,
 (SELECT json_agg(json_build_object('id',c.id,'name',c.title,'admin',c.owner_id=$1,
   'limit',(p.payload->'limits'->>c.id::text)::bigint,
   'members',coalesce((SELECT json_agg(json_build_object('id',member_id,'name',nickname,'me',member_id=$1) ORDER BY nickname)
     FROM circle_members WHERE circle_id=c.id),'[]'),
   'items',coalesce((SELECT json_agg(json_build_object('id',s.id,'mine',s.author=$1,'name',s.purpose,'payer',coalesce((select string_agg(x->>'member',', ') from jsonb_array_elements(s.review->'paidBy') x),s.nickname),'cost',round(s.amount*100),'date',coalesce(s.review->>'date',s.posted::text)) ORDER BY s.id DESC) FROM shared_expenses s WHERE s.circle_id=c.id AND s.review->>'splitType' IS DISTINCT FROM 'settlement'),'[]')) ORDER BY c.id)
 FROM circles c JOIN circle_members m ON m.circle_id=c.id LEFT JOIN website_paisa p ON p.owner_id=c.owner_id WHERE m.member_id=$1) AS groups`,[user])
 const data=row.data?.books?row.data:empty
 const budgets=row.budgets||[],expenses=row.expenses||[]
 const slots=defaults.map(n=>budgets.find(b=>b[1]===n)||[null,n,0])
 slots.push(...budgets.filter(b=>!slots.some(s=>s[0]===b[0])))
 const meta=new Map(data.records.filter(r=>r.expenseId).map(r=>[r.expenseId,r]))
 const records=expenses.map(([id,name,v,d,b])=>({...{book:0,wallet:'Cash',payer:'You',split:['You'],to:null},...meta.get(id),walletRecorded:!!meta.get(id)?.wallet,mode:1,expenseId:id,name,date:day(d),cost:amount(v),cat:slots.findIndex(s=>s[0]===b)}))
 records.push(...data.records.filter(r=>!r.expenseId))
 const state={...data,records,labels:slots.map(b=>b[1]),limits:slots.map(b=>amount(b[2])),budgetIds:slots.map(b=>b[0]),groups:row.groups||[]}
 return {state,version:digest(JSON.stringify([row.revision??'0',row.budgets,row.expenses])),feed:digest(JSON.stringify(row.groups))}
}
const int=v=>Number.isSafeInteger(v)&&v>=0&&v<=999999999999
const text=s=>typeof s==='string'&&s.trim()&&s.length<=200
export async function apply(db,user,req){
 await db.query("INSERT INTO mobile_ledgers(owner_id) VALUES($1) ON CONFLICT DO NOTHING",[user])
 await db.query('SELECT version FROM mobile_ledgers WHERE owner_id=$1 FOR UPDATE',[user])
 const {state:s,version}=await snapshot(db,user)
 check(version===req.version,409)
 const data={books:s.books,wallets:s.wallets,records:s.records,imports:s.imports||[]}
 const api=ledger(db,user)
 async function budget(cat,value){
 const id=s.budgetIds[cat]
 if(id){
 const r=await db.query('UPDATE budgets SET amount=$1 WHERE id=$2 AND "createdBy"=$3 AND round(amount::numeric*100)=$4 RETURNING id',[value/100,id,user,s.limits[cat]])
 check(r.rowCount,409)
 }else{
 const r=await api.saveBudget({name:s.labels[cat],amount:(value/100).toFixed(2),icon:'💰'})
 s.budgetIds[cat]=r[0].id
 }
 }
 async function insert(r){
 if(r?.mode===3)r={...r,cat:0}
 check(r&&[0,1,2,3].includes(r.mode)&&int(r.cost)&&r.cost>0&&int(r.cat)&&r.cat<s.labels.length&&int(r.book)&&r.book<data.books.length&&text(r.name)&&/^20\d\d-\d\d-\d\d$/.test(r.date)&&Number.isFinite(Date.parse(r.date))&&text(r.wallet)&&Object.hasOwn(data.wallets,r.wallet))
 const names=data.books[r.book].members
 check(names.includes(r.payer)&&(!r.id||Number.isSafeInteger(r.id)))
 if(r.mode===1)check(Array.isArray(r.split)&&r.split.length&&r.split.every(m=>names.includes(m))&&new Set(r.split).size===r.split.length)
 if(r.mode===2)check(r.payer==='You'&&text(r.to)&&Object.hasOwn(data.wallets,r.to)&&r.to!==r.wallet)
 if(r.mode===3)check(names.includes(r.receiver)&&r.receiver!==r.payer)
 const x={...r,to:r.mode===2?r.to:null,expenseId:null}
 delete x.share
 if(r.payer==='You'&&r.mode===1){
 check(r.name.length<=100)
 if(!s.budgetIds[r.cat])await budget(r.cat,s.limits[r.cat]||r.cost)
 const out=await db.query('INSERT INTO expenses ("budgetId",name,amount,"createdAt") SELECT id,$3,$4,$5 FROM budgets WHERE id=$2 AND "createdBy"=$1 RETURNING id',[user,s.budgetIds[r.cat],r.name,r.cost/100,r.date+'T06:30:00.000Z'])
 check(out.rowCount,409)
 x.expenseId=out.rows[0].id
 if(req.op==='add'&&req.share)await api.shareExpense(x.expenseId,req.share)
 }
 data.records.unshift(x)
 }
 function book(b){
 check(text(b.name)&&Array.isArray(b.members)&&b.members[0]==='You'&&b.members.every(text)&&new Set(b.members).size===b.members.length&&int(b.target)&&['Trip','Family','Collection','Recurring'].includes(b.type)&&!data.books.some(v=>v.name===b.name))
 data.books.push(b)
 }
 function wallet(name,v){
 check(text(name)&&int(v)&&!['__proto__','constructor','prototype'].includes(name)&&!Object.hasOwn(data.wallets,name))
 data.wallets[name]=v
 }
 switch(req.op){
 case 'add':await insert(req.record);break
 case 'remove':{
 const r=s.records[req.index]
 check(int(req.index)&&r)
 if(r.expenseId)await api.removeExpense(r.expenseId)
 data.records.splice(req.index,1);break
 }
 case 'book':book(req.book);break
 case 'wallet':wallet(req.name,req.value);break
 case 'limit':check(int(req.index)&&req.index<s.labels.length&&int(req.value)&&req.value>0);await budget(req.index,req.value);break
 case 'import':{
 const d=req.local
 check(d&&Array.isArray(d.records)&&Array.isArray(d.books)&&d.records.length<=1000)
 const key=digest(JSON.stringify(d))
 check(!d.records.some(r=>r.id&&s.records.some(x=>x.id===r.id)),422)
 check(!data.imports.includes(key),422)
 const offset=data.books.length-1
 for(const b of d.books.slice(1)){
 let name=b.name,i=1
 while(data.books.some(x=>x.name===name))name=b.name+' ('+(i++)+')'
 book({...b,name})
 }
 const mapped=new Map()
 for(const [k,v] of Object.entries(d.wallets)){
 let name=k,i=1
 if(Object.hasOwn(data.wallets,k)&&data.wallets[k]===0&&v===0){mapped.set(k,k);continue}
 while(Object.hasOwn(data.wallets,name))name=k+' ('+(i++)+')'
 wallet(name,v);mapped.set(k,name)
 }
 for(let i=0;i<4;i++)if(!s.budgetIds[i]&&int(d.limits[i])&&d.limits[i])await budget(i,d.limits[i])
 for(const r of [...d.records].reverse())await insert({...r,wallet:mapped.get(r.wallet),to:mapped.get(r.to)||null,book:r.book?r.book+offset:0})
 data.imports.push(key);break
 }
 default:check(false)
 }
 await db.query('UPDATE mobile_ledgers SET data=$2,version=version+1 WHERE owner_id=$1',[user,JSON.stringify(data)])
 return snapshot(db,user)
}

import {budgetPeriodSummary,budgetTemplates,validBudgetPeriod,writeBudgetPeriod} from './paisa-budget-periods.mjs'
import {prepareExpenseEdit,applyExpenseEdit} from './paisa-expense-edit.mjs'
import {emptyAutomation} from './website-alerts.mjs'
import {invoices} from './invoices.mjs'
import {applyWebsiteChange} from './website-paisa.mjs'
import {toolRequest} from './paisa-tool-intent.mjs'
import {Type} from '@google/genai'
import {circles,ledger} from './ledger.mjs'
import {expenseCategories,expenseDraft,saveWorkspaceExpense,reviewCategories} from './paisa-workspaces.mjs'
import {todayIST,validDate,validExpense,resize} from './expense-review.mjs'

const str={type:Type.STRING},num={type:Type.NUMBER}
const write=(description,properties,required)=>({description,properties,required,write:true})
const read=(description,properties={},required=[])=>({description,properties,required})
const workspace={workspace_name:str}
const filters={...workspace,title:str,amount:num,category:str,payer:str,from_date:str,to_date:str}
const routes={home:'/',dashboard:'/dashboard',groups:'/dashboard/groups',budgets:'/dashboard/budgets',transactions:'/dashboard/transactions',
 analytics:'/dashboard/analytics',insights:'/insights',settings:'/settings',notes:'/notes',ask:'/ask',
 recycle_bin:'/dashboard/recycle-bin',connect:'/dashboard/connect',sign_in:'/sign-in'}
const batchEntry={type:Type.OBJECT,properties:{...workspace,title:str,amount:num,category:{...str,enum:expenseCategories},date:str,paid_by_name:str},
 required:['title','amount','category']}
const splitMember={type:Type.OBJECT,properties:{member:str,owes:num},required:['member']}
const splitProperties={...workspace,title:str,amount:num,category:{...str,enum:expenseCategories},date:str,paid_by_name:str,
 split_type:{...str,enum:['equal','exact']},members:{type:Type.ARRAY,items:splitMember}}
const tools={
 add_group_split:write('Prepare one group expense with equal or exact amounts for the selected members.',
  splitProperties,['workspace_name','title','amount','category','split_type','members']),
 add_expenses:write('Prepare 2 to 10 expense entries in one review. Use explicit YYYY-MM-DD dates and preserve each requested workspace.',
  {entries:{type:Type.ARRAY,items:batchEntry}},['entries']),
 list_workspaces:read('List Personal and shared workspaces'),
 switch_workspace:read('Change the conversation workspace, without writing data.',workspace,['workspace_name']),
 list_members:read('List members of one workspace',workspace,['workspace_name']),
 search_expenses:read('Search ledger rows. Use explicit IST dates for date filters.',filters),
 compare_spending:read('Compare two exact IST date ranges.',{...workspace,from_date:str,to_date:str,previous_from:str,previous_to:str},
 ['from_date','to_date','previous_from','previous_to']),
 spending_breakdown:read('Break down spending by category and payer, with top items.',filters),
 group_balances:read('Calculate net group balances and pairwise settlement suggestions.',workspace,['workspace_name']),
 upi_preview:read('Preview suggested UPI settlements without sending money.',workspace,['workspace_name']),
 record_settlement:write('Record money already paid by you to a group member. Never initiate a payment.',
  {...workspace,member:str,amount:num},['workspace_name','member','amount']),
 set_group_limit:write('Set the spending limit of a group you own.',{...workspace,amount:num},['workspace_name','amount']),
 budget_summary:read('Read spending and daily safe-to-spend for each active IST budget period.',{...workspace,period_end:str}),
 apply_budget_template:write('Apply a starter budget template, optionally with a custom period.',{...workspace,
  template:{...str,enum:Object.keys(budgetTemplates)},start_date:str,end_date:str},['template']),
 copy_invite:read('Copy the current group invite link or share text.',{...workspace,format:{...str,enum:['link','text']}},['workspace_name','format']),
 export_group:read('Download a group ledger as CSV or JSON.',{...workspace,format:{...str,enum:['csv','json']}},['workspace_name','format']),
 download_invoice:read('Download an owned active invoice as PDF.',{code:str},['code']),
 navigate:read('Open a named website page or a specific group.',{page:{...str,enum:[...Object.keys(routes),'group','group_expenses','group_balances']},...workspace},['page']),
 create_group:write('Create a private group with the given title and your nickname.',{title:str,nickname:str},['title','nickname']),
 rename_group:write('Rename an owned group.',{...workspace,title:str},['workspace_name','title']),
 remove_member:write('Remove a named group member as group owner.',{...workspace,member:str},['workspace_name','member']),
 generate_invite:write('Generate a new invite code as owner. This replaces the previous invite.',workspace,['workspace_name']),
 join_group:write('Accept a private group invite using its code and your nickname.',{code:str,nickname:str},['code','nickname']),
 delete_group:write('Permanently delete your group and its shared records.',workspace,['workspace_name']),
 read_invite:read('Show the existing group invite if you own the group.',workspace,['workspace_name']),
 share_expense:write('Share an owned Personal expense with the named group.',{...workspace,id:num},['workspace_name','id']),
 list_recycle_bin:read('Show your restorable expenses and IDs.'),
 restore_expense:write('Restore one entry from your Recycle Bin.',{...workspace,id:num},['id']),
 purge_expense:write('Permanently delete one entry from Recycle Bin.',{...workspace,id:num},['id']),
 list_invoices:read('List active Personal invoice links.'),
 create_invoice:write('Create a shareable invoice from exactly the selected Personal expense IDs.',
  {ids:{type:Type.ARRAY,items:num}},['ids']),
 revoke_invoice:write('Revoke one invoice link using its token.',{code:str},['code']),
 create_note:write('Create a Personal money note.',{title:str,body:str,tag:{...str,enum:['Bill','Goal','Idea']}},['title','body','tag']),
 update_note:write('Edit one Personal note, matching the current exact title.',
  {title:str,new_title:str,body:str,tag:{...str,enum:['Bill','Goal','Idea']}},['title']),
 delete_note:write('Delete one Personal money note by exact title.',{title:str},['title']),
 list_reminders:read('Show Personal recurring reminders and start dates.'),
 create_reminder:write('Create a recurring Personal reminder.',{title:str,expense_date:str},['title','expense_date']),
 update_reminder:write('Reschedule one recurring Personal reminder by exact title.',{title:str,expense_date:str},['title','expense_date']),
 delete_reminder:write('Delete one recurring Personal reminder.',{title:str},['title']),
 save_goal:write('Set a Personal savings goal and the amount already saved.',{title:str,amount:num,saved:num},['title','amount','saved']),
 set_alert_threshold:write('Set personal budget warning threshold to 80 or 100. Use 0 to turn alerts off.',{threshold:num},['threshold']),
 create_budget:write('Create a Personal category budget or a shared group budget.',{...workspace,title:str,amount:num,start_date:str,end_date:str},['title','amount']),
 update_budget:write('Update a budget limit, custom period, or both.',{...workspace,title:str,amount:num,start_date:str,end_date:str},['title']),
 delete_budget:write('Delete a personal budget and archive its expenses.',{title:str},['title']),
 edit_expense:write('Edit an owned expense or move it from workspace_name to destination_workspace. Optional payer and exact/equal split.',
  {...workspace,id:num,title:str,amount:num,category:{...str,enum:expenseCategories},expense_date:str,
   destination_workspace:str,destination_budget:str,paid_by:str,split_type:{...str,enum:['equal','exact']},
   members:{type:Type.ARRAY,items:splitMember}},['id']),
 delete_expense:write('Move an owned expense to the recycle bin using its exact record ID and workspace.',{...workspace,id:num},['id']),
}
export const paisaToolDeclarations = Object.entries(tools).map(([name,{description,properties,required,write}])=>({
 name,description:description+(write?' A separate user confirmation is required.':''),
 parameters:{type:Type.OBJECT,properties,required},
}))
const normalize=value=>value.normalize('NFKC').trim().toLowerCase()
const money=value=>'₹'+Number(value).toLocaleString('en-IN',{maximumFractionDigits:2})
const validMoney=value=>Number.isFinite(value)&&value>0&&value<1e10&&Math.round(value*100)/100===value
const id=value=>Number.isSafeInteger(value)&&value>0&&value<=2147483647
const uuid=/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i

export function validToolArguments(name,args){
 if(!Object.hasOwn(tools,name)||!args||typeof args!=='object'||Array.isArray(args))return false
 const tool=tools[name]
 if(name==='add_expenses')return Object.keys(args).length===1&&Array.isArray(args.entries)&&args.entries.length>=2&&args.entries.length<=10&&
  args.entries.every(entry=>entry&&Object.keys(entry).every(k=>Object.hasOwn(batchEntry.properties,k))&&
   typeof entry.title==='string'&&entry.title.trim()&&entry.title.length<=100&&validMoney(entry.amount)&&expenseCategories.includes(entry.category)&&
   (entry.workspace_name===undefined||typeof entry.workspace_name==='string'&&entry.workspace_name.length<=120)&&
   (entry.paid_by_name===undefined||typeof entry.paid_by_name==='string'&&entry.paid_by_name.length<=60)&&
   (entry.date===undefined||validDate(entry.date)&&entry.date<=todayIST()))
 if(name==='add_group_split')return tool.required.every(k=>Object.hasOwn(args,k))&&
  Object.keys(args).every(k=>Object.hasOwn(splitProperties,k))&&typeof args.workspace_name==='string'&&
  typeof args.title==='string'&&!!args.title.trim()&&args.title.length<=100&&validMoney(args.amount)&&
  expenseCategories.includes(args.category)&&['equal','exact'].includes(args.split_type)&&
  (args.date===undefined||validDate(args.date)&&args.date<=todayIST())&&
  (args.paid_by_name===undefined||typeof args.paid_by_name==='string'&&args.paid_by_name.length<=40)&&
  Array.isArray(args.members)&&args.members.length>0&&args.members.length<=50&&args.members.every(m=>m&&
   Object.keys(m).every(k=>Object.hasOwn(splitMember.properties,k))&&typeof m.member==='string'&&m.member.length<=40&&
   (args.split_type==='equal'||m.owes===0||validMoney(m.owes)))
 if(name==='create_invoice')return Object.keys(args).length===1&&Array.isArray(args.ids)&&args.ids.length>0&&args.ids.length<=30&&
  new Set(args.ids).size===args.ids.length&&args.ids.every(id)
 if(!tool.required.every(k=>Object.hasOwn(args,k)))return false
 return Object.entries(args).every(([k,v])=>{
  const spec=Object.hasOwn(tool.properties,k)&&tool.properties[k]
  if(name==='edit_expense'&&k==='members')return Array.isArray(v)&&v.length>0&&v.length<=50&&
   v.every(m=>m&&Object.keys(m).every(k=>k==='member'||k==='owes')&&typeof m.member==='string'&&m.member.trim()&&m.member.length<=40&&
    (m.owes===undefined||m.owes===0||validMoney(m.owes))&&(args.split_type!=='exact'||m.owes!==undefined))
  return spec?.type===Type.STRING?typeof v==='string'&&v.trim()&&v.length<=(k==='body'?1500:120)&&(!spec.enum||spec.enum.includes(v)):
   spec?.type===Type.NUMBER&&Number.isFinite(v)
 })&&validBudgetPeriod(args.start_date,args.end_date)&&(!('amount' in args)||validMoney(args.amount))&&(!('id' in args)||id(args.id))&&(!('saved' in args)||args.saved===0||validMoney(args.saved))&&
  ['from_date','to_date','previous_from','previous_to','period_end','expense_date'].every(k=>!(k in args)||validDate(args[k]))&&
  (!args.from_date||!args.to_date||args.from_date<=args.to_date)&&
  (!args.previous_from||!args.previous_to||args.previous_from<=args.previous_to)&&(!args.expense_date||name.endsWith('_reminder')||args.expense_date<=todayIST())&&(!args.code||uuid.test(args.code))
}
function chooseWorkspace(context,question,suggested,defaultId=0){
 const q=' '+normalize(question).replace(/[^\p{L}\p{M}\p{N}]+/gu,' ')+' '
 const aliases=w=>[w.name,...(w.aliases||[]),...(w.id===0?['Personal','personal workspace','पर्सनल']:[])]
 const explicit=context.workspaces.filter(w=>aliases(w).some(a=>q.includes(' '+normalize(a)+' ')))
 const chosen=explicit.length?explicit:suggested?context.workspaces.filter(w=>aliases(w).some(a=>normalize(a)===normalize(suggested))):context.workspaces.filter(w=>w.id===defaultId)
 if(chosen.length!==1)throw Error('Which exact workspace should I use?')
 return chosen[0]
}
async function expensesFor(db,owner,w,args){
 const query=w.id? `SELECT e.id,e.purpose AS title,e.amount,coalesce(e.paisa_category,e.review->>'category','Other') AS category,
  coalesce((SELECT string_agg(p->>'member',', ') FROM jsonb_array_elements(e.review->'paidBy') p),e.nickname) AS payer,
  coalesce(e.review->>'date',to_char(e.posted AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD')) AS date
  FROM shared_expenses e JOIN circle_members m ON m.circle_id=e.circle_id
  WHERE m.member_id=$1 AND e.circle_id=$2 AND e.review->>'splitType' IS DISTINCT FROM 'settlement'`:
  `SELECT e.id,e.name AS title,e.amount,coalesce(e.paisa_category,b.name) AS category,$2::text AS payer,
  to_char(e."createdAt"::timestamptz AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD') AS date
  FROM expenses e JOIN budgets b ON b.id=e."budgetId" WHERE b."createdBy"=$1`
 const {rows}=await db.query(`SELECT * FROM (${query}) entries WHERE
  ($3::text IS NULL OR strpos(lower(title),lower($3))>0) AND ($4::numeric IS NULL OR amount=$4)
  AND ($5::text IS NULL OR lower(category)=lower($5)) AND ($6::text IS NULL OR strpos(lower(payer),lower($6))>0)
  AND ($7::text IS NULL OR date >= $7) AND ($8::text IS NULL OR date <= $8)
  ORDER BY date DESC,id DESC LIMIT 501`,[owner,w.id||w.name,args.title??null,args.amount??null,
  args.category??null,args.payer??null,args.from_date??null,args.to_date??null])
 return rows
}
export async function dispatchPaisaTool(db,owner,context,question,call){
 const name=call?.name,args=call?.args
 if(!owner||!validToolArguments(name,args))return {error:'That action needs valid details.'}
 const spec=tools[name]
 if(spec.write&&!toolRequest(question))return {error:'Ask explicitly for the change before preparing a review.'}
 try{
  if(name==='add_expenses'){
   const entries=args.entries.map(entry=>{
    // A named workspace in a multi-entry utterance must resolve uniquely for the batch.
    const w=chooseWorkspace(context,question,entry.workspace_name,context.selectedScope)
    const result=expenseDraft({...entry,workspace_name:w.id?'group '+w.name:'Personal'},context.workspaces)
    if(!result.draft||(!w.id&&!result.draft.budget))throw Error('Each Personal entry needs a matching budget. Name one workspace per batch.')
    return result.draft
   })
   const {rows:[row]}=await db.query(`INSERT INTO paisa_tool_reviews(owner_id,tool,payload) VALUES ($1,$2,$3) RETURNING token`,
    [owner,name,JSON.stringify({entries})])
   const summary=entries.map(e=>`${e.name} · ${money(e.amount)} · ${e.category} · ${e.expenseDate??todayIST()} IST · ${e.workspaceName}`).join('\n')
   return {draft:{toolToken:row.token,summary:'Save these expenses?\n'+summary}}
  }
  if(name==='list_workspaces')return {answer:context.workspaces.map(w=>w.name).join(' · ')}
  const move= name==='edit_expense'&&args.destination_workspace
  const statedMove=move&&question.trim().match(/\bfrom (.+?) to (.+?)[.!?]?$/iu)
  const w=chooseWorkspace(context,move?'':question,statedMove?.[1]||args.workspace_name,context.selectedScope)
  if(name==='switch_workspace')return {scope:w.id,answer:'Active workspace: '+w.name+'.'}
  if(name==='list_members')return {answer:`${w.name}: ${w.members.map(m=>m.name).join(', ')}`}
  if(name==='navigate'){
   const sections={group:'',group_expenses:'#expenses',group_balances:'#balances'}
   const section=Object.hasOwn(sections,args.page)
   const href=section?(w.id?'/dashboard/groups/'+w.id+sections[args.page]:null):routes[args.page]
   return href?{href,answer:'Opening '+(section?w.name:args.page.replaceAll('_',' '))+'.'}:{error:'Choose a shared group.'}
  }
  if(name==='compare_spending'){
   const [current,previous]=await Promise.all([
    expensesFor(db,owner,w,args),
    expensesFor(db,owner,w,{from_date:args.previous_from,to_date:args.previous_to}),
   ])
   if(current.length>500||previous.length>500)return {error:'Choose shorter date ranges for an exact comparison.'}
   const total=rows=>rows.reduce((n,r)=>n+Math.round(Number(r.amount)*100),0)/100
   const first=total(current),second=total(previous)
   return {answer:`${w.name} · ${args.from_date}–${args.to_date}: ${money(first)} · ${args.previous_from}–${args.previous_to}: ${money(second)} · change ${money(first-second)}`}
  }
  if(name==='search_expenses'||name==='spending_breakdown'){
   const rows=await expensesFor(db,owner,w,args)
   const line=r=>`#${r.id} ${r.title} · ${money(r.amount)} · ${r.category} · ${r.payer} · ${r.date} IST · ${w.name}`
   if(!rows.length)return {answer:'No matching expenses in '+w.name+'.'}
   if(name==='search_expenses')return {answer:rows.slice(0,10).map(line).join('\n')+(rows.length>10?'\nMore matches. Narrow the filter.':'')}
   if(rows.length>500)return {error:'Choose a shorter date range for an exact breakdown.'}
   const totals=field=>Object.entries(Object.groupBy(rows,r=>r[field])).map(([label,entries])=>
    label+': '+money(entries.reduce((sum,r)=>sum+Math.round(Number(r.amount)*100),0)/100)).join(' · ')
   return {answer:`${w.name}\nCategories: ${totals('category')}\nPayers: ${totals('payer')}\nTop expenses:\n${rows.sort((a,b)=>b.amount-a.amount).slice(0,3).map(line).join('\n')}`}
  }
  if(name==='list_reminders'){
   const {rows:[row]}=await db.query(`SELECT payload->'automation'->'reminders' AS reminders FROM website_paisa WHERE owner_id=$1`,[owner])
   return {answer:(row?.reminders||[]).map(r=>r.label+' · '+r.start+' IST').join('\n')||'No recurring reminders.'}
  }
  if(name==='list_invoices'){
   const rows=await invoices(db,owner).list()
   return {answer:rows.slice(0,20).map(row=>`/invoice#${row.token} · ${row.count} expenses · expires ${new Date(row.expires).toISOString()}`).join('\n')||'No active invoice links.'}
  }
  if(name==='read_invite'){
   const group=(await circles(db,owner).list()).find(row=>row.id===w.id&&row.creator)
   if(!group?.code)return {answer:'No active invite is available to you.'}
   return {answer:'Invite code: '+group.code}
  }
  if(name==='list_recycle_bin'){
   const [personal,shared]=await Promise.all([ledger(db,owner).personalBin(),circles(db,owner).undoOptions()])
   return {answer:[...personal,...shared].slice(0,20).map(r=>`#${r.expense} · ${r.purpose} · ${money(r.amount)} · ${r.title}`).join('\n')||'Your Recycle Bin is empty.'}
  }
  if(name==='group_balances'||name==='upi_preview'){
   if(!w.id)throw Error('Choose an exact shared group.')
   const balances=new Map()
   const change=(member,amount)=>balances.set(member,(balances.get(member)||0)+Math.round(amount*100))
   for(const row of await circles(db,owner).feed(w.id)){
    for(const p of row.review?.paidBy||[])change(p.member,+p.amount)
    for(const p of row.review?.splits||[])change(p.member,-p.owes)
   }
   const net=[...balances].map(([member,value])=>`${member}: ${money(value/100)}`).join(' · ')
   const credits=[...balances].filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1])
   const debts=[...balances].filter(([,v])=>v<0).map(([n,v])=>[n,-v]).sort((a,b)=>b[1]-a[1])
   const suggestions=[]
   while(credits.length&&debts.length){
    const amount=Math.min(credits[0][1],debts[0][1])
    suggestions.push(`${debts[0][0]} → ${credits[0][0]} ${money(amount/100)}`)
    credits[0][1]-=amount
    debts[0][1]-=amount
    if(!credits[0][1])credits.shift()
    if(!debts[0][1])debts.shift()
   }
   return {answer:(name==='upi_preview'?'UPI preview. No money is transferred.\n':'')+
    w.name+' · '+(net||'No recorded splits.')+'\n'+(suggestions.join('\n')||'No outstanding recorded balances.')}
  }
  if(name==='budget_summary'){
   const {limit,spent,pace,periods}=await budgetPeriodSummary(db,owner,w)
   return {answer:`${w.name} budget ${money(limit/100)} · spent ${money(spent/100)} · remaining ${money((limit-spent)/100)}`+
    (limit?` · ${(100*spent/limit).toFixed(1)}% used · ${money(pace/100)}/day safe to spend`:'')+
    periods.map(p=>`\n${p.name??w.name}: ${p.start}–${p.end} IST (${p.days} days left)`).join('')}
  }
  if(['copy_invite','export_group','download_invoice'].includes(name)){
   if(!/\b(?:copy|export|download)\b|कॉपी|डाउनलोड/iu.test(question))throw Error('Ask explicitly to copy, export, or download.')
   if(name==='copy_invite'){
    const group=(await circles(db,owner).list()).find(r=>r.id===w.id&&r.creator)
    if(!group?.code)throw Error('No active invite is available to you.')
    return {answer:'Invite ready to copy.',uiAction:{kind:'copy_invite',code:group.code,format:args.format}}
   }
   if(name==='export_group'){
    if(!w.id)throw Error('Choose an exact shared group.')
    const {rows}=await db.query(`SELECT e.purpose AS name,e.nickname AS payer,
     coalesce(e.review->>'date',to_char(e.posted AT TIME ZONE 'Asia/Kolkata','YYYY-MM-DD')) AS date,
     e.amount::text AS amount FROM shared_expenses e JOIN circle_members m ON m.circle_id=e.circle_id
     WHERE m.member_id=$1 AND e.circle_id=$2 ORDER BY e.posted DESC,e.id DESC LIMIT 5001`,[owner,w.id])
    if(rows.length>5000)throw Error('Use the group page to export this larger ledger.')
    return {answer:'Group export ready.',uiAction:{kind:'export_group',format:args.format,rows}}
   }
   const {rows:[invoice]}=await db.query('SELECT token,issued,entries FROM invoice_links WHERE owner_id=$1 AND token=$2 AND expires>now()',[owner,args.code])
   if(!invoice)throw Error('This active invoice is unavailable.')
   return {answer:'Invoice PDF ready.',uiAction:{kind:'download_invoice',invoice}}
  }
  const groups=circles(db,owner),account=ledger(db,owner)
  let payload,summary
  if(name==='add_group_split'){
   if(!w.id)throw Error('Choose a shared group for the split.')
   const current=await groups.members(w.id)
   const member=text=>{
    if(/^(?:me|you|myself|मैं)$/iu.test(text.trim()))return current.find(m=>m.me)
    const found=current.filter(m=>normalize(m.nickname)===normalize(text))
    return found.length===1?found[0]:null
   }
   const payer=member(args.paid_by_name||'me')
   const selected=args.members.map(m=>[member(m.member),m.owes??0])
   if(!payer||selected.some(([m])=>!m)||new Set(selected.map(([m])=>m.member_id)).size!==selected.length)throw Error('Choose distinct and unambiguous group members.')
   const date=args.date||todayIST(),category=reviewCategories[expenseCategories.indexOf(args.category)]
   let entry={title:args.title.trim(),totalAmount:args.amount,currency:'INR',category,date,splitType:args.split_type,
    paidBy:[{member:payer.nickname,amount:args.amount}],splits:selected.map(([m,owes])=>({member:m.nickname,owes})),
    needsClarification:false,unrecognizedMembers:[]}
   if(entry.splitType==='equal')entry=resize(entry,entry.totalAmount)
   if(!validExpense(entry,current.map(m=>m.nickname)))throw Error('The split amounts must add up to the expense amount.')
   const decorate=item=>({...item,memberId:current.find(m=>m.nickname===item.member).member_id})
   payload={group:w.id,title:entry.title,amount:args.amount.toFixed(2),category:args.category,review:{
    date,category,splitType:entry.splitType,paidBy:entry.paidBy.map(decorate),splits:entry.splits.map(decorate),
   }}
   summary=`Save ${entry.title} · ${money(entry.totalAmount)} · ${args.category} · ${date} IST · ${w.name}?\nPaid by ${payer.nickname}\n`+
    entry.splits.map(m=>m.member+': '+money(m.owes)).join(' · ')
  }else if(name==='create_group'||name==='join_group'){
   if(args.nickname.trim().length>40||(args.title?.trim().length??0)>60)throw Error('Check group title and nickname.')
   payload={...args}
   summary=name==='create_group'?`Create private group “${args.title}” as ${args.nickname}?`:`Join the private group for invite ${args.code.slice(0,8)}… as ${args.nickname}?`
  }else if(name==='record_settlement'){
   const members=w.id?(await groups.members(w.id)).filter(m=>!m.me&&normalize(m.nickname)===normalize(args.member)):[]
   if(members.length!==1)throw Error('Choose one exact recipient in the shared group.')
   payload={group:w.id,member:members[0].member_id,memberName:members[0].nickname,amount:args.amount.toFixed(2),date:todayIST()}
   summary=`Record a payment already made to ${payload.memberName} · ${money(payload.amount)} · ${w.name}? No money will be transferred.`
  }else if(name==='set_group_limit'){
   if(!w.id||!(await groups.list()).some(g=>g.id===w.id&&g.creator))throw Error('Only the group owner can change its limit.')
   payload={group:w.id,amount:Math.round(args.amount*100)}
   summary=`Set the ${w.name} limit to ${money(args.amount)}?`
  }else if(['rename_group','remove_member','generate_invite','delete_group'].includes(name)){
   if(!w.id||!(await groups.list()).some(g=>g.id===w.id&&g.creator))throw Error('Only the group owner can perform this action.')
   const member=args.member?(await groups.members(w.id)).filter(m=>normalize(m.nickname)===normalize(args.member)&&!m.me):[]
   if(name==='remove_member'&&member.length!==1)throw Error('Choose an exact member other than the owner.')
   if((args.title?.trim().length??0)>60)throw Error('Group titles may contain up to 60 characters.')
   payload={group:w.id,title:args.title?.trim(),member:member[0]?.member_id,memberName:member[0]?.nickname,oldTitle:w.name}
   summary=name==='rename_group'?`Rename ${w.name} to ${payload.title}?`:name==='remove_member'?`Remove ${payload.memberName} from ${w.name}?`:name==='delete_group'?`Permanently delete ${w.name} and its shared expenses for every member?`:`Replace the invite for ${w.name} with a new one?`
  }else if(name==='create_invoice'||name==='revoke_invoice'){
   if(w.id)throw Error('Invoice links apply to Personal expenses only.')
   if(name==='create_invoice'){
    const selected=(await account.expenses()).filter(e=>args.ids.includes(e.id))
    if(selected.length!==args.ids.length)throw Error('Some selected expenses are unavailable.')
    payload={ids:args.ids}
    summary='Create a public invoice link for these Personal expenses?\n'+selected.map(e=>`#${e.id} · ${e.name} · ${money(e.amount)}`).join('\n')
   }else{
    const link=(await invoices(db,owner).list()).find(row=>row.token===args.code)
    if(!link)throw Error('That invoice is not available.')
    payload={code:link.token}
    summary=`Revoke the invoice link for ${link.count} expenses?`
   }
  }else if(name.endsWith('_reminder')){
   if(w.id||args.title.trim().length>80)throw Error('Use a Personal reminder title of up to 80 characters.')
   const {rows:[row]}=await db.query(`SELECT payload->'automation' AS automation FROM website_paisa WHERE owner_id=$1`,[owner])
   const previous=row?.automation??emptyAutomation
   const found=previous.reminders.filter(r=>normalize(r.label)===normalize(args.title))
   if(name==='create_reminder'?found.length!==0||previous.reminders.length>=30:found.length!==1)throw Error('Choose a unique reminder title.')
   const reminder=name==='create_reminder'?{id:crypto.randomUUID(),label:args.title.trim(),start:args.expense_date,done:null}:
    {...found[0],start:args.expense_date,done:null}
   const reminders=name==='create_reminder'?[...previous.reminders,reminder]:name==='delete_reminder'?
    previous.reminders.filter(r=>r.id!==reminder.id):previous.reminders.map(r=>r.id===reminder.id?reminder:r)
   payload={kind:'automation',previous,value:{...previous,reminders}}
   summary=name==='delete_reminder'?`Delete reminder “${args.title}”?`:`Set monthly reminder “${args.title}” starting ${args.expense_date} IST?`
  }else if(name.endsWith('_note')||name==='save_goal'){
   if(w.id)throw Error('Notes and savings goals belong to Personal.')
   const {rows:[row]}=await db.query('SELECT payload FROM website_paisa WHERE owner_id=$1',[owner])
   const doc=row?.payload??{notes:[],goal:null}
   if(name==='save_goal'){
    payload={kind:'goal',previous:doc.goal??null,value:{name:args.title.trim(),amount:Math.round(args.amount*100),saved:Math.round(args.saved*100)}}
    summary=`Set savings goal “${args.title}” · target ${money(args.amount)} · saved ${money(args.saved)}?`
   }else{
    const previous=(doc.notes||[]).filter(note=>normalize(note.title)===normalize(args.title))
    if(name==='create_note'?previous.length!==0:previous.length!==1)throw Error('Choose an exact, unique note title.')
    const old=previous[0]??null
    const value=name==='delete_note'?null:{id:old?.id??Date.now(),title:(args.new_title||old?.title||args.title).trim(),
     body:(args.body||old?.body||'').trim(),tag:args.tag||old?.tag}
    if(value&&(!value.body||value.title.length>70))throw Error('Enter a note title of up to 70 characters and a body.')
    payload={kind:'note',previous:old,value}
    summary=value?`Save ${value.tag} note “${value.title}”?\n${value.body}`:`Delete note “${old.title}”?`
   }
  }else if(name==='set_alert_threshold'){
   if(![0,80,100].includes(args.threshold)||w.id)throw Error('Choose a Personal alert threshold of 0, 80, or 100.')
   payload={threshold:args.threshold}
   summary=args.threshold?`Notify at ${args.threshold}% of each Personal budget?`:'Turn off Personal budget alerts?'
  }else if(name==='share_expense'){
   const item=w.id&&(await account.expenses()).find(r=>r.id===args.id)
   if(!item||item.shared.includes(w.id))throw Error('Choose an owned Personal expense that has not been shared there.')
   payload={id:item.id,group:w.id,title:item.name,amount:String(item.amount)}
   summary=`Share ${item.name} · ${money(item.amount)} with ${w.name}?`
  }else if(name==='restore_expense'||name==='purge_expense'){
   if(name==='purge_expense'&&!/permanent|forever|purge|हमेशा/u.test(normalize(question)))throw Error('Say explicitly that you want permanent deletion.')
   const items=w.id?await groups.undoOptions():await account.personalBin()
   const item=items.find(r=>r.expense===args.id&&(!w.id||r.id===w.id))
   if(!item||(!w.id&&name==='restore_expense'&&!item.id))throw Error('This entry or its original budget is unavailable.')
   payload={group:w.id,token:item.token,budget:item.id,title:item.purpose}
   summary=(name==='purge_expense'?'Permanently delete ':'Restore ')+`${item.purpose} · ${money(item.amount)} · ${w.name}?`
  }else if(name==='apply_budget_template'){
   const items=budgetTemplates[args.template]
   const amount=items.reduce((total,[,value])=>total+value,0)
   if(w.id&&!(await groups.list()).some(g=>g.id===w.id&&g.creator))throw Error('Only the group owner can set its budget.')
   payload={items,group:w.id,amount,start:args.start_date,end:args.end_date}
   summary=w.id?`Set ${w.name}'s group limit to ${money(amount)} using ${args.template}?`:
    `Apply ${args.template} to Personal? `+items.map(([title,value])=>title+' '+money(value)).join(' · ')
   if(args.start_date)summary+=` Period: ${args.start_date}–${args.end_date} IST.`
  }else if(name.endsWith('_budget')){
   if(name==='update_budget'&&!args.amount&&!args.start_date)throw Error('Provide a new limit or a custom period.')
   if(args.title.trim().length>100)throw Error('Budget name is too long.')
   if(w.id){
    if(name==='delete_budget'||!(await groups.list()).some(g=>g.id===w.id&&g.creator))throw Error('Only the owner can set a group budget.')
    const {rows:[row]}=await db.query('SELECT payload FROM website_paisa WHERE owner_id=$1',[owner])
    const period=row?.payload?.limitPeriods?.[w.id]
    const amount=row?.payload?.limits?.[w.id]??null
    payload={group:w.id,title:w.name,amount:args.amount??(amount===null?null:amount/100),previous:amount,
     previousStart:period?.start,previousEnd:period?.end,start:args.start_date,end:args.end_date}
   }else{
    const {rows}=await db.query(`SELECT id,name,amount,start_date::text AS start,end_date::text AS end
     FROM budgets WHERE "createdBy"=$1 AND lower(trim(name))=lower(trim($2))`,[owner,args.title])
    if(name==='create_budget'?rows.length!==0:rows.length!==1)throw Error('Choose a unique personal budget name.')
    payload={id:rows[0]?.id,title:args.title.trim(),amount:args.amount?.toFixed(2)??rows[0]?.amount,previous:rows[0]?.amount,
     previousStart:rows[0]?.start??undefined,previousEnd:rows[0]?.end??undefined,start:args.start_date,end:args.end_date}
   }
   summary=name==='delete_budget'?`Delete ${payload.title} and archive its expenses?`:`Set the ${payload.title} budget to ${money(args.amount)}?`
   if(args.start_date)summary+=` Period: ${args.start_date}–${args.end_date} IST.`
  }else if(name==='edit_expense'){
   const destination=move?chooseWorkspace(context,'',statedMove?.[2]||args.destination_workspace):w
   ;({payload,summary}=await prepareExpenseEdit(db,owner,w,destination,args))
  }else if(name==='delete_expense'){
   const rows=w.id?await groups.feed(w.id):await account.expenses()
   const item=rows.find(r=>r.id===args.id&&(!w.id||r.mine))
   if(!item)throw Error('That owned expense is unavailable.')
   payload={id:item.id,group:w.id,title:item.name||item.purpose,amount:String(item.amount),stamp:item.createdAt||new Date(item.posted).toISOString()}
   summary=`Move ${payload.title} · ${money(payload.amount)} · ${w.name} to Recycle Bin?`
  }
  const {rows:[row]}=await db.query(`INSERT INTO paisa_tool_reviews(owner_id,tool,payload) VALUES ($1,$2,$3) RETURNING token`,
   [owner,name,JSON.stringify(payload)])
  return {draft:{toolToken:row.token,summary}}
 }catch(error){
  if(error.code)throw error
  return {error:error.message}
 }
}
export async function applyPaisaToolReview(db,owner,token,budget){
 if(!owner||typeof token!=='string'||!uuid.test(token))throw Error('Invalid review')
 const {rows:[review]}=await db.query(`DELETE FROM paisa_tool_reviews WHERE owner_id=$1 AND token=$2 AND expires_at>now()
  RETURNING tool,payload`,[owner,token])
 if(!review)throw Error('This review expired or was already used.')
 const p=review.payload,a=ledger(db,owner),g=circles(db,owner)
 switch(review.tool){
  case 'add_expense': {
   const selected=budget??p.budget
   if(!p.groupOnly&&(!Number.isSafeInteger(selected)||!p.budgets.some(option=>option.id===selected)))
    throw Error('Choose a budget from the review.')
   const row=await saveWorkspaceExpense(db,owner,{...p,budget:selected})
   return 'Saved '+row.name+' · '+money(row.amount)+' · '+(row.groupName??row.budget)+'.'
  }
  case 'add_expenses':
   for(const entry of p.entries)await saveWorkspaceExpense(db,owner,entry)
   return 'Saved '+p.entries.length+' expenses.'
  case 'create_group': await g.create(p.title,p.nickname);return 'Created '+p.title+'.'
  case 'join_group': await g.join(p.code,p.nickname);return 'Joined the private group.'
  case 'generate_invite': {
   const {invite}=await g.invite(p.group)
   return 'Invite code: '+invite+'\nWhatsApp: https://wa.me/?text='+encodeURIComponent('Join my Expense group using invite code '+invite)
  }
  case 'set_group_limit': {
   const {rowCount}=await db.query('SELECT c.id FROM circles c JOIN circle_members m ON m.circle_id=c.id WHERE c.id=$2 AND c.owner_id=$1 AND m.member_id=$1 FOR UPDATE OF c FOR SHARE OF m',[owner,p.group])
   if(!rowCount)throw Error('Group changed or unavailable')
   await db.query(`INSERT INTO website_paisa(owner_id,payload) VALUES ($1,jsonb_build_object('notes','[]'::jsonb,'imported','[]'::jsonb,'limits',jsonb_build_object($2::text,$3::bigint)))
    ON CONFLICT(owner_id) DO UPDATE SET payload=website_paisa.payload||jsonb_build_object('limits',
     coalesce(website_paisa.payload->'limits','{}'::jsonb)||jsonb_build_object($2::text,$3::bigint)),
     revision=website_paisa.revision+1`,[owner,String(p.group),p.amount])
   return 'Updated the group limit to '+money(p.amount/100)+'.'
  }
  case 'add_group_split': {
   const {rows}=await db.query('SELECT member_id,nickname FROM circle_members WHERE circle_id=$1 FOR SHARE',[p.group])
   if(!rows.some(m=>m.member_id===owner)||[...p.review.paidBy,...p.review.splits].some(person=>
    !rows.some(m=>m.member_id===person.memberId&&m.nickname===person.member)))throw Error('Group membership changed')
   await db.query(`INSERT INTO shared_expenses(circle_id,author,nickname,purpose,amount,posted,review,paisa_category)
    VALUES ($1,$2,$3,$4,$5::numeric,($6::date+time '12:00') AT TIME ZONE 'Asia/Kolkata',$7,$8)`,
    [p.group,owner,rows.find(m=>m.member_id===owner).nickname,p.title,p.amount,p.review.date,JSON.stringify(p.review),p.category])
   return 'Saved '+p.title+' with its group split.'
  }
  case 'record_settlement': {
   const {rowCount}=await db.query(`WITH members AS MATERIALIZED (
    SELECT member_id,nickname FROM circle_members WHERE circle_id=$2 AND member_id IN ($1,$3) FOR SHARE
   ) INSERT INTO shared_expenses(circle_id,author,nickname,purpose,amount,review)
    SELECT $2,$1,sender.nickname,'Settlement to '||recipient.nickname,$5::numeric,jsonb_build_object(
     'category','Settlement','splitType','settlement','date',$6::text,
     'paidBy',jsonb_build_array(jsonb_build_object('memberId',$1,'member',sender.nickname,'amount',$5::numeric)),
     'splits',jsonb_build_array(jsonb_build_object('memberId',$3,'member',recipient.nickname,'owes',$5::numeric)))
    FROM members sender CROSS JOIN members recipient
    WHERE sender.member_id=$1 AND recipient.member_id=$3 AND recipient.nickname=$4 AND sender.member_id<>recipient.member_id`,
    [owner,p.group,p.member,p.memberName,p.amount,p.date])
   if(!rowCount)throw Error('Group membership or recipient changed')
   return 'Recorded settlement to '+p.memberName+' for '+money(p.amount)+'. No money was transferred.'
  }
  case 'rename_group': {
   const result=await db.query('UPDATE circles SET title=$4 WHERE owner_id=$1 AND id=$2 AND title=$3 RETURNING id',[owner,p.group,p.oldTitle,p.title])
   if(!result.rowCount)throw Error('Group changed or unavailable')
   return 'Renamed the group to '+p.title+'.'
  }
  case 'remove_member': {
   const result=await db.query(`DELETE FROM circle_members m USING circles c WHERE c.id=m.circle_id AND c.id=$2
    AND c.owner_id=$1 AND m.member_id=$3 AND m.nickname=$4 AND m.member_id<>$1 RETURNING m.member_id`,
   [owner,p.group,p.member,p.memberName])
   if(!result.rowCount)throw Error('Member or group changed')
   return 'Removed '+p.memberName+'.'
  }
  case 'delete_group': await g.deleteGroup(p.group,p.oldTitle);return 'Deleted '+p.oldTitle+'.'
  case 'create_invoice': {
   const link=await invoices(db,owner).create(p.ids)
   return 'Invoice link created for '+link.count+' expenses: /invoice#'+link.token
  }
  case 'revoke_invoice':
   if(!await invoices(db,owner).revoke(p.code))throw Error('Invoice unavailable')
   return 'Invoice link revoked.'
  case 'create_reminder':
  case 'update_reminder':
  case 'delete_reminder':
  case 'create_note':
  case 'update_note':
  case 'delete_note':
  case 'save_goal': {
   await db.query('INSERT INTO website_paisa(owner_id) VALUES ($1) ON CONFLICT DO NOTHING',[owner])
   const {rows:[row]}=await db.query('SELECT payload FROM website_paisa WHERE owner_id=$1 FOR UPDATE',[owner])
   const doc=row.payload
   const result=applyWebsiteChange(doc,p,new Set())
   if(result.conflict)throw Error('Saved data changed since review')
   await db.query('UPDATE website_paisa SET payload=$2,revision=revision+1 WHERE owner_id=$1',[owner,JSON.stringify(doc)])
   return review.tool.endsWith('_reminder')?'Updated recurring reminders.':review.tool==='delete_note'?'Deleted note.':review.tool==='save_goal'?'Saved savings goal.':'Saved note.'
  }
  case 'set_alert_threshold': {
   await db.query(`INSERT INTO website_paisa(owner_id,payload) VALUES ($1,
    jsonb_build_object('notes','[]'::jsonb,'imported','[]'::jsonb,'limits','{}'::jsonb,'automation',jsonb_build_object('threshold',$2::int,'reminders','[]'::jsonb)))
    ON CONFLICT(owner_id) DO UPDATE SET payload=website_paisa.payload||jsonb_build_object('automation',
    coalesce(website_paisa.payload->'automation',jsonb_build_object('reminders','[]'::jsonb))||jsonb_build_object('threshold',$2::int)),
    revision=website_paisa.revision+1`,[owner,p.threshold])
   return p.threshold?'Budget alerts set to '+p.threshold+'%.':'Budget alerts turned off.'
  }
  case 'share_expense': {
   const {rows:[item]}=await db.query(`SELECT e.name,e.amount::text FROM expenses e JOIN budgets b ON b.id=e."budgetId"
    JOIN circle_members m ON m.member_id=$1 AND m.circle_id=$3 WHERE b."createdBy"=$1 AND e.id=$2 FOR SHARE OF e,m`,[owner,p.id,p.group])
   if(!item||item.name!==p.title||item.amount!==p.amount)throw Error('Expense or membership changed')
   await a.shareExpense(p.id,p.group)
   return 'Shared '+p.title+'.'
  }
  case 'restore_expense':
   if(p.group)await g.restore(p.group,p.token)
   else await a.restorePersonal(p.token,p.budget)
   return 'Restored '+p.title+'.'
  case 'purge_expense':
   if(p.group)await g.purge(p.group,p.token)
   else await a.purgePersonal(p.token)
   return 'Permanently deleted '+p.title+'.'
  case 'apply_budget_template':
  case 'create_budget':
  case 'update_budget': return writeBudgetPeriod(db,owner,review.tool,p)
  case 'delete_budget': {
   const {rows:[current]}=await db.query('SELECT name,amount FROM budgets WHERE "createdBy"=$1 AND id=$2 FOR UPDATE',[owner,p.id])
   if(!current||normalize(current.name)!==normalize(p.title)||current.amount!==p.previous)throw Error('Budget changed')
   await a.removeBudget(p.id)
   return 'Deleted '+current.name+' budget.'
  }
  case 'edit_expense': return applyExpenseEdit(db,owner,p)
  case 'delete_expense': {
   const result=p.group?await db.query(`SELECT e.purpose AS title,e.amount::text,e.posted AS stamp,e.xmin::text AS version,e.source_expense_id,e.review
    FROM shared_expenses e JOIN circle_members m ON m.circle_id=e.circle_id WHERE e.author=$1 AND m.member_id=$1
    AND e.circle_id=$2 AND e.id=$3 FOR UPDATE OF e FOR SHARE OF m`,[owner,p.group,p.id]):
    await db.query(`SELECT e.name AS title,e.amount::text,e."createdAt" AS stamp FROM expenses e JOIN budgets b ON b.id=e."budgetId"
    WHERE b."createdBy"=$1 AND e.id=$2 FOR UPDATE OF e`,[owner,p.id])
   const row=result.rows[0]
   if(!row||row.title!==p.title||row.amount!==p.amount||(p.group?new Date(row.stamp).toISOString():row.stamp)!==p.stamp)throw Error('Expense changed or unavailable')
   if(p.group)await g.unshare(p.group,p.id,row.version)
   else await a.removeExpense(p.id)
   return 'Moved '+p.title+' to Recycle Bin.'
  }
  default:throw Error('Unknown reviewed action')
 }
}

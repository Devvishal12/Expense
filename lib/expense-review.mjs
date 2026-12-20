export const categories=['Food & Drinks','Transport','Stay','Groceries & Bills','Shopping & Entertainment','Settlement','Other']
export const types=['equal','exact','itemized','settlement']
export const todayIST=()=>new Date(Date.now()+19800000).toISOString().slice(0,10)
export const paise=n=>Math.round(n*100)
export function validDate(d){
 return typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
}
const money=n=>Number.isFinite(n)&&n>=0&&n<1e10&&paise(n)/100===n
export function validExpense(e,members){
 if(!e||typeof e.title!=='string'||!e.title.trim()||e.title.length>100||!validDate(e.date)||
    e.currency!=='INR'||!categories.includes(e.category)||!types.includes(e.splitType)||
    !money(e.totalAmount)||!e.totalAmount||e.needsClarification!==false||
    !Array.isArray(e.unrecognizedMembers)||e.unrecognizedMembers.length)return false
 if((e.category==='Settlement')!==(e.splitType==='settlement'))return false
 for(const [list,key] of [[e.paidBy,'amount'],[e.splits,'owes']]){
  if(!Array.isArray(list)||!list.length||list.length>members.length||
   !list.every(x=>x&&members.includes(x.member)&&money(x[key]))||
   new Set(list.map(x=>x.member)).size!==list.length||
   list.reduce((n,x)=>n+paise(x[key]),0)!==paise(e.totalAmount))return false
 }
 const amounts=e.splits.map(x=>paise(x.owes))
 return e.splitType!=='equal'||Math.max(...amounts)-Math.min(...amounts)<=1
}
export function resize(e,amount){
 const patch={...e,totalAmount:amount}
 if(!money(amount)||!amount)return patch
 if(e.paidBy.length===1)patch.paidBy=[{...e.paidBy[0],amount}]
 if(e.splitType==='equal'||e.splits.length===1){
  const n=e.splits.length
  patch.splits=e.splits.map((x,i)=>({...x,owes:(Math.floor(paise(amount)/n)+(i<paise(amount)%n?1:0))/100}))
 }
 return patch
}

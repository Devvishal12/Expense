import {clean,editPatch} from './voice-expense.mjs'
import {validExpense} from './expense-review.mjs'

const latest=/\b(last|latest|previous|pichla|pichhla|pichle|pichhli)\b|पिछल|आखिरी|आख़िरी|लास्ट/
export function savedSplitIntent(input){
 const q=clean(input)
 return /\b(group (?:expense|kharch\w*|split)|split)\b|ग्रुप (?:का )?(?:पिछला |लास्ट )?(?:खर्च|एक्सपेंस)|ग्रुप (?:का )?स्प्लिट|ग्रुप खर्चा|ग्रुप एक्सपेंस|ग्रुप एक्सपेंसेस|ग्रुप का बिल|ग्रुप बिल|स्प्लिट|स्पलिट|ग्रुप में (?:सेव|जो खर्च)/.test(q)&&
  (latest.test(q)||/\b(edit|change|update|correct|replace|modify|saved|badlo|badal|sudharo)\b|एडिट|बदल|अपडेट|चेंज|सुधार|सेव किया|गलत|नहीं|nahi/.test(q))
}
export function choices(text,rows){
 const q=clean(text)
 const id=q.match(/(?:#|\bid|नंबर)\s*(\d+)/)
 if(id)return rows.filter(x=>x.id===Number(id[1]))
 const named=rows.filter(x=>clean(x.entry.title).length>1&&(' '+q+' ').includes(' '+clean(x.entry.title)+' '))
 const result=named.length?named:rows
 return latest.test(q)?result.slice(0,1):result
}
export function requestedChange(input){
 const q=clean(input).replace(/(?:#|\bid|नंबर)\s*\d+/g,'').replace(/group|ग्रुप/g,'')
 const amount=editPatch(q,{groups:[]})?.amount
 if(amount)return amount
 if(/ (?:नहीं|नही|nahi|nahin|की जगह|ki jagah) /.test(q))return input
 return ''
}
export function savedEntry(row){
 const {purpose:title,amount,review:r,nickname}=row
 const totalAmount=Number(amount)
 return {title,totalAmount,currency:'INR',category:r?.category||'Other',date:r?.date||row.day,
  splitType:r?.splitType||'exact',needsClarification:false,unrecognizedMembers:[],clarificationQuestion:null,
  paidBy:r?r.paidBy.map(({member,amount})=>({member,amount})):[{member:nickname,amount:totalAmount}],
  splits:r?r.splits.map(({member,owes})=>({member,owes})):[{member:nickname,owes:totalAmount}]}
}
export function changedSplit(saved,next,names){
 const old=saved.entry
 if(!validExpense(next,names)||['title','category','date','splitType'].some(k=>old[k]!==next[k]))return false
 if(old.paidBy.length!==next.paidBy.length||old.paidBy.some((x,i)=>x.member!==next.paidBy[i].member))return false
 if(saved.manual)return old.totalAmount!==next.totalAmount&&next.splits.length===1&&next.splits[0].member===old.splits[0].member
 return old.totalAmount!==next.totalAmount||old.splits.length!==next.splits.length||
  old.splits.some(x=>!next.splits.some(y=>x.member===y.member&&x.owes===y.owes))
}
export function previousSplit(saved,hi){
 const e=saved.entry
 return (hi?'पहले ':'Previously ')+'₹'+e.totalAmount+(saved.manual?'':', '+e.splits.map(x=>x.member+' ₹'+x.owes).join(', '))+'. '
}

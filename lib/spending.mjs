export const dateKey = date => date.toISOString().slice(0,10)
export const indiaDate = value => new Date(new Date(value).getTime()+19800000)
export const shift = (d,days=0,months=0) => new Date(Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+months,d.getUTCDate()+days))
export const monthStart = d => shift(d,1-d.getUTCDate())
export const money = n => '₹'+(n/100).toLocaleString('en-IN',{maximumFractionDigits:2})
export const total = rows => rows.reduce((sum,row)=>sum+row.paise,0)
export const format = (d,options) => d.toLocaleDateString('en-IN',{...options,timeZone:'UTC'})

export function analyze(data,anchor,period) {
  const monthly=period==='Monthly', yearly=period==='Yearly'
  const start=yearly?shift(monthStart(anchor),0,-11):monthly?monthStart(anchor):shift(anchor,-6)
  const end=yearly||monthly?shift(monthStart(anchor),0,1):shift(anchor,1)
  const before=shift(start,yearly||monthly?0:-7,yearly?-12:monthly?-1:0)
  const between=(a,b)=>data.filter(e=>e.day>=dateKey(a)&&e.day<dateKey(b))
  const items=between(start,end)
  const bars=[]
  for(let d=start;d<end;){
    const next=yearly?shift(d,0,1):monthly?new Date(Math.min(+shift(d,7),+end)):shift(d,1)
    bars.push({day:dateKey(d),end:dateKey(next),amount:total(between(d,next)),
      label:yearly?format(d,{month:'short'}):monthly?d.getUTCDate()+'–'+shift(next,-1).getUTCDate():format(d,{weekday:'short'})})
    d=next
  }
  const categories=new Map()
  for(const e of items) categories.set(e.category,(categories.get(e.category)??0)+e.paise)
  return {items,bars,spent:total(items),previous:total(between(before,start)),parts:[...categories].sort((a,b)=>b[1]-a[1])}
}

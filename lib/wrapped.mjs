import {money,total,format} from './spending.mjs'

export function periods(rows){
  return [...new Set(rows.flatMap(r=>[r.day.slice(0,7),r.day.slice(0,4)]))].sort().reverse()
}
export function label(key){
  return key.length===4?key:format(new Date(key+'-01'),{month:'long',year:'numeric'})
}
export function highlights(rows,key){
  const items=rows.filter(r=>r.day.startsWith(key+'-'))
  if(!items.length)return []
  const sum=total(items)
  function rank(field){
    const map=new Map()
    for(const r of items)map.set(r[field],(map.get(r[field])||0)+r.paise)
    return [...map].sort((a,b)=>b[1]-a[1])
  }
  const categories=rank('category'),days=rank('day')
  const [name,amount]=categories[0]
  const [peak,value]=days[0]
  const largest=items.reduce((a,b)=>a.paise>=b.paise?a:b)
  const count=items.length+' expense'+(items.length===1?'':'s')
  return [
    {title:'Your spending in '+label(key),value:money(sum),note:count+' across '+days.length+' day'+(days.length===1?'':'s')+' of tracking.'},
    {title:'Your top category',value:name,note:money(amount)+(sum?' · '+Math.round(amount/sum*100)+'% of your spending':''),bars:categories.slice(0,3)},
    {title:'Your biggest day',value:format(new Date(peak),{day:'numeric',month:'long'}),note:'You logged '+money(value)+' on '+format(new Date(peak),{weekday:'long'})+'.'},
    {title:'Your largest expense',value:money(largest.paise),note:largest.name+' · '+largest.category},
    {title:'Your average expense',value:money(Math.round(sum/items.length)),note:count+' in '+categories.length+' categor'+(categories.length===1?'y':'ies')+'.'},
    {title:'Money Wrapped',value:label(key),note:'Your personal recap',stats:[['Total spent',money(sum)],['Expenses',items.length],['Top category',name],['Days tracked',days.length]]}
  ]
}

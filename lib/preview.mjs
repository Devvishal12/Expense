export const members = ['Ananya','Rohan','Meera']
export const groups = [
  { title:'Goa Trip', budget:12000, rows:[
    ['Beachside stay',4200,0], ['Lunch at the shack',1850,1], ['Airport taxi',1200,2], ['Morning coffee',430,1]
  ]},
  { title:'Flatmates', budget:6000, rows:[
    ['Weekly groceries',2350,1], ['Broadband',850,0], ['Electricity bill',1500,2], ['Kitchen supplies',400,0]
  ]},
  { title:'Family Home', budget:13500, rows:[
    ['School supplies',3100,0], ['Monthly groceries',5200,1], ['Family dinner',2400,2], ['Fuel',1900,0]
  ]}
]
export function parseEntry(text){
  const match=text.trim().match(/^(.+?)\s+₹?\s*(\d+(?:,\d{2,3})*(?:\.\d{1,2})?)(?:\s+(by|split with)\s+(\w+))?$/i)
  if(!match)return null
  const [,title,raw,mode,name]=match
  const value=Number(raw.replaceAll(',',''))
  if(!value||value>999999||/\d/.test(title))return null
  const member=name?members.findIndex(m=>m.toLowerCase()===name.toLowerCase()):0
  if(member<0)return null
  if(mode?.toLowerCase()==='split with')return member?[title,value,0,[0,member]]:null
  return [title,value,member]
}

// Keep every paise accounted for, including indivisible three-way splits.
export function ledger(rows){
  const net=[0,0,0]
  const shares=new Map()
  let spent=0
  for(const [,value,payer,people=[0,1,2],review] of rows){
    const amount=Math.round(value*100)
    if(review){
      if(review.splitType!=='settlement')spent+=amount
      for(const x of review.paidBy)net[members.indexOf(x.member)]+=Math.round(x.amount*100)
      for(const x of review.splits)net[members.indexOf(x.member)]-=Math.round(x.owes*100)
      continue
    }
    spent+=amount
    net[payer]+=amount
    const key=people.join(',')
    shares.set(key,(shares.get(key)||0)+amount)
  }
  for(const [key,amount] of shares){
    const people=key.split(',').map(Number)
    people.forEach((person,i)=>{
      net[person]-=Math.floor(amount/people.length)+(i<amount%people.length?1:0)
    })
  }
  const transfers=[]
  net.forEach((_,from)=>{
    while(net[from]<0){
      const to=net.findIndex(v=>v>0)
      const payment=Math.min(-net[from],net[to])
      transfers.push([from,to,payment/100])
      net[from]+=payment
      net[to]-=payment
    }
  })
  return {spent:spent/100,transfers}
}

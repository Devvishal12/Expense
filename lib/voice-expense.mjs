const kinds=[
 [/petrol|पेट्रोल/i,'Petrol',/petrol|fuel|transport|travel|bike|car|पेट्रोल|यात्रा/i],
 [/diesel|डीजल|डीज़ल/i,'Diesel',/diesel|fuel|transport|travel/i],
 [/taxi|cab|auto|uber|टैक्सी|ऑटो/i,'Transport',/transport|travel|cab/i],
 [/lunch|dinner|breakfast|खाना|खाने|नाश्ता|food/i,'Food',/food|meal|खाना/i],
 [/coffee|कॉफी/i,'Coffee',/food|cafe/i],
 [/chai|चाय|\btea\b/i,'Tea',/food|cafe/i],
 [/grocery|groceries|किराना|सब्जी|सब्ज़ी/i,'Groceries',/grocer|food|home/i],
 [/recharge|रिचार्ज/i,'Recharge',/bill|recharge|mobile/i]
]
export const clean=s=>s.toLowerCase().replace(/[०-९]/g,c=>String(c.charCodeAt(0)-2406)).replace(/[,.!?।]+$/g,'').trim()
export function purchase(s){
 const q=clean(s).replace(/(?:दो\s*सौ|do sau|two hundred)/g,'200')
 if(/[?]|कितना|कितने|कितनी|नहीं|मत |कल |पिछले|बचा|सकता|चाहिए|\b(yesterday|tomorrow|how|can|could|should|would|if|don't|not|kitna|nahi|kal|balance|budget|afford)\b/i.test(s))return null
 const numbers=q.match(/\d[\d,]*(?:\.\d+)?/g)
 if(numbers?.length!==1)return null
 const amount=numbers[0].replaceAll(',','')
 if(!/^\d{1,10}(\.\d{1,2})?$/.test(amount)||!+amount)return null
 const kind=kinds.find(([pattern])=>pattern.test(q))
 if(!kind&&!/खर्च|खरीद|जोड़|जोड़|spent|paid|bought|add|kharch|लिया/i.test(q))return null
 const name=kind?.[1]||q.replace(numbers[0],'').replace(/₹|रुपये|रुपए|रुपया|\b(add|expense|today|spent|paid|for|on|i|rupees|rupaye|rs|inr)\b/gi,' ').trim().slice(0,100)
 return name?{name,amount:Number(amount).toFixed(2),match:kind?.[2]}:null
}
const hundreds=['एक|ek|one','दो|do|two','तीन|teen|three','चार|chaar|char|four','पाँच|पांच|paanch|five','छह|छ:|six','सात|saat|seven','आठ|aath|eight','नौ|nau|nine']
function amountText(input){
 let s=input.replace(/₹|रुपये|रुपए|रूपये|रूपए|रुपया|रुपीज़?|\b(?:rupees?|rupaye|rupay|rupaiye|rs|inr)\b\.?/g,' ')
 hundreds.forEach((n,i)=>{s=s.replace(new RegExp('(?:^|\\s)(?:'+n+')\\s*(?:सौ|sau|hundred)(?=\\s|$)','gu'),' '+(i+1)+'00')})
 return s.trim().replace(/\s+/g,' ')
}
function correction(q,d){
 const parts=q.split(/\s+(?:नहीं|नही|nahi[n]?|nai|nahin|की जगह|ki jagah|instead use|बदलकर|से बदलकर)\s+/)
 if(parts.length>2)return null
 let target=parts.at(-1).replace(/^(?:नहीं|नही|nahi[n]?|no|actually|असल में|बल्कि|instead|use)\s+/,'')
 const english=target.match(/^(.+?) (?:not|instead of) .+$/)
 if(english)target=english[1]
 target=target.replace(/^(?:change (?:the )?(?:group|amount) to|change to|switch to|make it|set amount to|amount(?: is)?|it was|रकम|अमाउंट|कीमत|ग्रुप बदलकर|group badal ke) /,'')
 const amount=amountText(target).replace(/ (?:tha|thi|the|hai|थे|था|थी|है|कर दो|करो|kar do|karo|instead)$/,'')
 if(/^(?:\d{1,10}|\d{1,3}(?:,\d{2,3})*,\d{3})(?:\.\d{1,2})?$/.test(amount)){
  const value=Number(amount.replaceAll(',',''))
  if(value>0&&value<1e10&&!d.groups.some(g=>clean(g.title)===target))return {amount:value.toFixed(2)}
  return null
 }
 if(/^(private|personal|only me|keep it private|प्राइवेट|पर्सनल|निजी|सिर्फ मेरे लिए|शेयर मत करो|private rakho|प्राइवेट रखो|private kar do|प्राइवेट कर दो)$/.test(target))return {group:null}
 const ordinal=['first group|group one|group 1|पहला ग्रुप|पहले ग्रुप में|ग्रुप एक|ग्रुप 1|pehla group','second group|group two|group 2|दूसरा ग्रुप|दूसरे ग्रुप में|ग्रुप दो|ग्रुप 2|dusra group','third group|group three|group 3|तीसरा ग्रुप|तीसरे ग्रुप में|ग्रुप तीन|ग्रुप 3'].findIndex(p=>new RegExp('^('+p+')$').test(target))
 if(ordinal>=0)return d.groups[ordinal]?{group:d.groups[ordinal].id}:null
 const name=target.replace(/^(?:group |ग्रुप |share (?:with|in) )/,'').replace(/ (?:में |mein |me )?(?:शेयर (?:करो|कर दो|करना)|share (?:karo|kar do|karna)|कर दो|करो|kar do|instead)$/,'').replace(/ (में|mein|me)$/,'').replace(/ (ग्रुप|group)$/,'')
 const aliases={'कार':'car','फैमिली':'family','फ़ैमिली':'family','होम':'home','दोस्त':'friends','ट्रिप':'trip'}
 const matches=d.groups.filter(g=>[name,target,aliases[name]].includes(clean(g.title)))
 if(matches.length===1)return {group:matches[0].id}
 return null
}
export function decision(input,d){
 const q=clean(input.trim()).replace(/[,，।]+(?!\d)/gu,' ').replace(/\s+/g,' ').trim()
 if(/^(cancel|no|nahi|nahin|रद्द करो|कैंसिल|रहने दो|नहीं|नही|मत करो|cancel karo)$/.test(q))return 'cancel'
 if(!d.unclear&&d.group!==undefined&&d.budget&&/^(yes|yes save it|confirm|save it|haan|han|haan save karo|हाँ|हां|कन्फर्म|हाँ सेव करो|हाँ कर दो|हां कर दो|सेव करो|हां कर दीजिए|हाँ कर दीजिए|हां सेव करो|सेव कर दो)$/.test(q))return 'save'
 const patch=correction(q,d)
 if(patch)return patch
 const budgets=d.budgets.filter(b=>clean(b.name)===q.replace(/^(budget |बजट )/,''))
 if(budgets.length===1)return {budget:budgets[0].id}
 return null
}
export function review(d,hi){
 const b=d.budgets.find(x=>x.id===d.budget)
 const g=d.groups.find(x=>x.id===d.group)
 const header=d.name+', ₹'+Number(d.amount)+'. '
 if(!b)return header+(hi?'कौन सा बजट? ':'Which budget? ')+d.budgets.map(x=>x.name).slice(0,4).join(', ')
 if(d.group===undefined)return header+(hi?'किस ग्रुप में शेयर करूँ, या प्राइवेट रखूँ? ':'Which group should I share it with, or keep it private? ')+d.groups.slice(0,4).map(x=>x.title).join(', ')
 return header+(hi?'आज, बजट '+b.name+' में। '+(g?g.title+' ग्रुप में भी शेयर होगा। ':'सिर्फ आपके लिए। ')+'सेव करूँ? हाँ या नहीं बोलें।':'Today under '+b.name+'. '+(g?'Also share with '+g.title+'. ':'Private only. ')+'Save it? Say yes or no.')
}

const editWords=/\b(edit|update|correct|change|modify|switch|badlo|badal|galat|instead of)\b|बदल|सुधार|गलत|एडिट|चेंज|अपडेट|ठीक कर|की जगह/
const lastWords=/\b(last|latest|previous|pichla|pichle|abhi)\b|पिछल|आखिरी|आख़िरी|अभी|लास्ट/
export function editIntent(input){
 const q=clean(input)
 const context=lastWords.test(q)||/expense|खर्च|kharch|group|ग्रुप|amount|रकम|अमाउंट|\d|private|प्राइवेट/.test(q)||kinds.some(([re])=>re.test(q))
 return editWords.test(q)&&context||/ (?:नहीं|नही|nahi[n]?) .+ (?:में|mein|me)$/.test(q)||/(?:नहीं|नही|\bnahi[n]?\b|\bnot\b)\s+.+/.test(q)&&/\d|group|ग्रुप|private|प्राइवेट/.test(q)||
  lastWords.test(q)&&/कर दो|करो|kar do|karo|share|शेयर|edit|बदलो/.test(q)
}
export function candidates(input,rows){
 const q=clean(input)
 const kind=kinds.find(([re])=>re.test(q))
 const number=q.match(/(?:expense number|expense id|खर्च नंबर|खर्चा नंबर|id|#)\s*(\d+)/)
 if(number)return rows.filter(r=>r.id===+number[1])
 const named=rows.filter(r=>clean(r.name).length>=2&&(' '+q+' ').includes(' '+clean(r.name)+' '))
 let found=kind?rows.filter(r=>kind[0].test(r.name)||r.name===kind[1]):named.length?named:rows
 const before=amountText(q).match(/(\d+(?:\.\d+)?)\s+(?:नहीं|नही|nahi[n]?|की जगह|ki jagah|से|to|se)\s+/)
 if(before)found=found.filter(r=>+r.amount===+before[1])
 if(lastWords.test(q))return found.slice(0,1)
 return found
}
export function editPatch(input,d){
 const q=clean(input.trim()).replace(/[,।]+(?!\d)/g,' ').replace(/\s+/g,' ')
 if(/(?:प्राइवेट कर दो|private kar do|keep it private|make .* private)$/.test(q)&&!/नहीं|not |nahi/.test(q))return {group:null}
 const amount=amountText(q).replace(/(\d),(?=\d{3}\b)/g,'$1')
 const numbers=amount.match(/\d+(?:\.\d+)?/g)||[]
 const groupWord=/ग्रुप|group|प्राइवेट|private|share|शेयर|switch/.test(q)
 const match=amount.match(/(?:नहीं|नही|nahi[n]?|से|se|to|की जगह|ki jagah)\s+(\d+(?:\.\d+)?)(?:\s|$)/)
 if(numbers.length<=2&&!amount.includes(',')&&!groupWord&&!/-\d/.test(q)&&(match||numbers.length===1&&!/(?:number|id|नंबर|#)/.test(q)&&/(?:कर दो|करो|kar do|karo|amount|अमाउंट|रकम|make it|to )/.test(q))){
  const patch=correction(match?.[1]||numbers[0],d)
  if(patch?.amount)return patch
 }
 const part=q.replace(/^.*?(?:group to |group ko |ग्रुप को |ग्रुप बदलकर |switch to |share with |share in |move to |में नहीं |नहीं |nahi |की जगह )/,'')
 const patch=correction(part,d)
 if(patch&&'group' in patch)return patch
 const groups=d.groups.filter(g=>(' '+q+' ').includes(' '+clean(g.title)+' '))
 if(groups.length===1&&groupWord&&!/नहीं|nahi|not|remove|हटा/.test(q))return {group:groups[0].id}
 return null
}
export function edited(d){
 if(!d.original)return false
 const ids=d.original.shared
 return +d.amount!==+d.original.amount||d.group!=='keep'&&(d.group===null?ids.length>0:ids.length!==1||ids[0]!==d.group)
}
export function editReview(d,hi){
 const original=d.original
 const name=id=>{
  const title=d.groups.find(g=>g.id===id)?.title
  return title?title+(d.groups.filter(g=>g.title===title).length>1?' #'+id:''):'#'+id
 }
 const privateLabel=hi?'प्राइवेट':'Private'
 const from=original.shared.map(name).join(', ')||privateLabel
 const to=d.group==='keep'?from:d.group===null?privateLabel:name(d.group)
 const date=new Date(original.createdAt).toLocaleDateString(hi?'hi-IN':'en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',year:'numeric'})
 const old=d.name+', '+date+', ₹'+Number(original.amount)+', '+from+'. '
 if(!edited(d))return old+(hi?'नई रकम या सही ग्रुप बताइए।':'Tell me the new amount or group.')
 return old+(hi?'अब ₹':'Change to ₹')+Number(d.amount)+', '+to+(hi?'। बदलाव सेव करूँ? हाँ या नहीं बोलें।':'. Apply this change? Say yes or no.')
}

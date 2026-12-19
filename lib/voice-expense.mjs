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
export function decision(input,d){
 const q=clean(input.trim()).replace(/[,，]/g,'')
 if(/^(cancel|no|nahi|nahin|रद्द करो|कैंसिल|रहने दो|नहीं|नही|मत करो|cancel karo)$/.test(q))return 'cancel'
 if(d.group!==undefined&&d.budget&&/^(yes|yes save it|confirm|save it|haan|han|haan save karo|हाँ|हां|कन्फर्म|हाँ सेव करो|हाँ कर दो|हां कर दो|सेव करो|हां कर दीजिए|हाँ कर दीजिए|हां सेव करो|सेव कर दो)$/.test(q))return 'save'
 if(/^(private|personal|only me|keep it private|प्राइवेट|पर्सनल|निजी|सिर्फ मेरे लिए|शेयर मत करो|private rakho|प्राइवेट रखो)$/.test(q))return {group:null}
 if(/^(first group|group one|group 1|पहला ग्रुप|ग्रुप एक|ग्रुप 1)$/.test(q)&&d.groups.length)return {group:d.groups[0].id}
 const target=q.replace(/^(group |ग्रुप |share with )/,'').replace(/ (ग्रुप में|में|mein|me|group)( शेयर करो)?$/,'')
 const aliases={'कार':'car','फैमिली':'family','होम':'home','दोस्त':'friends','ट्रिप':'trip'}
 const matches=d.groups.filter(g=>clean(g.title)===target||clean(g.title)===aliases[target])
 if(matches.length===1)return {group:matches[0].id}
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

// Nearest example classifier with inverse document frequency weighting.
// Examples are bundled with the app. No user questions are used for training.
const samples={
  average:['average per expense','mean transaction amount','average kitna hai','औसत खर्च','avg spending'],
  top:['where did i spend most','largest spending category','highest budget spending','sabse zyada kahan kharcha hua','सबसे अधिक खर्च कहाँ','top category'],
  count:['how many transactions','number of expenses','kitni entries hain','कितने खर्च दर्ज हैं','transaction count'],
  balance:['budget kitna bacha hai','remaining budget','balance left','how much can i still spend','बजट कितना बचा है','बाकी रकम'],
  limit:['total budget limit','mera total budget','कुल बजट','how much did i budget'],
  save:['how can i save','reduce my spending','budget tips','paise kaise bachau','bachat kaise karu','बचत कैसे करूँ','cut costs'],
  comparison:['compare with previous period','spending trend','last period difference','pichle se kitna zyada','पिछली अवधि से तुलना','increase or decrease'],
  total:['how much did i spend','total expenses','maine kitna kharch kiya','kitna kharcha hua','कितना खर्च हुआ','total spent'],
  summary:['give me a summary','summarize my spending and suggest one practical step','financial insights','summary batao','खर्च का सारांश']
}
const words=text=>new Set(text.toLowerCase().match(/[\p{L}\p{M}]+/gu)?.filter(w=>!['my','the','a','i','is','hai','ka','me','of','do','and','in'].includes(w)))
const examples=Object.entries(samples).flatMap(([intent,phrases])=>phrases.map(s=>[intent,words(s)]))
const weight=new Map()
for(const [,terms] of examples)for(const term of terms)weight.set(term,(weight.get(term)??0)+1)
for(const [term,n] of weight)weight.set(term,Math.log(1+examples.length/n)**2)
const norm=terms=>Math.sqrt([...terms].reduce((sum,t)=>sum+(weight.get(t)??0),0))

export function classify(text){
  const terms=words(text)
  let best=0.25,choice='unknown'
  for(const [intent,sample] of examples){
    let overlap=0
    for(const t of sample)if(terms.has(t))overlap+=weight.get(t)
    const score=overlap/(norm(terms)*norm(sample))
    if(score>best){choice=intent;best=score}
  }
  return choice
}

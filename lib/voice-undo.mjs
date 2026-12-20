import {clean} from './voice-expense.mjs'

export function undoIntent(input){
 const q=clean(input)
 return /deleted (?:(?:group|personal|private) )?expenses|delete history|डिलीट हिस्ट्री|हटाए गए खर्च|डिलीट किए हुए खर्च|\b(undo|un-delete|undelete|restore|bring (it )?back|wapas lao|wapas le aao|wapis lao|vapas lao)\b|अनडू|अन डू|अंडू|रिस्टोर|रीस्टोर|वापस (लाओ|ला दो|ले आओ|कर दो)/.test(q)
}
export function personalUndo(text){
 return /\b(?:personal|private)\b|पर्सनल|परसनल|निजी|व्यक्तिगत/.test(clean(text))
}

export function undoDecision(text,draft,seen){
 const q=clean(text.trim()).replace(/[,，]/g,' ').replace(/\s+/g,' ').trim()
 if(/^(no|nahi|nahin|cancel|cancel karo|नहीं|नही|रद्द करो|रद्द|कैंसल|कैंसिल|रहने दो|मत करो|वापस मत लाओ|रिस्टोर मत करो)$/.test(q))return 'cancel'
 if(!draft?.undoing||!draft.item||seen!==draft)return 'repeat'
 return /^(yes|confirm|yes restore( it)?|confirm restore|haan|han|haan restore kar do|haan wapas lao|हाँ|हां|(?:हाँ|हां) (?:रिस्टोर कर दो|रीस्टोर कर दो|वापस लाओ|वापस ला दो|कर दो))$/.test(q)?'restore':'repeat'
}
export function undoPrompt(item,hi){
 const detail=(item.deleted?(hi?'हटाया गया ':'Deleted ')+item.deleted+'. ':'')+item.title+', '+item.purpose+', ₹'+Number(item.amount)+', '+item.day+'. '
 if(item.personal)return detail+(hi?'यह खर्च आपके निजी बजट में वापस आएगा। वापस लाऊँ? हाँ या नहीं बोलें।':'This expense will return to your personal budget. Restore it? Say yes or no.')
 const split=item.splits?.map(x=>x.member+' ₹'+x.owes).join(', ')
 return detail+(split?split+'. ':'')+(hi?'यह खर्च सभी ग्रुप सदस्यों को फिर दिखेगा। वापस लाऊँ? हाँ या नहीं बोलें।':'Everyone in the group will see this entry again. Restore it? Say yes or no.')
}

export const pageSize=4
const normalize=text=>clean(text.trim()).replace(/(\d),(?=\d)/g,'$1').replace(/[।,!?]/g,' ').replace(/\s+/g,' ').trim()
const ordinal=['पहला|पहले|pehla|first','दूसरा|दूसरे|dusra|doosra|second','तीसरा|तीसरे|teesra|third','चौथा|चौथे|chautha|fourth']
const aliases={'टी':'tea','चाय':'tea','टैक्सी':'taxi','उबर':'uber','डिनर':'dinner','कैब':'cab','पेट्रोल':'petrol','फैमिली':'family','ट्रिप':'trip','गोवा':'goa','कॉफी':'coffee','लंच':'lunch'}
const normalizeName=text=>normalize(text).normalize('NFC').split(/[^\p{L}\p{M}\p{N}]+/u)
 .map(word=>aliases[word]||word).filter(Boolean).join(' ')
const promptWords=new Set('personal private expense expenses deleted restore undo karo kar do please wapas lao layo vapas bring back my ka ki ke ko kaise पर्सनल परसनल निजी व्यक्तिगत का की के को खर्च खर्चे एक्सपेंस एक्सपेन्स वापस लाओ लाना लाएँ ले आओ ला रिस्टोर रीस्टोर करो कर दो हटाया हटाए डिलीट किया हुआ'.split(' '))
const personalName=text=>normalizeName(text).split(' ').filter(word=>!promptWords.has(word)&&!/^[0-9]+$/.test(word)).join(' ')

export function undoMatches(text,all,page=0){
 const q=normalize(text).split(' ').map(w=>aliases[w]||w).join(' ')
 const selection=q.replace(/^(?:restore |undo )/,'').replace(/ (?:वापस लाओ|रिस्टोर करो|restore karo|wapas lao)$/,'')
 const rank=ordinal.findIndex(x=>new RegExp('^('+x+')( वाला| वाली| one| खर्च| expense)?$').test(selection))
 if(rank>=0)return all.slice(page*pageSize+rank,page*pageSize+rank+1)
 const number=selection.match(/^(?:number |नंबर |option |विकल्प )?(\d+)(?: वाला| वाली)?$/)
 if(number&&Number(number[1])>0&&Number(number[1])<=all.length){
  const i=Number(number[1])-1
  return [all[i]]
 }
 const id=q.match(/(?:#|\bid |आईडी )\s*(\d+)/)
 if(id)return all.filter(x=>x.expense===Number(id[1]))
 const date=q.match(/\d{4}-\d{2}-\d{2}/)?.[0]
 const amount=q.replace(date||'','').replace(/\d+\s*(days?|दिन|din)/g,'').match(/\d+(?:\.\d+)?/)
 let rows=all
 if(date)rows=rows.filter(x=>x.day===date||x.deleted.startsWith(date))
 if(amount)rows=rows.filter(x=>Number(x.amount)===Number(amount[0]))
 if(all.length&&all.every(row=>row.personal)){
  const name=personalName(q.replace(date||'','').replace(/\d+(?:\.\d+)?\s*(?:rupees?|rupaye|रुपये|रुपए)?/g,''))
  if(name){
   const exact=rows.filter(row=>personalName(row.purpose)===name)
   if(exact.length)return exact
   return rows.filter(row=>{
    const purpose=personalName(row.purpose)
    return purpose&&(' '+purpose+' ').includes(' '+name+' ')
   })
  }
 }
 for(const key of ['title','purpose']){
  const matches=rows.filter(x=>(' '+q+' ').includes(' '+normalize(x[key])+' '))
  if(matches.length)rows=matches
 }
 if(/\b(latest|last deleted|sabse naya)\b|सबसे हाल/.test(q)&&!/(days?|दिन|din)/.test(q))return rows.slice(0,1)
 return rows
}

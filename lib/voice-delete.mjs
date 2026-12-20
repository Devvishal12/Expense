import {clean} from './voice-expense.mjs'
import {choices} from './saved-split.mjs'

export function deleteIntent(text){
 const q=clean(text)
 if(/(?:from (?:the )?split|split se|स्प्लिट से|सदस्य|member)/.test(q))return false
 return /\b(delete|remove|erase|hatao|hata do|hataana|hatana|mita do|mitao)\b|डिलीट|डिलिट|हटा|मिटा/.test(q)&&
  /\b(group|split|shared)\b|ग्रुप|समूह|स्प्लिट|शेयर्ड/.test(q)&&
  /expense|kharch|split|entry|bill|खर्च|एक्सपेंस|एक्सपेन|एंट्री|बिल|स्प्लिट/.test(q)
}
export function rejectDelete(text){
 return /\b(all|every|both|sab|saare|mat|don't|not|nahi|never)\b|सभी|सारे|दोनों|मत |नहीं|नही /.test(clean(text))
}
export function deleteChoices(text,rows){
 const q=clean(text)
 const amount=q.match(/(?:₹\s*|rs\.?\s*)([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s*(?:रुप|rup|rs|वाला|wala)/)
 if(amount)rows=rows.filter(r=>r.entry.totalAmount===Number((amount[1]||amount[2]).replaceAll(',','')))
 return choices(q,rows)
}
export function deleteDecision(q,draft,seen){
 const text=clean(q.trim()).replace(/[,，]/g,' ').replace(/\s+/g,' ').trim()
 if(/^(no|nahi|nahin|cancel|cancel karo|नहीं|नही|रद्द करो|रद्द|कैंसल|कैंसिल|रहने दो|मत करो|डिलीट मत करो|मत हटाओ)$/.test(text))return 'cancel'
 if(!draft?.deleting||!draft.saved||draft!==seen)return 'repeat'
 return /^(yes|yes delete|yes delete it|confirm delete|haan|han|haan delete karo|haan delete kar do|हाँ|हां|(?:हाँ|हां) (?:डिलीट (?:करो|कर दो)|हटा दो|मिटा दो|कर दो))$/.test(text)?'delete':'repeat'
}
export function deletePrompt({group,saved},hi){
 const {title,totalAmount,date}=saved.entry
 const info=group.title+', '+title+', ₹'+totalAmount+', '+date+'. '
 const note=saved.linked?(hi?'आपका निजी खर्च रहेगा। ':'Your personal expense will stay. '):''
 return info+note+(hi?'सभी सदस्यों के लिए यह खर्च ग्रुप से हटाऊँ? हाँ या नहीं बोलें।':'Delete this expense for everyone in this group? Say yes or no.')
}

import {clean} from './voice-expense.mjs'

export function undoIntent(input){
 const q=clean(input)
 return /\b(undo|un-delete|undelete|restore|bring (it )?back|wapas lao|wapas le aao|wapis lao|vapas lao)\b|अनडू|अन डू|अंडू|रिस्टोर|रीस्टोर|वापस (लाओ|ला दो|ले आओ|कर दो)/.test(q)
}
export function undoDecision(text,draft,seen){
 const q=clean(text.trim()).replace(/[,，]/g,' ').replace(/\s+/g,' ').trim()
 if(/^(no|nahi|nahin|cancel|cancel karo|नहीं|नही|रद्द करो|रद्द|कैंसल|कैंसिल|रहने दो|मत करो|वापस मत लाओ|रिस्टोर मत करो)$/.test(q))return 'cancel'
 if(!draft?.undoing||!draft.item||seen!==draft)return 'repeat'
 return /^(yes|confirm|yes restore( it)?|confirm restore|haan|han|haan restore kar do|haan wapas lao|हाँ|हां|(?:हाँ|हां) (?:रिस्टोर कर दो|रीस्टोर कर दो|वापस लाओ|वापस ला दो|कर दो))$/.test(q)?'restore':'repeat'
}
export function undoPrompt(item,hi){
 const detail=item.title+', '+item.purpose+', ₹'+Number(item.amount)+', '+item.day+'. '
 const split=item.splits?.map(x=>x.member+' ₹'+x.owes).join(', ')
 return detail+(split?split+'. ':'')+(hi?'यह खर्च सभी ग्रुप सदस्यों को फिर दिखेगा। वापस लाऊँ? हाँ या नहीं बोलें।':'Everyone in the group will see this entry again. Restore it? Say yes or no.')
}

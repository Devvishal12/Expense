const writeRequest=/\b(?:add|apply|move|split|create|rename|restore|share|revoke|save|purge|delete|remove|edit|update|set|generate|join|invite|banao|hatao|badlo|badal|karo|kar do|paid|de diye|de diya)\b|बनाओ|बना दो|हटाओ|हटा दो|बदल|करो|कर दो|जोड़|दिए|दिये/u
export function toolRequest(question){
 const q=question.trim().toLowerCase()
 return writeRequest.test(q)&&!/\b(?:how|why|should|don.t|do not|nahi|nahin)\b|कैसे|क्यों|नहीं|मत\s/u.test(q)
}
export function workspaceToolIntent(question){
 return /\b(?:workspace|group|members?|invite|budget|templates?|move|payer|search|filter|category|breakdown|open|navigate|recycle bin|invoices?|notes?|goals?|reminders?|settings|analytics|transactions|expenses?|settle|settlement|upi|owes|balance|splits?|de diye|de diya)\b|ग्रुप|बजट|सदस्य|खोल|ढूँढ/u.test(question.trim().toLowerCase())
}

export function toolConfirmation(text){
 const q=text.toLowerCase().replace(/[,.!?।]+/gu,' ').trim().replace(/\s+/gu,' ')
 if(/^(?:yes|confirm|yes save it|haan|haan save karo|haan kar do|हाँ|हां|हाँ सेव करो|हां सेव करो|हाँ कर दो|हां कर दो)$/.test(q))return 'save'
 if(/^(?:cancel|cancel karo|no|nahi|नहीं|रद्द करो|मत करो)$/.test(q))return 'cancel'
 return null
}

export const preferWorkspaceTool = question =>
 /\b(?:search|filter|copy|export|download|open|navigate|switch to|breakdown|compare|preview|pace|safe.to.spend)\b|खोल|ढूँढ/u.test(question.toLowerCase())
export const nonExpenseToolAction = question =>
 /^(?:please\s+)?(?:add|log|record)\s+(?:a\s+|new\s+)?(?:member|budget|group|settlement)\b/iu.test(question.trim())

export const budgetPeriodRequest = question =>
 /\b(?:budget summary|budget balance|budget usage|remaining budget|left in my budget|daily pace|safe.to.spend)\b|बजट का सार|बजट में कितना बाकी/iu.test(question)

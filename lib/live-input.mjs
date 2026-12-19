// Input and output transcripts arrive independently. Consume a user utterance
// once at the response boundary, without waiting for all generated audio.
export function liveInput(ui){
 let text='',blocked=false
 function clear(){text='';blocked=false}
 function accept(c){
  if(c.inputTranscription?.text){
   blocked ||= ui.blocked()
   text+=c.inputTranscription.text
   ui.heard(text)
  }
  if(!text)return false
  const review=ui.reviewing(text)
  const boundary=c.inputTranscription?.finished||c.modelTurn?.parts?.some(p=>p.inlineData?.data)||
   c.outputTranscription?.text||c.generationComplete||c.turnComplete
  if(!boundary)return review
  const input=text.trim()
  const deliver=review&&input&&!blocked&&!ui.blocked()
  clear()
  if(deliver)ui.onTurn(input)
  return review
 }
 return {accept,clear}
}

// A yes bundled with another command must never approve either change.
export function mixedDecision(input){
 const q=input.toLowerCase().trim().replace(/[.!?।,]+$/g,'')
 const yes='(?:हाँ|हां|haan|han|yes|confirm|कन्फर्म)'
 if(/^(?:yes save it|haan save karo|हाँ सेव करो|हाँ कर दो|हां कर दो|हां कर दीजिए|हाँ कर दीजिए|हां सेव करो)$/.test(q))return false
 return new RegExp('^'+yes+'[\\s,.!।]+.+|.+[\\s,.!।]+'+yes+'$').test(q)||
  /[।!?]|\.(?!\d)/.test(q)
}

// Input and output transcripts arrive independently. Consume a user utterance
// once at the response boundary, without waiting for all generated audio.
export function liveInput(ui,{waitForTranscript=false}={}){
 let text='',snapshot,timer
 function clear(){clearTimeout(timer);text='';snapshot=undefined}
 function accept(c){
  if(c.inputTranscription?.text){
   if(!text)snapshot=ui.review()
   text+=c.inputTranscription.text
   ui.heard(text)
  }
  if(!text)return false
  const review=ui.reviewing(text)
  const boundary=c.inputTranscription?.finished||c.turnComplete||(!waitForTranscript&&(
   c.modelTurn?.parts?.some(p=>p.inlineData?.data)||c.outputTranscription?.text||c.generationComplete
  ))
  // A final transcript can arrive after the model already ended its turn.
  // Only settle punctuated, stable speech. Never turn unfinished text into yes.
  if(!boundary){
   if(c.inputTranscription?.text){
    clearTimeout(timer)
    if(!waitForTranscript&&review&&/[।.!?]$/.test(text.trim())){
     timer=setTimeout(()=>accept({turnComplete:true}),650)
    }
   }
   return review
  }
  const input=text.trim()
  const seen=snapshot
  clear()
  if(review&&input)ui.onTurn(input,seen)
  return review
 }
 return {accept,clear}
}

// A yes bundled with another command must never approve either change.
export function mixedDecision(input){
 const q=input.toLowerCase().trim().replace(/[.!?।,]+$/g,'')
 const yes='(?:हाँ|हां|haan|han|yes|confirm|कन्फर्म)'
 const approval=q.replace(/[,，]+/gu,' ').replace(/\s+/g,' ')
 if(/^(?:yes save it|haan save karo|हाँ सेव करो|हाँ कर दो|हां कर दो|हां कर दीजिए|हाँ कर दीजिए|हां सेव करो)$/.test(approval))return false
 return new RegExp('^'+yes+'[\\s,.!।]+.+|.+[\\s,.!।]+'+yes+'$').test(q)||
  /[।!?]|\.(?!\d)/.test(q)
}

// Serialize voice turns with buttons so subsequent edits see committed data.
export function orderedTurns(run,onError){
 let tail=Promise.resolve()
 return (...args)=>tail=tail.then(()=>run(...args)).catch(onError)
}

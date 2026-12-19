import test from 'node:test'
import assert from 'node:assert/strict'
import {liveInput,mixedDecision} from '../lib/live-input.mjs'
test('rapid user turns are consumed once before model turnComplete',()=>{
 const turns=[]
 let busy=false
 const input=liveInput({blocked:()=>busy,heard(){},reviewing:()=>true,onTurn:q=>turns.push(q)})
 const say=text=>input.accept({inputTranscription:{text}})
 say('दो सौ नहीं');say(' तीन सौ')
 input.accept({modelTurn:{parts:[{inlineData:{data:'audio'}}]}})
 say('हाँ।')
 input.accept({turnComplete:true})
 input.accept({interrupted:true})
 say('last expense ka group change karo')
 input.accept({outputTranscription:{text:'ok'}})
 input.accept({turnComplete:true})
 busy=true;say('yes');busy=false
 input.accept({turnComplete:true})
 say('हाँ');input.clear();input.accept({turnComplete:true})
 assert.deepEqual(turns,['दो सौ नहीं तीन सौ','हाँ।','last expense ka group change karo'])
})
test('combined approvals and corrections cannot commit',()=>{
 for(const q of ['हां। लास्ट एक्सपेंस का ग्रुप चेंज करो।','amount 400 kar do haan','yes, switch to family','दूसरा ग्रुप। हाँ।'])assert.ok(mixedDecision(q))
 for(const q of ['हाँ।','हाँ कर दो','yes save it','200 nahi 300.50 rupaye','पहला ग्रुप'])assert.equal(mixedDecision(q),false)
})

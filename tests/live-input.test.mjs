import test from 'node:test'
import assert from 'node:assert/strict'
import {liveInput,mixedDecision,orderedTurns} from '../lib/live-input.mjs'
test('rapid user turns are consumed once before model turnComplete',()=>{
 const turns=[]
 let busy=false
 const input=liveInput({review:()=>busy?null:1,heard(){},reviewing:()=>true,onTurn:(q,seen)=>turns.push([q,seen])})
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
 assert.deepEqual(turns,[['दो सौ नहीं तीन सौ',1],['हाँ।',1],['last expense ka group change karo',1],['yes',null]])
})
test('combined approvals and corrections cannot commit',()=>{
 for(const q of ['हां। लास्ट एक्सपेंस का ग्रुप चेंज करो।','amount 400 kar do haan','yes, switch to family','दूसरा ग्रुप। हाँ।'])assert.ok(mixedDecision(q))
 for(const q of ['हाँ।','हाँ कर दो','yes save it','200 nahi 300.50 rupaye','पहला ग्रुप'])assert.equal(mixedDecision(q),false)
})
test('commands arriving during database writes keep their order and original review',async()=>{
 const log=[]
 let release
 const saving=new Promise(resolve=>{release=resolve})
 const queue=orderedTurns(async(q,seen)=>{
  if(q==='save')await saving
  log.push([q,seen])
 },assert.fail)
 queue('save',1)
 queue('last expense ka group change karo',null)
 const done=queue('हाँ',null)
 await Promise.resolve()
 assert.deepEqual(log,[])
 release()
 await done
 assert.deepEqual(log,[['save',1],['last expense ka group change karo',null],['हाँ',null]])
})
test('late completed input settles once and discard cancels pending approval',async()=>{
 const turns=[]
 const make=()=>liveInput({review:()=>1,heard(){},reviewing:()=>true,onTurn:q=>turns.push(q)})
 const yes={inputTranscription:{text:'हाँ।'}}
 const late=make(),cancelled=make(),normal=make(),partial=make()
 late.accept({turnComplete:true});late.accept(yes)
 cancelled.accept(yes);cancelled.clear()
 normal.accept(yes);normal.accept({turnComplete:true})
 partial.accept({inputTranscription:{text:'हाँ'}})
 await new Promise(resolve=>setTimeout(resolve,720))
 late.accept({turnComplete:true})
 assert.deepEqual(turns,['हाँ।','हाँ।'])
})

test('a comma in a standalone Hindi confirmation is not a second command',()=>{
 assert.equal(mixedDecision('हाँ, सेव करो।'),false)
 assert.equal(mixedDecision('हाँ, Vishal में बदलो'),true)
})

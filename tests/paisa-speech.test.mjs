import {test} from 'node:test'
import assert from 'node:assert/strict'
import {paisaSpeech} from '../lib/paisa-speech.mjs'
import {liveInput} from '../lib/live-input.mjs'
import {liveSetup} from '../lib/live-setup.mjs'

test('spoken rupees and paise are distinct and entry count is spoken naturally',()=>{
 assert.equal(paisaSpeech('₹594.02 · 3 entries','hi-IN'),'५९४ रुपये और २ पैसे। ३ खर्च')
 assert.equal(paisaSpeech('₹214 · 1 entries','en-IN'),'214 rupees. 1 entry')
 assert.equal(paisaSpeech('₹1,214.50, yesterday','en-IN'),'1214 rupees and 50 paise, yesterday')
 assert.equal(paisaSpeech('−₹1.01','hi-IN'),'माइनस १ रुपया और १ पैसा')
})
test('Gemini audio boundaries do not dispatch a partial ledger question',()=>{
 const turns=[]
 const input=liveInput({review:()=>null,reviewing:()=>true,heard:()=>{},onTurn:q=>turns.push(q)},{waitForTranscript:true})
 input.accept({inputTranscription:{text:'मैंने एक group बनाया है '}})
 input.accept({modelTurn:{parts:[{inlineData:{data:'dummy'}}]},outputTranscription:{text:'Wrong guess'}})
 assert.deepEqual(turns,[])
 input.accept({inputTranscription:{text:'उस group का नाम क्या है?',finished:true}})
 input.accept({turnComplete:true})
 assert.deepEqual(turns,['मैंने एक group बनाया है उस group का नाम क्या है?'])
 assert.doesNotMatch(JSON.stringify(liveSetup(true)),/Snapshot|allExpenses|read-only personal totals/)
})

test('Gemini speech uses the grounded script and returns playable PCM WAV',async()=>{
 const {ttsRequest,ttsAudio}=await import('../lib/paisa-tts.mjs')
 const payload=ttsRequest('Goa · ₹594.02', 'hi-IN')
 assert.equal(payload.generationConfig.speechConfig.voiceConfig.voice,'Kore')
 assert.match(payload.contents[0].parts[0].text,/Goa। ५९४ रुपये और २ पैसे/)
 const pcm=Buffer.from([1,0,2,0])
 const value=ttsAudio({candidates:[{content:{parts:[{inlineData:{mimeType:'audio/L16;codec=pcm;rate=24000',data:pcm.toString('base64')}}]}}]})
 const wav=Buffer.from(value.data,'base64')
 assert.equal(value.mime,'audio/wav')
 assert.equal(wav.toString('ascii',0,4),'RIFF')
 assert.equal(wav.readUInt32LE(24),24000)
 assert.deepEqual(wav.subarray(44),pcm)
 const wavAudio=ttsAudio({candidates:[{content:{parts:[{inlineData:{mimeType:'audio/wav',data:pcm.toString('base64')}}]}}]})
 assert.equal(wavAudio.mime,'audio/wav')
 assert.equal(wavAudio.data,pcm.toString('base64'))
 assert.equal(ttsAudio({}),null)
})

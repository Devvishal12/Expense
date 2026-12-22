import test from 'node:test'
import assert from 'node:assert/strict'
import {setTimeout as wait} from 'node:timers/promises'
import {connectLive} from '../app/_components/geminiLive.mjs'

test('Gemini Live reconnects on socket failure, drops old transcripts and releases the microphone',async(t)=>{
 const sockets=[],events=[],turns=[]
 let stopped=0,closed=0
 t.mock.method(globalThis,'btoa',data=>Buffer.from(data,'binary').toString('base64'))
 const globals={
  navigator:{mediaDevices:{getUserMedia:async()=>({getTracks:()=>[{stop(){stopped++}}]})}},
  AudioContext:class {audioWorklet={addModule:async()=>{}};async resume(){};createMediaStreamSource(){return {connect(){}}};async close(){closed++}},
  AudioWorkletNode:class {port={};connect(){};disconnect(){}},
  WebSocket:class {
   constructor(url){this.url=url;sockets.push(this)}
   send(){}
   close(){}
   receive(data){this.onmessage({data:JSON.stringify(data)})}
  },
 }
 for(const [name,value] of Object.entries(globals)){
  const previous=Object.getOwnPropertyDescriptor(globalThis,name)
  Object.defineProperty(globalThis,name,{value,configurable:true})
  t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name])
 }
 let tickets=0
 const session=connectLive(false,{
  ready:resumed=>events.push(resumed?'resumed':'ready'),reconnecting:()=>events.push('reconnecting'),
  fail:reason=>events.push(reason),end:reason=>events.push(reason),
  review:()=>({draft:'fixture'}),heard:()=>{},onTurn:q=>turns.push(q),
 },async()=>({token:'auth_tokens/ticket-'+(++tickets),model:'models/gemini-live-1'}))
 try{
  await wait(10)
  sockets[0].onopen()
  sockets[0].receive({setupComplete:{}})
  sockets[0].receive({serverContent:{inputTranscription:{text:'partial'}}})
  sockets[0].onerror()
  sockets[0].receive({serverContent:{inputTranscription:{text:' old'},turnComplete:true}})
  await wait(650)
  assert.equal(sockets.length,2)
  assert.notEqual(sockets[0].url,sockets[1].url)
  sockets[1].receive({setupComplete:{}})
  sockets[1].receive({serverContent:{inputTranscription:{text:'new question',finished:true}}})
  assert.deepEqual(events,['ready','reconnecting','resumed'])
  assert.deepEqual(turns,['new question'])
 }finally{session.close()}
 assert.equal(stopped,1)
 assert.equal(closed,1)
})

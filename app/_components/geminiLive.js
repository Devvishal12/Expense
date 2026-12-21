import {liveInput} from '@/lib/live-input.mjs'
import {liveTicket} from '@/app/voice'

export function connectLive(hi,ui){
 const ctx=new AudioContext()
 let ws,stream,mic,closed=false,paused=false,ready=false,timeout,idle
 const input=liveInput({...ui,reviewing:()=>true},{waitForTranscript:true})

 function close(){
  if(closed)return
  closed=true
  input.clear()
  clearTimeout(timeout);clearTimeout(idle)
  if(mic){mic.port.onmessage=null;mic.disconnect()}
  stream?.getTracks().forEach(t=>t.stop())
  ws?.close()
  ctx.close().catch(()=>{})
 }
 function fail(reason){
  if(closed)return
  close()
  ui.fail(reason)
 }
 function resetIdle(){
  clearTimeout(idle)
  idle=setTimeout(()=>{close();ui.end('Paused after silence.')},90000)
 }
 function receive(event){
  if(closed)return
  try{
   const message=JSON.parse(typeof event.data==='string'?event.data:new TextDecoder().decode(event.data))
   if(message.error)return fail('service')
   if(message.setupComplete){
    clearTimeout(timeout)
    ready=true
    resetIdle()
    ui.ready()
    return
   }
   if(message.serverContent){
    resetIdle()
    if(!paused)input.accept(message.serverContent)
   }
  }catch{fail('audio')}
 }
 async function open(){
  await ctx.resume()
  const audio=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
  if(closed){audio.getTracks().forEach(t=>t.stop());return}
  stream=audio
  const [ticket]=await Promise.all([liveTicket(hi),ctx.audioWorklet.addModule('/paisa-mic.js')])
  if(closed)return
  if(!ticket.token)return fail(ticket.error||'authorization')
  mic=new AudioWorkletNode(ctx,'paisa-mic')
  ctx.createMediaStreamSource(stream).connect(mic)
  mic.connect(ctx.destination)
  ws=new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token='+encodeURIComponent(ticket.token))
  ws.binaryType='arraybuffer'
  timeout=setTimeout(()=>fail('connection timeout'),12000)
  ws.onopen=()=>{if(!closed)ws.send(JSON.stringify({setup:{model:ticket.model}}))}
  ws.onmessage=receive
  ws.onclose=e=>fail(/quota|resource.exhausted|rate limit/i.test(e.reason)?'quota':'connection '+e.code)
  mic.port.onmessage=({data})=>{
   if(closed||paused||!ready||ws.readyState!==1)return
   if(ws.bufferedAmount>512000)return fail('slow connection')
   ws.send(JSON.stringify({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:btoa(String.fromCharCode(...new Uint8Array(data)))}}}))
  }
 }
 open().catch(e=>fail(e.name==='NotAllowedError'?'permission':'startup'))
 return {close,discard:input.clear,pause(value){paused=value;if(value)input.clear()}}
}

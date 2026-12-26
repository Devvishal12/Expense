import {liveInput} from '../../lib/live-input.mjs'

export function connectLive(hi,ui,liveTicket){
 const ctx=new AudioContext()
 let ws,stream,mic,closed=false,paused=false,ready=false,timeout,idle,retry,retries=0,resuming=false,connectedAt=0
 const input=liveInput({...ui,reviewing:()=>true},{waitForTranscript:true})

 function close(){
  if(closed)return
  closed=true
  input.clear()
  clearTimeout(timeout);clearTimeout(idle);clearTimeout(retry)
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
 function recover(reason){
  if(closed||retry)return
  if(connectedAt&&Date.now()-connectedAt>30000)retries=0
  connectedAt=0
  if(reason==='quota'||retries>=2)return fail(reason)
  ready=false
  resuming=true
  retries++
  input.clear()
  clearTimeout(timeout);clearTimeout(idle)
  const old=ws
  ws=null
  old?.close()
  ui.reconnecting()
  retry=setTimeout(()=>{
   retry=null
   connect().catch(()=>recover('connection unavailable'))
  },retries*500)
 }
 function resetIdle(){
  clearTimeout(idle)
  idle=setTimeout(()=>{close();ui.end('Paused after silence.')},90000)
 }
 function receive(event){
  if(closed)return
  try{
   const message=JSON.parse(typeof event.data==='string'?event.data:new TextDecoder().decode(event.data))
   if(message.error)return recover(/quota|resource.exhausted|rate.limit|429/i.test(JSON.stringify(message.error))?'quota':'service')
   if(message.goAway)return recover('session expiring')
   if(message.setupComplete){
    clearTimeout(timeout)
    ready=true
    connectedAt=Date.now()
    resetIdle()
    ui.ready(resuming)
    return
   }
   if(message.serverContent){
    resetIdle()
    if(!paused)input.accept(message.serverContent)
   }
  }catch{recover('invalid audio response')}
 }
 async function open(){
  await ctx.resume()
  const audio=await navigator.mediaDevices.getUserMedia({audio:{channelCount:1,echoCancellation:true,noiseSuppression:true,autoGainControl:true}})
  if(closed){audio.getTracks().forEach(t=>t.stop());return}
  stream=audio
  await ctx.audioWorklet.addModule('/paisa-mic.js')
  if(closed)return
  mic=new AudioWorkletNode(ctx,'paisa-mic')
  ctx.createMediaStreamSource(stream).connect(mic)
  mic.connect(ctx.destination)
  connect().catch(()=>recover('connection unavailable'))
  let lastMeter=0
  mic.port.onmessage=({data})=>{
   if(closed||paused||!ready||ws?.readyState!==1)return
   if(ws.bufferedAmount>128000)return recover('slow connection')
   if(!(data instanceof ArrayBuffer)||!data.byteLength||data.byteLength>4096)return
   try{
    ws.send(JSON.stringify({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:btoa(String.fromCharCode(...new Uint8Array(data)))}}}))
   }catch{recover('audio send failed')}
   // Sample only a local scalar for the visible meter, after sending the original audio.
   if(ui.level && performance.now()-lastMeter>100 && data.byteLength%2===0){
    lastMeter=performance.now()
    let peak=0
    for(const sample of new Int16Array(data))peak=Math.max(peak,Math.abs(sample))
    ui.level(Math.min(1,peak/9500))
   }
  }
 }
 async function connect(){
  const ticket=await liveTicket(hi)
  if(closed)return
  if(!ticket.token){
   if(ticket.error==='daily limit'||/429/.test(ticket.error||''))return fail('quota')
   if(/token 5\d\d/.test(ticket.error||''))return recover('Gemini unavailable')
   return fail(ticket.error||'authorization')
  }
  const socket=new WebSocket('wss://generativelanguage.googleapis.com/ws/google.ai.generativelanguage.v1beta.GenerativeService.BidiGenerateContentConstrained?access_token='+encodeURIComponent(ticket.token))
  ws=socket
  socket.binaryType='arraybuffer'
  timeout=setTimeout(()=>recover('connection timeout'),12000)
  socket.onopen=()=>{
   if(closed||ws!==socket)return
   try{socket.send(JSON.stringify({setup:{model:ticket.model}}))}
   catch{recover('setup send failed')}
  }
  socket.onmessage=event=>{if(ws===socket)receive(event)}
  socket.onerror=()=>{if(ws===socket)recover('network error')}
  socket.onclose=e=>{if(ws===socket)recover(/quota|resource.exhausted|rate limit/i.test(e.reason)?'quota':'connection '+e.code)}
 }
 open().catch(e=>fail(e.name==='NotAllowedError'?'permission':'startup'))
 return {close,discard:input.clear,pause(value){paused=value;if(value)input.clear()}}
}

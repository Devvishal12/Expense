import {liveTicket} from '@/app/voice'

export function connectLive(hi,ui){
 const ctx=new AudioContext()
 let ws,stream,mic,ready=false,closed=false,until=0,timeout,idle,muted=false
 let transcript='',question='',newTurn=true
 const playing=new Set()
 const send=data=>ws.send(JSON.stringify(data))
 function silence(){
  for(const node of playing)node.stop()
  playing.clear()
  until=0
  ui.speaking(false)
 }
 function close(){
  if(closed)return
  closed=true
  clearTimeout(timeout);clearTimeout(idle)
  if(mic){mic.port.onmessage=null;mic.disconnect()}
  stream?.getTracks().forEach(t=>t.stop())
  ws?.close()
  silence()
  ctx.close().catch(()=>{})
 }
 function fail(reason){
  if(closed)return
  close();ui.fail(reason)
 }
 function resetIdle(){
  clearTimeout(idle)
  idle=setTimeout(()=>{close();ui.end('Paused after silence.')},90000)
 }
 function play(part){
  const pcm=new Int16Array(Uint8Array.from(atob(part.data),c=>c.charCodeAt(0)).buffer)
  if(!pcm.length||muted)return
  const rate=Number(part.mimeType?.match(/rate=(\d+)/)?.[1])||24000
  const buffer=ctx.createBuffer(1,pcm.length,rate)
  const float=buffer.getChannelData(0)
  for(let i=0;i<pcm.length;i++)float[i]=pcm[i]/32768
  const node=ctx.createBufferSource()
  node.buffer=buffer;node.connect(ctx.destination)
  playing.add(node);ui.speaking(true)
  node.onended=()=>{if(playing.delete(node)&&!playing.size&&!closed)ui.speaking(false)}
  until=Math.max(ctx.currentTime+.015,until)
  node.start(until);until+=buffer.duration
 }
 function receive(event){
  if(closed)return
  try{
   const msg=JSON.parse(typeof event.data==='string'?event.data:new TextDecoder().decode(event.data))
   if(msg.error)return fail('service')
   if(msg.setupComplete){
    clearTimeout(timeout);ready=true;resetIdle()
    ui.ready()
    send({realtimeInput:{text:hi?'एक छोटी सी नमस्ते कहकर पूछो कि मैं क्या जानना चाहता हूँ।':'Briefly greet me and ask how you can help.'}})
    timeout=setTimeout(()=>fail('audio timeout'),18000)
    return
   }
   const c=msg.serverContent
   if(!c)return
   resetIdle()
   if(c.interrupted){silence();muted=false;newTurn=true;question=''}
   if(c.inputTranscription?.text){
    if(newTurn){question='';transcript='';newTurn=false}
    question+=c.inputTranscription.text;ui.heard(question)
   }
   if(question&&ui.reviewing(question))muted=true
   if(c.outputTranscription?.text&&!muted){
    transcript+=c.outputTranscription.text;ui.reply(transcript)
   }
   for(const p of c.modelTurn?.parts||[]){
    if(p.inlineData?.data){clearTimeout(timeout);play(p.inlineData)}
   }
   if(c.turnComplete){
    const input=question.trim()
    muted=false;newTurn=true;transcript='';question=''
    if(input&&!ui.blocked()&&ui.reviewing(input)){
     silence()
     ui.onTurn(input)
    }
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
  ws.onopen=()=>{if(!closed)send({setup:{model:ticket.model}})}
  ws.onmessage=receive
  ws.onclose=e=>fail('connection '+e.code)
  mic.port.onmessage=({data})=>{
   if(!closed&&ready&&!ui.blocked()&&ws.readyState===1&&ws.bufferedAmount<64000)
    send({realtimeInput:{audio:{mimeType:'audio/pcm;rate=16000',data:btoa(String.fromCharCode(...new Uint8Array(data)))}}})
  }
 }
 open().catch(e=>fail(e.name==='NotAllowedError'?'permission':'startup'))
 return {close,discard(){question='';silence()},interrupt(){muted=true;silence()}}
}

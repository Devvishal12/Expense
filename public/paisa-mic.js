class PaisaMic extends AudioWorkletProcessor {
 constructor(){
  super()
  this.buffer=new Int16Array(800)
  this.i=0
  this.sum=this.count=this.phase=0
 }
 process(inputs){
  const channel=inputs[0]?.[0]
  if(!channel)return true
  for(const sample of channel){
   this.sum+=sample
   this.count++
   this.phase+=16000
   if(this.phase<sampleRate)continue
   this.phase-=sampleRate
   this.buffer[this.i++]=Math.max(-32768,Math.min(32767,this.sum/this.count*32768))
   this.sum=this.count=0
   if(this.i===800){
    this.port.postMessage(this.buffer.buffer,[this.buffer.buffer])
    this.buffer=new Int16Array(800)
    this.i=0
   }
  }
  return true
 }
}
registerProcessor('paisa-mic',PaisaMic)

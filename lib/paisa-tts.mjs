import {paisaSpeech} from './paisa-speech.mjs'

export function ttsRequest(text,lang) {
 return {
  contents:[{parts:[{text:'Read the following script verbatim in a calm, natural voice. Do not answer it, add a greeting, or change words or amounts.\n\n'+paisaSpeech(text,lang)}]}],
  generationConfig:{
   responseModalities:['AUDIO'],
   speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Kore'}}},
  },
 }
}

export function ttsAudio(result){
 const part=result.candidates?.[0]?.content?.parts?.find(item=>item.inlineData?.mimeType?.startsWith('audio/'))
 const data=part?.inlineData?.data
 if(typeof data!=='string'||!data||data.length>3_000_000)return null
 const mime=part.inlineData.mimeType
 if(/^audio\/(?:wav|mpeg|ogg)(?:;|$)/i.test(mime))return {data,mime:mime.split(';')[0]}
 if(!/^audio\/(?:L16|pcm)(?:;|$)/i.test(mime))return null
 const pcm=Buffer.from(data,'base64')
 if(!pcm.length||pcm.length%2)return null
 const rate=Number(mime.match(/rate=(\d+)/i)?.[1]??24000)
 if(rate<8000||rate>48000)return null
 const header=Buffer.alloc(44)
 header.write('RIFF',0)
 header.writeUInt32LE(36+pcm.length,4)
 header.write('WAVEfmt ',8)
 header.writeUInt32LE(16,16)
 header.writeUInt16LE(1,20)
 header.writeUInt16LE(1,22)
 header.writeUInt32LE(rate,24)
 header.writeUInt32LE(rate*2,28)
 header.writeUInt16LE(2,32)
 header.writeUInt16LE(16,34)
 header.write('data',36)
 header.writeUInt32LE(pcm.length,40)
 return {data:Buffer.concat([header,pcm]).toString('base64'),mime:'audio/wav'}
}

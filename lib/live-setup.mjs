export function liveSetup(hi){
 return {
  model:'models/gemini-live-1',
  generationConfig:{responseModalities:['AUDIO']},
  realtimeInputConfig:{automaticActivityDetection:{silenceDurationMs:320,prefixPaddingMs:160}},
  inputAudioTranscription:{},
  systemInstruction:{parts:[{text:'The Expense app uses this connection for microphone transcription. Its server answers every account question. Do not greet, answer questions, claim access to any data, or perform actions. Keep generated output minimal. The expected input language is '+(hi?'Hindi or Hinglish':'English or Hinglish')+'.'}]}
 }
}

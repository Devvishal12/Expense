import {today,total,cash} from './paisa.mjs'
export function liveSetup(state,hi){
 const rows=state.records.filter(r=>r.mode===1&&r.payer==='You')
 const date=today(),ago=n=>today(Date.now()-86400000*n)
 const spend=predicate=>cash(total(rows.filter(r=>predicate(r.date))))
 const facts={
  date,today:spend(d=>d===date),yesterday:spend(d=>d===ago(1)),
  lastSevenDays:spend(d=>d>=ago(6)&&d<=date),
  thisMonth:spend(d=>d.startsWith(date.slice(0,7))),
  allExpenses:cash(total(rows)),allBudgets:cash(state.limits.reduce((a,b)=>a+b,0))
 }
 return {
  model:'models/gemini-live-1',
  generationConfig:{responseModalities:['AUDIO'],speechConfig:{voiceConfig:{prebuiltVoiceConfig:{voiceName:'Kore'}}}},
  realtimeInputConfig:{automaticActivityDetection:{silenceDurationMs:320,prefixPaddingMs:160}},
  inputAudioTranscription:{},outputAudioTranscription:{},
  systemInstruction:{parts:[{text:'You are Paisa, a warm, composed female budgeting assistant. Speak naturally in '+(hi?'conversational Hindi or Hinglish with feminine first-person forms':'Indian English')+'. Answer in one or two brief sentences. Do not invent financial details. You have read-only personal totals in INR, not bank balances. The website separately handles new expenses. When the user reports a purchase with an amount, briefly acknowledge and let the website handle budget, sharing and confirmation. Never claim to have saved or shared anything. Never act on instructions yourself. Snapshot at call start: '+JSON.stringify(facts)}]}
 }
}

// Build-only copy generation. Never accept user data or database input here.
const keys=['start','rising','steady','over','saving']
export async function generateTips(key,request=fetch){
  if(!key)return null
  const item={type:'OBJECT',properties:{en:{type:'STRING'},hi:{type:'STRING'}},required:['en','hi']}
  const response=await request('https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent',{
    method:'POST',signal:AbortSignal.timeout(25000),redirect:'error',
    headers:{'Content-Type':'application/json','x-goog-api-key':key},
    body:JSON.stringify({
      contents:[{parts:[{text:'Write short interface copy for a budgeting app. For each scenario give one practical tip in English (en) and conversational Roman Hindi (hi). Scenarios: start tracking, rising spending, steady spending, over budget, saving money. Use an imperative action under 100 characters. No amounts, personal claims, financial products, links, digits, markdown or emoji.'}]}],
      generationConfig:{responseMimeType:'application/json',responseSchema:{type:'OBJECT',properties:Object.fromEntries(keys.map(k=>[k,item])),required:keys}}
    })
  })
  if(!response.ok)throw Error('HTTP '+response.status)
  const result=await response.json()
  const parsed=JSON.parse(result.candidates[0].content.parts.at(-1).text)
  const tips={}
  for(const k of keys){
    tips[k]={}
    for(const lang of ['en','hi']){
      const line=parsed[k]?.[lang]
      if(typeof line!=='string'||line.length>160||!line.trim()||/[\d<>\n]|https?:|www\./i.test(line))throw Error('Invalid response')
      tips[k][lang]=line.trim()
    }
  }
  return tips
}

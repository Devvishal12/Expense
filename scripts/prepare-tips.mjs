import {writeFile} from 'node:fs/promises'
import {generateTips} from './gemini-tips.mjs'

let tips=null
try{
  tips=await generateTips(process.env.GEMINI_API_KEY)
  console.log(tips?'Gemini tips ready':'Local tips only — no Gemini key')
}catch(error){
  console.warn('Gemini tips unavailable',/^HTTP \d+$/.test(error.message)?error.message:'request or validation failed')
}
await writeFile(new URL('../lib/tips.generated.json',import.meta.url),JSON.stringify(tips??{}))

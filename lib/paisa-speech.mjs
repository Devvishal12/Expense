const whole = (value,hi)=>new Intl.NumberFormat(hi?'hi-IN-u-nu-deva':'en-IN',{useGrouping:false}).format(value)

export function paisaSpeech(text,language){
 const hi=language.startsWith('hi')
 return text.replace(/([−-])?₹(\d+(?:,\d+)*)(?:\.(\d{1,2}))?(?!\d|,\d|\.\d)/gu,(_,minus,integral,fraction)=>{
  const rupees=Number(integral.replaceAll(',',''))
  const paise=Number((fraction??'').padEnd(2,'0'))
  const sign=minus?(hi?'माइनस ':'minus '):''
  const unit=hi?(rupees===1?' रुपया':' रुपये'):(rupees===1?' rupee':' rupees')
  return sign+whole(rupees,hi)+unit+(paise?(hi?' और ':' and ')+whole(paise,hi)+(hi?(paise===1?' पैसा':' पैसे'):(paise===1?' paisa':' paise')):'')
 }).replace(/(\d+)\s+खर्च/gu,(_,count)=>whole(Number(count),hi)+' खर्च').replace(/\s*·\s*/gu,hi?'। ':'. ')
   .replace(/\b(\d+)\s+(?:entries|entry)\b/giu,(_,count)=>hi?whole(Number(count),hi)+' खर्च':count+(count==='1'?' entry':' entries'))
}

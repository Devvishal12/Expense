// Web Speech has no gender field. Prefer known voice names and allow manual selection.
const preferred=/\b(female|swara|kalpana|lekha|aditi|heera|neerja|veena|raveena|kajal|samantha|serena|sonia|jenny|aria|ava|zira|susan|moira|hazel|victoria|karen|allison|joanna|sara|siri female)\b/i
export function voicesFor(voices,lang){
 const locale=v=>v.lang.toLowerCase().replaceAll('_','-')
 const score=v=>Number(preferred.test(v.name))*20+Number(locale(v)===lang.toLowerCase())*8+Number(/natural|neural|premium|enhanced/i.test(v.name))*4+Number(!!v.localService)*2+Number(!!v.default)
 return voices.filter(v=>locale(v).split('-')[0]===lang.slice(0,2)).sort((a,b)=>score(b)-score(a))
}
export function selectVoice(voices,lang,choice){
 const list=voicesFor(voices,lang)
 return list.find(v=>v.voiceURI===choice)||list[0]
}

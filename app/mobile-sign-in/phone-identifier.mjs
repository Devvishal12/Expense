export function phoneIdentifier(country, phone){
 const prefix=country.trim()
 const digits=phone.replace(/[\s().-]/g,'')
 if(!/^\+?[1-9]\d{0,2}$/.test(prefix)||!/^\+?\d+$/.test(digits))return null
 const callingCode=prefix.startsWith('+')?prefix:'+'+prefix
 const number=digits.startsWith('+')?digits:callingCode+digits
 if(!number.startsWith(callingCode))return null
 if(callingCode==='+91'&&!/^\+91\d{10}$/.test(number))return null
 return /^\+[1-9]\d{7,14}$/.test(number)?number:null
}

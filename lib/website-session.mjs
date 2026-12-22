const encoder = new TextEncoder()
export const websiteSessionCookie = 'expense_web_session'
export const websiteSessionAge = 7 * 24 * 60 * 60
const binding = (user, session, expires) => encoder.encode(JSON.stringify(['expense-website-qr-v1',user,session,expires]))

async function key(secret){
 return crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign','verify'])
}

export async function issueWebsiteSession(secret,user,session){
 if(!secret||!user||!session)throw Error('Website session unavailable')
 const expires=Math.floor(Date.now()/1000)+websiteSessionAge
 const signed=await crypto.subtle.sign('HMAC',await key(secret),binding(user,session,expires))
 const hex=Array.from(new Uint8Array(signed),byte=>byte.toString(16).padStart(2,'0')).join('')
 return expires+'.'+hex
}

export async function verifyWebsiteSession(secret,user,session,value){
 if(!secret||!user||!session||typeof value!=='string'||!/^\d{10}\.[a-f0-9]{64}$/.test(value))return false
 const [stamp,signature]=value.split('.')
 const expires=Number(stamp)
 if(expires<=Math.floor(Date.now()/1000))return false
 const bytes=Uint8Array.from(signature.match(/../g),pair=>parseInt(pair,16))
 return crypto.subtle.verify('HMAC',await key(secret),bytes,binding(user,session,expires))
}

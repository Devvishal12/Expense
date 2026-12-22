import {createHash,randomBytes} from 'node:crypto'

const sha256 = value => createHash('sha256').update(value)
export const validAndroidChallenge = value => typeof value === 'string' && /^[A-Za-z0-9_-]{43}$/.test(value)
export const androidChallenge = verifier => sha256(verifier).digest('base64url')
export const androidGrantDigest = (code, challenge) => sha256('android-login:'+code+':'+challenge).digest('hex')
export const androidGrant = () => randomBytes(32).toString('base64url')

import test from 'node:test'
import assert from 'node:assert/strict'
import {androidGrant,androidChallenge,androidGrantDigest,validAndroidChallenge} from '../lib/android-login.mjs'

test('Android login grant requires the original device verifier',()=>{
 const verifier='dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk'
 const challenge=androidChallenge(verifier)
 assert.equal(challenge,'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM')
 const code=androidGrant()
 assert.ok(validAndroidChallenge(code))
 assert.equal(androidGrantDigest(code,challenge),androidGrantDigest(code,androidChallenge(verifier)))
 assert.notEqual(androidGrantDigest(code,challenge),androidGrantDigest(code,androidChallenge(androidGrant())))
 assert.notEqual(androidGrantDigest(code,challenge),androidGrantDigest(androidGrant(),challenge))
 assert.equal(validAndroidChallenge('https://other-site.example'),false)
})

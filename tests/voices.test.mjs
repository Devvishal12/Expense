import {test} from 'node:test'
import assert from 'node:assert/strict'
import {selectVoice} from '../lib/voices.mjs'
const voices=['Ravi','Swara','Neerja','Samantha'].map((name,i)=>({name,voiceURI:name,lang:['hi_IN','hi-IN','en-IN','en-US'][i]}))
test('Paisa prefers female voices by language and respects a manual choice',()=>{
 assert.equal(selectVoice(voices,'hi-IN').name,'Swara')
 assert.equal(selectVoice(voices,'en-IN').name,'Neerja')
 assert.equal(selectVoice(voices,'en-IN','Samantha').name,'Samantha')
 assert.equal(selectVoice(voices,'hi-IN','Neerja').name,'Swara')
 assert.equal(selectVoice([],'hi-IN'),undefined)
})

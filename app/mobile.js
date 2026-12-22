'use server'
import {auth} from '@clerk/nextjs/server'
import {database} from '@/lib/database'
import {randomBytes,createHash} from 'node:crypto'
import {androidGrant,androidGrantDigest,validAndroidChallenge} from '@/lib/android-login.mjs'
import {snapshot} from '@/lib/cloud.mjs'

async function identity(){
 const a=await auth()
 if(!a.userId||!a.sessionId)throw Error('Sign in first')
 return a
}
export async function connect(){
 const {userId,sessionId}=await identity()
 const code=randomBytes(18).toString('base64url')
 const db=database()
 await db.query('DELETE FROM mobile_access WHERE expires<now() OR (owner_id=$1 AND pairing)',[userId])
 await db.query("INSERT INTO mobile_access(digest,owner_id,sid,pairing,expires) VALUES ($1,$2,$3,true,now()+interval '3 minutes')",[createHash('sha256').update(code).digest('hex'),userId,sessionId])
 return code
}
export async function completeAndroidSignIn(challenge){
 if(!validAndroidChallenge(challenge))throw Error('Invalid sign-in request')
 const {userId,sessionId}=await identity()
 const code=androidGrant()
 const db=database()
 await db.query('DELETE FROM mobile_access WHERE owner_id=$1 AND pairing AND expires<now()',[userId])
 await db.query("INSERT INTO mobile_access(digest,owner_id,sid,pairing,expires) VALUES ($1,$2,$3,true,now()+interval '2 minutes')",
  [androidGrantDigest(code,challenge),userId,sessionId])
 return code
}
export async function disconnect(){
 const {userId}=await identity()
 await database().query('DELETE FROM mobile_access WHERE owner_id=$1',[userId])
}
export async function accountView(){
 const {userId}=await identity()
 return snapshot(database(),userId)
}

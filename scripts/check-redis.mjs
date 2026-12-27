import {randomUUID} from 'node:crypto'
import {checkLimit} from '../lib/redis-limit.mjs'
import {closeRedis} from '../lib/redis-direct.mjs'

// Exercise the same cache path as production, without real identities or Neon writes.
if (process.env.REDIS_URL || process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL) {
  const probe = randomUUID()
  let misses = 0
  const check = () => checkLimit('probe', probe, 0, 20, async () => {
    misses++
    return false
  })
  try {
    await check()
    await check()
    if (misses === 1) console.log('Redis check passed: temporary write and cache hit')
    else console.warn('Redis check unavailable: database fallback active')
  } finally {
    closeRedis()
  }
}

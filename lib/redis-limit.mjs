import {directCommand} from './redis-direct.mjs'
import {createHmac} from 'node:crypto'

// Only cache denials. A miss, outage or eviction must never grant a request.
export async function checkLimit(scope, identity, window, ttl, checkDatabase) {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL
  const token = process.env.UPSTASH_REDIS_REST_URL
    ? process.env.UPSTASH_REDIS_REST_TOKEN : process.env.KV_REST_API_TOKEN
  const direct = process.env.REDIS_URL
  const useRest = token && /^https:\/\/[a-z0-9.-]+\/?$/i.test(url || '')
  if (!useRest && !/^rediss?:\/\//i.test(direct || '')) return checkDatabase()

  const digest = createHmac('sha256', useRest ? token : direct).update(identity).digest('hex')
  const key = ['expense', process.env.VERCEL_ENV || 'local', 'limit-v1', scope, window, digest].join(':')
  async function command(args) {
    try {
      if (!useRest) return await directCommand(direct, args)
      const res = await fetch(url, {
        method: 'POST', cache: 'no-store', redirect: 'error',
        headers: {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'},
        body: JSON.stringify(args), signal: AbortSignal.timeout(350)
      })
      if (res.ok) return (await res.json()).result
    } catch {
      // Avoid logging credentials, identifiers or provider response bodies.
    }
    return null
  }
  if (await command(['GET', key]) === 'blocked') return false
  const allowed = await checkDatabase()
  if (!allowed) await command(['SET', key, 'blocked', 'EX', ttl])
  return allowed
}

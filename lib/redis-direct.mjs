import Redis from 'ioredis'

let client
let retryAt = 0

// Share one connection per warm instance. Do not queue retries during an outage.
export async function directCommand(url, args) {
  if (Date.now() < retryAt) return null
  if (!client || client.status === 'end') {
    client = new Redis(url, {
      connectTimeout: 1200, commandTimeout: 1500,
      retryStrategy: () => null, maxRetriesPerRequest: 0,
      enableReadyCheck: false, autoResendUnfulfilledCommands: false
    })
    client.on('error', () => { retryAt = Date.now() + 10000 })
  }
  const connection = client
  try {
    return await connection.call(...args)
  } catch {
    retryAt = Date.now() + 10000
    connection.disconnect()
    return null
  }
}

export function closeRedis() {
  client?.disconnect()
  client = undefined
}

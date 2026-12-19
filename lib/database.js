import { Pool } from 'pg'

let pool
export function database() {
  if (!process.env.DATABASE_URL) throw new Error('Missing DATABASE_URL')
  pool ??= new Pool({ connectionString: process.env.DATABASE_URL, max: 4 })
  return pool
}

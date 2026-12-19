import { auth } from '@clerk/nextjs/server'
import { circles } from '@/lib/ledger.mjs'
import { database } from '@/lib/database'

export async function GET() {
  const {userId} = await auth()
  if (!userId) return new Response(null, {status:401})
  const activity = await circles(database(),userId).activity()
  return Response.json({userId,activity}, {headers:{'Cache-Control':'private, no-store'}})
}

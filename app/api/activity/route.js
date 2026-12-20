import { auth } from '@clerk/nextjs/server'
import { circles, ledger } from '@/lib/ledger.mjs'
import { database } from '@/lib/database'
import { today } from '@/lib/paisa.mjs'
import { emptyAutomation, websiteAlerts } from '@/lib/website-alerts.mjs'

export async function GET() {
  const {userId} = await auth()
  if (!userId) return new Response(null, {status:401})
  const db=database()
  const [activity,prefs]=await Promise.all([
    circles(db,userId).activity(),
    db.query("SELECT payload->'automation' AS automation FROM website_paisa WHERE owner_id=$1",[userId])
  ])
  const settings=prefs.rows[0]?.automation??emptyAutomation
  const budgets=settings.threshold?await ledger(db,userId).budgets():[]
  return Response.json({userId,activity,alerts:websiteAlerts(settings,budgets,today())}, {
    headers:{'Cache-Control':'private, no-store'}
  })
}

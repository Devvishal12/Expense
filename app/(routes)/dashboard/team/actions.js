'use server'

import { auth, currentUser } from '@clerk/nextjs/server'
import { revalidatePath } from 'next/cache'
import { claims } from '@/lib/ledger.mjs'
import { database } from '@/lib/database'

export async function processClaim(previous, form) {
  const session = await auth()
  if (!session.orgId || session.orgId !== form.get('org')) return 'Team changed. Refresh the page.'
  const team = claims(database(), session)
  try {
    if (form.get('decision') === 'submit') {
      const user = await currentUser()
      const email = user?.primaryEmailAddress
      if (user?.id !== session.userId || email?.verification?.status !== 'verified')
        return 'Verify your primary email before submitting.'
      await team.submit({name: form.get('name'), amount: form.get('amount')}, email.emailAddress)
    } else {
      await team.review(form.get('id'), form.get('decision'), form.get('note'))
    }
  } catch {
    return 'Could not save. Check your inputs or refresh for the latest status.'
  }
  revalidatePath('/dashboard/team')
  return ''
}

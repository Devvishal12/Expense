'use server'
import { auth } from '@clerk/nextjs/server'
import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { database } from '@/lib/database'
import { circles } from '@/lib/ledger.mjs'

export async function updateGroup(previous, form) {
  const { userId } = await auth()
  const account = circles(database(), userId)
  const get = key => form.get(key)
  const group = get('group')
  let target
  try {
    switch(get('action')) {
      case 'create': target = await account.create(get('title'),get('nick')); break
      case 'join': target = await account.join(get('code'),get('nick')); break
      case 'invite': await account.invite(group); break
      case 'share': await account.share(group,{name:get('name'),amount:get('amount')}); break
      case 'unshare': await account.unshare(group,get('expense')); break
      case 'deleteGroup': await account.deleteGroup(group,get('confirmation')); break
      case 'remove': await account.remove(group,get('member')); break
      default: return 'Unknown action'
    }
  } catch (error) {
    if (get('action') === 'deleteGroup') return 'Could not delete this group. Check the name and refresh.'
    if (get('action') === 'join') return error.code === '23505'
      ? 'Already a member or nickname taken.' : 'Check your invite code. It may have expired or been used.'
    return 'Could not save. Check your details and refresh.'
  }
  revalidatePath('/dashboard/groups')
  if (get('action') === 'deleteGroup') redirect('/dashboard/groups')
  if (target) redirect('/dashboard/groups?g='+target.circle_id)
  return ''
}

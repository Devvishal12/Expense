'use client'
import { useActionState } from 'react'
import { processClaim } from './actions'

export default function ClaimForm({org, id}) {
  const [error, action, pending] = useActionState(processClaim, '')
  return <form action={action} className="mt-4">
    <input type="hidden" name="org" value={org}/>
    <fieldset disabled={pending} className="flex flex-wrap gap-3 text-sm disabled:opacity-50 [&_input]:border [&_input]:rounded-lg [&_input]:p-3 [&_button]:px-5 [&_button]:py-3 [&_button]:rounded-lg [&_button]:cursor-pointer">
      {id ? <>
        <input type="hidden" name="id" value={id}/>
        <input name="note" className="grow" aria-label="Review note" placeholder="Note (required to reject)" maxLength={300}/>
        <button name="decision" value="approved" className="bg-teal-800 text-white">Approve</button>
        <button name="decision" value="rejected" className="bg-rose-50 text-rose-800">Reject</button>
      </> : <>
        <input required className="grow" name="name" placeholder="Purpose, e.g. client travel" aria-label="Expense purpose" maxLength={100}/>
        <input required name="amount" type="number" min="0.01" max="9999999999.99" step="0.01" placeholder="Amount (₹)" aria-label="Amount in rupees"/>
        <button name="decision" value="submit" className="bg-indigo-600 text-white">Submit expense</button>
      </>}
    </fieldset>
    {error && <p role="alert" className="mt-2 text-rose-800">{error}</p>}
  </form>
}

const validToken = value => typeof value==='string' && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(value)

export async function openInvoice(db,token) {
  if(!validToken(token)) return null
  const result=await db.query('SELECT token,issued,expires,entries FROM invoice_links WHERE token=$1 AND expires>now()',[token])
  return result.rows[0] ?? null
}

export function invoices(db,owner) {
  if(!owner) throw new Error('Sign in required')
  return {
    async create(ids) {
      if(!Array.isArray(ids) || !ids.length || ids.some(id=>!Number.isSafeInteger(id)||id<=0)) throw new Error('Invalid selection')
      const result=await db.query(`INSERT INTO invoice_links(owner_id,entries)
        SELECT $1,jsonb_agg(jsonb_build_object('name',e.name,'amount',e.amount::text,
          'createdAt',e."createdAt",'category',b.name) ORDER BY selected.position)
        FROM unnest($2::int[]) WITH ORDINALITY AS selected(id,position)
        JOIN expenses e ON selected.id=e.id JOIN budgets b ON e."budgetId"=b.id
        WHERE b."createdBy"=$1
        HAVING count(DISTINCT e.id)=cardinality($2::int[])
        RETURNING token,issued,expires,jsonb_array_length(entries) AS count`,[owner,ids])
      if(!result.rows.length) throw new Error('Selection unavailable')
      return result.rows[0]
    },
    async list() {
      return (await db.query(`SELECT token,issued,expires,jsonb_array_length(entries) AS count
        FROM invoice_links WHERE owner_id=$1 AND expires>now() ORDER BY issued DESC`,[owner])).rows
    },
    async revoke(token) {
      if(!validToken(token))return false
      return (await db.query('DELETE FROM invoice_links WHERE owner_id=$1 AND token=$2 RETURNING token',[owner,token])).rows.length===1
    }
  }
}

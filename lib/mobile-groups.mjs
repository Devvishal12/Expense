import {circles,ledger} from './ledger.mjs'

export async function changeMobileGroup(db,user,body){
 const group=circles(db,user)
 switch(body.action){
  case 'create': return group.create(body.title,body.nick)
  case 'join': return group.join(body.code,body.nick)
  case 'invite': return group.invite(body.group)
  case 'add_expense': return group.share(body.group,{name:body.name,amount:body.amount})
  case 'share_personal': return ledger(db,user).shareExpense(body.expense,body.group)
  case 'delete_expense': return group.unshare(body.group,body.expense)
  case 'remove_member': return group.remove(body.group,body.member)
  case 'delete_group': return group.deleteGroup(body.group,body.title)
  case 'budget': {
   if(!Number.isSafeInteger(body.limit)||body.limit<=0||body.limit>999999999999)throw Error('Invalid budget')
   const {rowCount}=await db.query(`SELECT c.id FROM circles c JOIN circle_members m ON m.circle_id=c.id
    WHERE c.id=$2 AND c.owner_id=$1 AND m.member_id=$1 FOR UPDATE OF c FOR SHARE OF m`,[user,body.group])
   if(!rowCount)throw Error('Unavailable')
   await db.query(`INSERT INTO website_paisa(owner_id,payload) VALUES ($1,jsonb_build_object('notes','[]'::jsonb,'imported','[]'::jsonb,'limits',jsonb_build_object($2::text,$3::bigint)))
    ON CONFLICT(owner_id) DO UPDATE SET payload=website_paisa.payload||jsonb_build_object('limits',
    coalesce(website_paisa.payload->'limits','{}'::jsonb)||jsonb_build_object($2::text,$3::bigint)),
    revision=website_paisa.revision+1`,[user,String(body.group),body.limit])
   return {}
  }
  default: throw Error('Invalid group action')
 }
}

import {snapshot} from './cloud.mjs'
import {answerPaisa,spendingQuestion} from './paisa-questions.mjs'

export async function ledgerAnswer(db,owner,question,scope=0){
 if(!owner)throw Error('Sign in required')
 if(!spendingQuestion(question))return null
 const [{state},{rows:[settings]}]=await Promise.all([
  snapshot(db,owner),
  db.query(`SELECT
    (SELECT payload FROM website_paisa WHERE owner_id=$1) AS personal,
    (SELECT jsonb_object_agg(c.id,p.payload->'limits'->(c.id::text))
       FROM circle_members m JOIN circles c ON c.id=m.circle_id
       JOIN website_paisa p ON p.owner_id=c.owner_id
       WHERE m.member_id=$1) AS limits`,[owner])
 ])
 if(scope&&!state.groups.some(group=>group.id===scope))return 'This group is no longer available.'
 return answerPaisa(question,state,{...settings?.personal,limits:settings?.limits},scope)
}

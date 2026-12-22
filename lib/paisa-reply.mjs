import {explicitWorkspaceAdd,workspaceLookup} from './voice-expense.mjs'
import {dispatchPaisaTool,paisaToolDeclarations} from './paisa-tools.mjs'
import {toolRequest,workspaceToolIntent,preferWorkspaceTool,nonExpenseToolAction,budgetPeriodRequest} from './paisa-tool-intent.mjs'
import {ledgerAnswer} from './paisa-ledger.mjs'
import {allowQuestion} from './assistant.mjs'
import {workspaceContext,askWorkspaces,exactWorkspaceAnswer} from './paisa-workspaces.mjs'

export async function replyInWorkspace(db,userId,question,scope=0,previous='',getProfile=async()=>null){
 if(!userId)throw Error('Sign in required')
 if(typeof question!=='string'||!question.trim()||question.length>600||
   !Number.isSafeInteger(scope)||scope<0||scope>2147483647||
   typeof previous!=='string'||previous.length>600)return null
 const writable=explicitWorkspaceAdd(question)&&!nonExpenseToolAction(question)
 const periodSummary=!writable&&!toolRequest(question)&&budgetPeriodRequest(question)
 const useTools=workspaceToolIntent(question)||preferWorkspaceTool(question)
 if(!writable&&!periodSummary&&!workspaceLookup(question)&&(!useTools||!toolRequest(question)&&!preferWorkspaceTool(question))){
  const exact=await ledgerAnswer(db,userId,question,scope,previous)
  if(exact)return {answer:exact}
 }
 const profile=await getProfile().catch(()=>null)
 const names=[profile?.fullName,profile?.firstName,profile?.username].filter(Boolean)
 const context=await workspaceContext(db,userId,{name:names[0],aliases:names})
 if(!context.workspaces.some(w=>w.id===scope))return {error:'This workspace is no longer available.'}
 if(periodSummary)return dispatchPaisaTool(db,userId,{...context,selectedScope:scope},question,{name:'budget_summary',args:{}})
 const exact=!writable&&exactWorkspaceAnswer(context,question,scope)
 if(!await allowQuestion(db,'workspace:'+userId))return exact?{answer:exact}:
  {error:'Paisa reached its daily Gemini limit. Try again after midnight IST.'}
 try{
  const data={...context,selectedScope:scope}
  const result=await askWorkspaces(data,question,previous,writable,undefined,useTools||writable?paisaToolDeclarations:[])
  if(result?.toolCall)return await dispatchPaisaTool(db,userId,data,question,result.toolCall)
  if(result)return result
 }catch{}
 if(exact)return {answer:exact}
 if(writable)return {error:'Gemini could not prepare the expense. Nothing was saved.',unavailable:true}
 const fallback=await ledgerAnswer(db,userId,question,scope,previous)
 return {answer:fallback||'Gemini could not look up that expense. Try again or check your transactions.'}
}


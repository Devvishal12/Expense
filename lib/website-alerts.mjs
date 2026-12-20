export const emptyAutomation = { threshold: 0, reminders: [] }

export function validAutomation(value) {
  return value && [0,80,100].includes(value.threshold) &&
    Array.isArray(value.reminders) && value.reminders.length<=30 &&
    new Set(value.reminders.map(item=>item?.id)).size===value.reminders.length &&
    value.reminders.every(item=>item && typeof item.id==='string' &&
      /^[a-f0-9-]{36}$/.test(item.id) && typeof item.label==='string' &&
      (item.template===undefined || validTemplate(item.template)) && item.label.trim().length>0 && item.label.length<=80 &&
      validDay(item.start) && (item.done===null || validDay(item.done)))
}

function validTemplate(value) {
  return value && Number.isSafeInteger(value.budget) && value.budget>0 &&
    typeof value.amount==='string' && /^\d{1,10}(\.\d{1,2})?$/.test(value.amount) &&
    Number(value.amount)>0
}

export function validDay(value) {
  return typeof value==='string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value
}

function occurrence(month,day) {
  const [year,index]=month.split('-').map(Number)
  const end=new Date(Date.UTC(year,index,0)).getUTCDate()
  return month+'-'+String(Math.min(day,end)).padStart(2,'0')
}

export function reminderDates(item,today) {
  const day=Number(item.start.slice(8))
  const month=today.slice(0,7)
  const current=occurrence(month,day)
  const [year,index]=month.split('-').map(Number)
  const adjacent=offset=>new Date(Date.UTC(year,index-1+offset,1)).toISOString().slice(0,7)
  const latest=current<=today?current:occurrence(adjacent(-1),day)
  const due=latest>=item.start && (item.done===null || latest>item.done)?latest:null
  const upcoming=current>today?current:occurrence(adjacent(1),day)
  return {due,next:due??(item.start>upcoming?item.start:upcoming)}
}

export function websiteAlerts(settings,budgets,today) {
  const threshold=settings.threshold
  const limits=threshold?budgets.filter(b=>Number(b.amount)>0&&b.totalSpend*100>=Number(b.amount)*threshold)
    .map(b=>({id:'budget-'+b.id+'-'+(b.totalSpend>=Number(b.amount)?100:threshold),label:b.name,
      percent:Math.floor(100*b.totalSpend/Number(b.amount))})): []
  const reminders=settings.reminders.flatMap(item=>{
    const {due}=reminderDates(item,today)
    return due?[{id:item.id+'-'+due,reminderId:item.id,label:item.label,due}]:[]
  })
  return {limits,reminders}
}

// The caller holds the account settings lock until both writes commit.
export async function saveDueExpense(doc,op,account,day) {
  const reminder=doc.automation?.reminders.find(item=>item.id===op.id)
  if(!reminder || !op.due || reminderDates(reminder,day).due!==op.due)return {conflict:true}
  const {date,budget,amount,name}=op
  if(!validDay(date)||date>day||!validTemplate({budget,amount}))throw Error('Invalid expense draft')
  const [expense]=await account.addExpense(budget,{name,amount},null,date+'T06:30:00.000Z')
  reminder.done=op.due
  reminder.template={budget,amount}
  return {expenseId:expense.id}
}

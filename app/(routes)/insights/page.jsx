'use client'
import {Progress} from '@/components/ui/fusion'
import {usePaisa} from '../dashboard/_components/Paisa'
import {category,cash,total,today,streak} from '@/lib/paisa.mjs'
import Link from 'next/link'
export default function Insights(){
 const {state,data,save}=usePaisa()
 if(!data)return <p>Loading insights…</p>
 const all=data.records.filter(r=>r.mode===1&&r.payer==='You')
 const rows=all.filter(r=>r.date.startsWith(today().slice(0,7))),spent=total(rows)
 const cats=['Food','Bills','Travel','Other'].map((name,i)=>({name,color:['var(--cta-bg)','#52525B','#95A0AF','var(--text-muted)'][i],value:total(rows.filter(r=>category(r.name+' '+data.labels[r.cat])===name))}))
 let offset=0
 const days=Array.from({length:7},(_,i)=>today(Date.now()-(6-i)*86400000))
 const week=days.map(d=>total(all.filter(r=>r.date===d)))
 const goal=state.goal||{name:'Savings goal',amount:0,saved:0}
 const left=data.limits.reduce((a,b)=>a+b,0)-total(all)
 return <main className="stack"><div className="duo">
 <div className="tile row insightChart"><svg viewBox="0 0 120 120" width="41%" role="img" aria-label="Category breakdown"><circle cx="60" cy="60" r="46" stroke="var(--sand)" strokeWidth="17" fill="none"/>{cats.map(c=>{
 const length=spent?100*c.value/spent:0,start=offset;offset+=length
 return <circle key={c.name} className="arc" transform="rotate(-90 60 60)" cx="60" cy="60" r="46" pathLength="100" fill="none" stroke={c.color} strokeWidth="17" strokeDasharray={length+' 100'} strokeDashoffset={-start}/>
 })}</svg><div className="stack flex-1"><div className="row"><strong>Spent this month</strong><b className="mono ml-auto">{cash(spent)}</b></div><small>{new Date().toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</small>{cats.map(c=><div className="row legendRow" key={c.name}><i style={{background:c.color,width:21,height:21,border:'var(--paisa-outline)',borderRadius:6}}/>{c.name}<span className="mono ml-auto">{cash(c.value)}</span></div>)}</div></div>
 <section className="tile stack"><strong>Last seven days</strong><div className="row week">{week.map((v,i)=><button type="button" key={days[i]} aria-label={days[i]+' · '+cash(v)}>
   <i key={v} className="growUp" style={{'--i':i,height:v*100/Math.max(1,...week)+'%'}}/>
   <span className="barReadout">{days[i]} · {cash(v)}</span><small>{days[i].slice(-2)}</small>
 </button>)}</div></section></div>
 <div className="duo"><Link href="/dashboard#wrapped" className="tile lav row"><img src="/paisa.svg" className="bob" width="90" alt="Paisa"/><div className="flex-1">Paisa Wrapped<h2 className="py-2">{rows.length} expenses this month. {spent?'Top spend: '+cats.reduce((a,b)=>a.value>=b.value?a:b).name+'.':''}</h2>{streak(all)} day streak · Open recap →</div></Link>
 <div className="stack"><div className="tile yellow"><strong>Smart nudge</strong><p>{left<=0?'Review your limits before the next purchase.':cash(left)+' left across all budgets. '+(total(week)?'At this week’s pace, that covers about '+Math.floor(left*7/total(week))+' days.':'')}</p></div>
 <button className="tile text-left" onClick={()=>{
 const name=prompt('Goal name · synced to your account',goal.name);if(!name)return
 const amount=+prompt('Target ₹',goal.amount/100)*100;if(!(amount>0))return
 const saved=prompt('Saved ₹',goal.saved/100);if(saved!==null&&+saved>=0)save({kind:"goal",previous:state.goal??null,value:{name,amount:Math.round(amount),saved:Math.round(+saved*100)}})
 }}><strong>{goal.name} ✎</strong> · {cash(goal.saved)} of {cash(goal.amount)}<Progress neutral label={goal.name} value={100*goal.saved/(goal.amount||1)}/></button></div></div>
 <Link href="/dashboard/analytics">View detailed analytics →</Link></main>
}

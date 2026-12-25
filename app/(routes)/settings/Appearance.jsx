'use client'
import PastelScene from '@/components/PastelScene'
import {useState} from 'react'
import {Card,Tabs,useAppearance} from '@/components/ui/fusion'
import {Skeleton} from '@/components/ui/skeleton'
import {Plus} from 'lucide-react'

function ColorField({label,value,update}){
  const [draft,setDraft]=useState(null)
  const invalid=draft!==null&&!window.expenseAppearance.valid(draft)
  return <div className="colorField">
    <label>{label}
      <input aria-label={label+' picker'} type="color" value={value} onChange={e=>{setDraft(null);update(e.target.value)}}/>
    </label>
    <input className="mono" aria-label={label+' hex'} spellCheck={false} autoComplete="off"
      value={draft??value} maxLength={7} aria-invalid={invalid} onBlur={()=>setDraft(null)}
      onChange={e=>{
        const next=e.target.value
        setDraft(next)
        if(window.expenseAppearance.valid(next))update(next.toUpperCase())
      }}/>
    {invalid&&<small role="alert">Use # and six hex digits.</small>}
  </div>
}

export default function Appearance(){
  const state=useAppearance()
  if(!state)return <Skeleton className="h-96"/>
  const {mode,presetId,fill,shadow,dark,customButtonColor,customShadowColor}=state
  const {presets,set,reset}=window.expenseAppearance
  return <Card className="appearance stack">
    <div className="row justify-between"><h2 className="headline">Appearance</h2>
      <button className="text-sm underline underline-offset-4" onClick={reset}>Reset to default</button>
    </div>
    <Tabs label="Theme" items={['dark','light','system']} value={mode} onChange={mode=>set({mode})}/>
    <div className="swatches">{Object.entries(presets).map(([id,[name,color]])=>
      <button key={id} aria-pressed={!customButtonColor&&!customShadowColor&&presetId===id}
        onClick={()=>set({presetId:id,customButtonColor:null,customShadowColor:null})}>
        <i style={{background:id==='ink'&&!dark?'#09090B':color}}/>{name}
      </button>)}</div>
    <div className="colorFields">
      <ColorField label="Button Color" value={fill} update={customButtonColor=>set({customButtonColor})}/>
      <ColorField label="Shadow Color" value={shadow} update={customShadowColor=>set({customShadowColor})}/>
    </div>
    <div className="sample stack" aria-label="Live appearance preview">
          <PastelScene/>
      <div className="row justify-between"><small>Balance</small><strong className="mono text-2xl">₹4,740</strong></div>
      <div className="row justify-between"><span className="activeScope">Personal</span>
        <button type="button" aria-label="Preview Add Expense" className="fusionCTA"><Plus size={16}/> Add Expense</button>
      </div>
    </div>
  </Card>
}

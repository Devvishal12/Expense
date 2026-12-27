'use client'
import {Card,Tabs,useAppearance} from '@/components/ui/fusion'

export default function Appearance(){
  const state=useAppearance()
  if(!state)return <p role="status">Loading appearance settings…</p>
  const {set,reset}=window.expenseAppearance
  return <Card className="appearance stack">
    <div className="row justify-between">
      <h2 className="headline">Appearance</h2>
      <button className="text-sm underline underline-offset-4" onClick={reset}>Reset to default</button>
    </div>
    <Tabs label="Theme" items={['dark','light','system']} value={state.mode} onChange={mode=>set({mode})}/>
  </Card>
}

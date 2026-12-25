'use client'
import {useEffect,useState,useRef} from 'react'
import Link from 'next/link'
import {useAppearance} from '@/components/ui/fusion'
import {MapPin,Globe2} from 'lucide-react'
import {globe,setCity} from '@/app/actions'
import {money} from '@/lib/spending.mjs'
import {cities} from '@/lib/cities.mjs'
// Natural Earth 1:110m land, public domain, sampled on a spherical grid.
import points from '@/lib/land.json'

function Earth({names,focus,select}){
  const canvas=useRef(null)
  const theme=useAppearance()
  const [turn,rotate]=useState(0)
  const drag=useRef(null),markers=useRef([])
  useEffect(()=>{rotate(0)},[focus])
  useEffect(()=>{
    const ctx=canvas.current.getContext('2d')
    ctx.setTransform(2,0,0,2,164,164)
    ctx.clearRect(-82,-82,164,164)
    const rad=Math.PI/180
    const [lat,lon]=cities[focus]||[21,75]
    const tilt=lat*rad
    const fill=(x,y,r,color)=>{
      ctx.fillStyle=color
      ctx.beginPath()
      ctx.arc(x,y,r,0,2*Math.PI)
      ctx.fill()
    }
    function project([a,b]){
      const u=a*rad,v=(b-lon+turn)*rad
      const z=Math.cos(u)*Math.cos(v)
      return [75*Math.cos(u)*Math.sin(v),75*(z*Math.sin(tilt)-Math.sin(u)*Math.cos(tilt)),z*Math.cos(tilt)+Math.sin(u)*Math.sin(tilt)]
    }
    const style=getComputedStyle(canvas.current)
    const accent=style.getPropertyValue('--cta-bg').trim()
    fill(0,0,76,style.getPropertyValue('--bg-inset').trim())
    for(const point of points){
      const [x,y,z]=project(point)
      if(z>0)fill(x,y,.55+.43*z,'rgba(128,128,139,'+(.32+.68*z)+')')
    }
    markers.current=[]
    for(const name of names){
      const [x,y,z]=project(cities[name])
      if(z<=0)continue
      markers.current.push({name,x,y})
      fill(x,y,9,accent+'35')
      fill(x,y,4,accent)
      fill(x,y,2,style.getPropertyValue('--cta-fg').trim())
    }
  },[names,focus,turn,theme])
  return <canvas className="shrink-0 cursor-grab touch-pan-y active:cursor-grabbing" aria-label="Dotted globe. Drag to rotate." ref={canvas} width="328" height="328" style={{width:'48%',maxWidth:164,height:'auto'}}
    onPointerDown={e=>{drag.current={x:e.clientX,turn};e.currentTarget.setPointerCapture(e.pointerId)}}
    onPointerMove={e=>{if(drag.current)rotate(drag.current.turn+e.clientX-drag.current.x)}}
    onPointerCancel={()=>drag.current=null}
    onPointerUp={e=>{
      const start=drag.current
      drag.current=null
      if(!start||Math.abs(e.clientX-start.x)>5)return
      const box=e.currentTarget.getBoundingClientRect()
      const dist=p=>Math.hypot((e.clientX-box.left)*164/box.width-82-p.x,(e.clientY-box.top)*164/box.height-82-p.y)
      const hit=markers.current.sort((a,b)=>dist(a)-dist(b))[0]
      if(hit&&dist(hit)<14){select(hit.name);rotate(0)}
    }}/>
}

function Places({group}){
  const [rows,update]=useState([])
  const [selected,select]=useState('')
  const [edit,setEdit]=useState(false)
  const [error,fail]=useState(false)
  const [busy,setBusy]=useState(true)
  const [version,reload]=useState(0)
  useEffect(()=>{
    let live=true
    async function load(){
      try{
        const result=await globe(group.id)
        if(live){update(result);fail(false)}
      }catch{if(live){fail(true);update([])}}
      finally{if(live)setBusy(false)}
    }
    load()
    const timer=setInterval(()=>{if(!document.hidden)load()},30000)
    return ()=>{live=false;clearInterval(timer)}
  },[group.id,version])
  const names=[...new Set(rows.map(r=>r.city))]
  const focus=names.includes(selected)?selected:names[0]
  const mine=rows.find(r=>r.mine)?.city
  async function save(e){
    e.preventDefault()
    const city=new FormData(e.currentTarget).get('city')||null
    setBusy(true)
    try{
      await setCity(group.id,city)
      setEdit(false)
      select(city)
      reload(v=>v+1)
    }catch{fail(true);setBusy(false)}
  }
  return <>
    <div className="flex items-center gap-3">
      <Earth names={names} focus={focus} select={select}/>
      <div className="min-w-0 flex-1 text-sm">
        {focus?<><select className="w-full rounded-lg min-h-11 px-2" aria-label="View city" value={focus} onChange={e=>select(e.target.value)}>
          {names.map(n=><option key={n}>{n}</option>)}
        </select>
        <div className="max-h-20 overflow-auto">
          {rows.filter(r=>r.city===focus).map(r=><div key={r.nickname+r.spent} className="mt-1 motion-safe:animate-[pulse_1s_1]"><small className="block truncate">{r.nickname}</small>{money(Math.round(r.spent*100))}</div>)}
        </div><small>Shared spending</small></>:<><b>{busy?'Loading…':'No pins yet'}</b><p className="muted mt-1">Share a city with this group.</p></>}
      </div>
    </div>
    {error&&<button onClick={()=>reload(v=>v+1)}>Couldn’t sync · Retry</button>}
    {edit?<form onSubmit={save}>
      <small>Visible to everyone in {group.title}. No GPS.</small>
      <div className="flex gap-1 mt-2">
        <select className="min-w-0 flex-1 min-h-11 rounded-lg" name="city" aria-label="My city" defaultValue={mine||''}>
          <option value="">Hide city</option>
          {Object.keys(cities).map(n=><option key={n}>{n}</option>)}
        </select>
        <button className="pill" disabled={busy}>Save</button>
        <button type="button" onClick={()=>setEdit(false)}>Cancel</button>
      </div>
    </form>:<button className="pill min-h-11 w-full gap-2 justify-center" disabled={busy} onClick={()=>setEdit(true)}><MapPin size={15}/>{mine?'My city · '+mine:'Share my city'}</button>}
  </>
}

export default function GroupGlobe({groups}){
  const [id,choose]=useState('')
  const group=groups.find(g=>String(g.id)===id)||groups[0]
  return <section className="box min-w-0">
    <div className="flex items-center justify-between gap-2">
      <h2 className="flex items-center gap-2"><Globe2 size={17} color="currentColor"/>Group map</h2>
      {group&&<select className="max-w-[45%] min-w-0 min-h-11 rounded-lg px-2" aria-label="Map group" value={group.id} onChange={e=>choose(e.target.value)}>
        {groups.map(g=><option key={g.id} value={g.id}>{g.title}</option>)}
      </select>}
    </div>
    {group?<Places key={group.id} group={group}/>:<div className="flex items-center gap-3"><Earth names={[]}/><Link className="text-sm" href="/dashboard/groups">Join a group to add city pins →</Link></div>}
  </section>
}

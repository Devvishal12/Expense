'use client'
import {useState,useEffect,useRef} from 'react'
import {Play,Pause,ChevronLeft,ChevronRight,RotateCcw,X} from 'lucide-react'
import {highlights,label,periods} from '@/lib/wrapped.mjs'
import {money} from '@/lib/spending.mjs'
import s from './wrapped.module.css'

const colors=[['#c0a4ff','#221048','#6537ef'],['#ff8258','#30102a','#ec3358'],['#b4ff72','#0a342f','#21ba84'],['#ff9adb','#430631','#eb3995'],['#87dbff','#10265a','#4967ff'],['#ffe96c','#302046','#ff802d']]
function Bloom({index=0}){
  return <svg aria-hidden="true" viewBox="-110 -110 220 220" className={s.art}>
    {Array.from({length:24},(_,i)=><g key={i} transform={'rotate('+i*15+')'}>
      <rect x="-11" y="-101" width="22" height={index%2?76:94} rx={index%3===0?11:2}
        transform={'rotate('+(index*8+12)+' 0 -60)'} fill={i%2?'var(--accent)':'var(--ink2)'}/>
    </g>)}
    <circle r="29" fill="var(--paper)"/>
    <path d="M0 -26 Q2 -2 26 0 Q2 2 0 26 Q-2 2 -26 0 Q-2 -2 0 -26" fill="var(--ink2)"/>
  </svg>
}

function Story({slides,period,close}){
  const dialog=useRef(null),touch=useRef(0)
  const [index,setIndex]=useState(0)
  const [paused,pause]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches)
  const last=index===slides.length-1
  const slide=slides[index]
  const [paper,ink,accent]=colors[index]
  const next=()=>setIndex(last?0:index+1)
  const back=()=>setIndex(Math.max(0,index-1))
  useEffect(()=>{
    const el=dialog.current
    el.showModal()
    const hide=()=>{if(document.hidden)pause(true)}
    document.addEventListener('visibilitychange',hide)
    return ()=>{el.close();document.removeEventListener('visibilitychange',hide)}
  },[])
  return <dialog ref={dialog} aria-label="Money Wrapped" onCancel={close} className={s.story}
    style={{'--paper':paper,'--ink2':ink,'--accent':accent,'--motion':paused?'paused':'running'}}
    onKeyDown={e=>{
      if(e.key==='ArrowRight')next()
      if(e.key==='ArrowLeft')back()
      if(e.key===' '&&e.target===dialog.current){e.preventDefault();pause(!paused)}
    }}>
    <div className={s.frame}>
      <div className={s.progress} key={'progress'+index}>
        {slides.map((_,i)=><span key={i}><i className={i===index&&!last?s.fill:''} style={{width:i<index||last?'100%':'0%'}} onAnimationEnd={i===index?next:undefined}/></span>)}
      </div>
      <header><b>{label(period)} · {index+1}/{slides.length}</b>
        {!last&&<button aria-label={paused?'Resume':'Pause'} onClick={()=>pause(!paused)}>{paused?<Play/>:<Pause/>}</button>}
        <button aria-label="Close recap" onClick={close}><X/></button>
      </header>
      <article key={index} aria-live="polite" onTouchStart={e=>touch.current=e.touches[0].clientX}
        onTouchEnd={e=>{const dx=e.changedTouches[0].clientX-touch.current;if(dx>55)back();if(dx< -55)next()}}>
        <Bloom index={index}/>
        <div className={s.copy}>
          <b>{slide.title}</b>
          <strong style={{fontSize:slide.value.length>11?'clamp(26px,6vmin,56px)':undefined}}>{slide.value}</strong>
          <p>{slide.note}</p>
          {slide.bars?.map(([name,value])=><div className={s.bar} key={name}>
            <div><span>{name}</span>{money(value)}</div>
            <i style={{width:100*value/(slide.bars[0][1]||1)+'%'}}/>
          </div>)}
          {slide.stats?.map(([name,value])=><div key={name} className={s.stat}><span>{name}</span><b>{value}</b></div>)}
        </div>
      </article>
      <footer>
        <button aria-label="Previous highlight" disabled={!index} onClick={back}><ChevronLeft/></button>
        <b>Money Wrapped</b>
        <button aria-label={last?'Replay':'Next highlight'} onClick={next}>{last?<RotateCcw/>:<ChevronRight/>}</button>
      </footer>
    </div>
  </dialog>
}

export default function MoneyWrapped({rows}){
  const keys=periods(rows)
  const [choice,choose]=useState('')
  const [slides,show]=useState(null)
  const period=keys.includes(choice)?choice:keys[0]
  return <section className={s.banner}>
    <Bloom/>
    <div><b>Money Wrapped</b><p>{period?'Your spending in six stories':'Add an expense to unlock your recap'}</p></div>
    {period&&<>
      <select aria-label="Recap period" value={period} onChange={e=>choose(e.target.value)}>
        {keys.map(k=><option key={k} value={k}>{label(k)}</option>)}
      </select>
      <button onClick={()=>show(highlights(rows,period))}><Play size={15} fill="currentColor"/> Play recap</button>
    </>}
    {slides&&<Story slides={slides} period={period} close={()=>show(null)}/>}
  </section>
}

'use client'
import LayoutPill from './LayoutPill'
import {useId,useSyncExternalStore} from 'react'
import {m, LazyMotion, domAnimation, MotionConfig, AnimatePresence} from 'motion/react'
const motionTiming={type:'tween',duration:.46,ease:[.22,1,.36,1]}
export function MotionRoot({children}){
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user" transition={motionTiming}>{children}</MotionConfig>
    </LazyMotion>
  )
}
export function useAppearance(){
  const store=typeof window==='undefined'?null:window.expenseAppearance
  return useSyncExternalStore(store?.subscribe??(()=>()=>{}),store?.get??(()=>null),()=>null)
}
export function Card({className='',...props}){return <section className={'bento '+className} {...props}/>}
export function Badge(props){return <span className="fusionBadge" {...props}/>}
export function Tabs({items,value,onChange,label}){
  const id=useId()
  return <div role="group" aria-label={label} className="fusionTabs">{items.map(item=>
    <button type="button" key={item} aria-pressed={item===value} onClick={()=>onChange(item)}>
      {item===value&&<LayoutPill layoutId={id}/>}<span>{item}</span>
    </button>)}</div>
}
export function Progress({value,index=0,neutral=false,label='Budget used'}){
  const percent=Math.min(100,Math.max(0,value||0))
  return <div className="fusionTrack" role="progressbar" aria-label={label} aria-valuenow={Math.round(percent)}>
    <div key={value} className="growAcross" style={{width:percent+'%', '--i':index,
      background:!neutral&&value>100?'var(--overspent)':'var(--positive)'}}/>
  </div>
}
export function Receipts({children}){return <AnimatePresence initial={false}>{children}</AnimatePresence>}
export function Receipt({children,...props}){
  return <m.div {...props} initial={{opacity:0,y:6}} animate={{opacity:1,y:0}} exit={{opacity:0,y:-4}}>{children}</m.div>
}

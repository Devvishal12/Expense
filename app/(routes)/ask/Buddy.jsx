'use client'
import {useRef,useState} from 'react'

const ideas=['What was my biggest purchase this month?','How much did I spend today?','How much is left in my budget?','Can I afford ₹1,500?']

export default function Buddy({compact,busy,suggest}){
 const [index,next]=useState(0)
 const button=useRef(null)
 function follow(e){
  if(e.pointerType==='touch'||matchMedia('(prefers-reduced-motion: reduce)').matches)return
  const stage=e.currentTarget.getBoundingClientRect()
  const coin=button.current
  const x=e.clientX-stage.left-stage.width/2
  const y=e.clientY-stage.top-stage.height/2
  const dx=Math.sign(x)*Math.min(Math.abs(x)*.72,(stage.width-coin.offsetWidth)/2)
  coin.style.setProperty('--dx',dx+'px')
  coin.style.setProperty('--dy',Math.max(-9,Math.min(9,y*.35))+'px')
  coin.style.setProperty('--lean',x*.06+'deg')
  coin.style.setProperty('--look',Math.max(-5,Math.min(5,x*.1))+'px')
 }
 function reset(){button.current.removeAttribute('style')}
 return <div className={'buddy'+(compact?' compactBuddy':'')}>
  <div className="playfield" onPointerMove={follow} onPointerLeave={reset}>
   <button type="button" ref={button} disabled={busy} title="Suggest a question" aria-label="Suggest a question" onClick={()=>{suggest(ideas[index]);next((index+1)%ideas.length)}}>
    <svg viewBox="0 0 100 100" fill="none" stroke="#1b1b1f" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
     <ellipse cx="50" cy="93" rx="24" ry="4" fill="#1b1b1f" opacity=".15" stroke="none"/>
     <g className="coinBody">
      <path d="M40 80v10h-5m24-10v10h5M15 55Q6 56 4 41"/>
      <path className="coinHand" d="M85 54Q94 52 95 36m-4 1 4 3 3-3"/>
      <circle cx="50" cy="47" r="38" fill="#ee9e28"/>
      <circle cx="49" cy="44" r="37" fill="#ffd65c"/>
      <circle cx="49" cy="44" r="31" strokeDasharray="1 5.5" strokeWidth="1.7"/>
      <path d="M24 28Q31 17 44 16" stroke="white" strokeWidth="4"/>
      <g className="coinFace">
       <path d="M31 41v4m35-4v4" strokeWidth="6"/>
       <path d="M40 51Q49 65 58 51Z" fill="#ea7972"/>
       <path d="M26 52h6m33 0h6" stroke="#ff9472" strokeWidth="6"/>
      </g>
      <path fill="#fff" strokeWidth="2" d="m80 2 2 8 8 2-8 2-2 8-2-8-8-2 8-2z"/>
     </g>
    </svg>
   </button>
  </div>
  <div aria-live="polite">{busy?'Thinking…':index?'Tap again for another idea':'Tap Paisa for a question'}</div>
 </div>
}

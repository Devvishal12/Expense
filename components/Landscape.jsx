const hills = [
  'M0 145 Q220 42 546 154 T1200 82 V500H0Z',
  'M0 180 Q310 260 660 155 T1200 192 V500H0Z',
  'M0 204 Q210 145 574 260 T1200 184 V500H0Z',
  'M0 325 Q360 386 690 274 T1200 319 V500H0Z',
  'M0 380 Q200 298 560 390 T1200 374 V500H0Z',
]

export default function Landscape() {
  return <div className="landscape" aria-hidden="true">
    <div className="sunDisk"/>
    <div className="cloudBank"/><div className="cloudBank distant"/>
    <svg className="flock" viewBox="0 0 120 52" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
      {[0,1,2].map(i => <path key={i} transform={`translate(${i*38} ${i===1?6:22})`} d="M1 5 Q10 -3 17 8 Q24 -3 33 5"/>)}
    </svg>
    <svg className="airship" viewBox="0 0 80 110">
      <path d="M27 71L35 93H45L53 71" fill="none" stroke="#634455" strokeWidth="2"/>
      <path d="M31 78C-42 -12 122 -12 49 78Z" fill="#df446d"/>
      <path d="M35 78C-5 -12 85 -12 45 78Z" fill="#ffb5b0"/>
      <path d="M39 78C24 -12 56 -12 41 78Z" fill="#f26d83"/>
      <rect x="31" y="90" width="18" height="13" rx="3" fill="#8a504e"/>
    </svg>
    <svg className="valley" viewBox="0 0 1200 500" preserveAspectRatio="none">
      {hills.map((d,i)=><path key={i} d={d} fill={`var(--hill${i})`}/>)}
    </svg>
    <svg className="windmill" viewBox="0 0 130 180">
      <path d="M61 60L50 175H80L69 60Z" fill="#fff0dd"/>
      <path d="M65 60L65 175H80L69 60Z" fill="#debcd2"/>
      <rect x="60" y="147" width="10" height="23" rx="5" fill="#56527f"/>
      <g className="rotor">
        {[0,90,180,270].map(angle=><path key={angle} transform={`rotate(${angle} 65 65)`} d="M63 66L54 6H68L67 66Z" fill="#fffaf0"/>)}
        <circle cx="65" cy="65" r="6" fill="#51417f"/>
      </g>
    </svg>
  </div>
}

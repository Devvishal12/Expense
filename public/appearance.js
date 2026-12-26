// Runs before paint in both Next and the static payment demo.
(() => {
  const key = 'app_appearance_v1'
  const defaults = { mode:'light', presetId:'mint', customButtonColor:null, customShadowColor:null }
  const presets = {
    lime:['Acid Lime','#C6F432'], violet:['Electric Violet','#A78BFA'],
    coral:['Hyper Coral','#FB7185'], cyan:['Cyber Cyan','#22D3EE'], ink:['Mono Ink','#F4F4F5'],
    mint:['Emerald mint','#0EA57A']
  }
  const valid = v => typeof v==='string' && /^#[a-f0-9]{6}$/i.test(v)
  function read(){
    try { return JSON.parse(localStorage.getItem(key)) || defaults } catch { return defaults }
  }
  function foreground(hex){
    const [r,g,b]=hex.slice(1).match(/../g).map(x=>{
      const c=parseInt(x,16)/255
      return c<=.04045 ? c/12.92 : ((c+.055)/1.055)**2.4
    })
    const l=.2126*r+.7152*g+.0722*b
    return (l+.05)/.0528 >= 1.006/(l+.05) ? '#09090B' : '#FAFAFA'
  }
  const media=matchMedia('(prefers-color-scheme: dark)')
  const root=document.documentElement
  const listeners=new Set()
  let current
  function apply(raw,persist=false){
    const mode=['dark','light','system'].includes(raw.mode)?raw.mode:'dark'
    const presetId=Object.hasOwn(presets,raw.presetId)?raw.presetId:'mint'
    const customButtonColor=valid(raw.customButtonColor)?raw.customButtonColor:null
    const customShadowColor=valid(raw.customShadowColor)?raw.customShadowColor:null
    const settings={mode,presetId,customButtonColor,customShadowColor}
    const dark=mode==='system'?media.matches:mode==='dark'
    const ink=presetId==='ink'
    const fill=customButtonColor || (ink&&!dark?'#09090B':presets[presetId][1])
    const shadow=customShadowColor || (ink?'#C6F432':dark?'#F4F4F5':'#09090B')
    root.dataset.theme=dark?'dark':'light'
    root.dataset.palette=presetId
    root.style.setProperty('--button-edge',customShadowColor||'transparent')
    root.style.setProperty('--cta-bg',fill)
    root.style.setProperty('--cta-fg',foreground(fill))
    root.style.setProperty('--cta-shadow',customShadowColor||ink?shadow:'var(--cta-shadow-default)')
    current={...settings,fill,shadow,dark}
    if(persist)try{localStorage.setItem(key,JSON.stringify(settings))}catch{}
    listeners.forEach(fn=>fn())
  }
  function updateSky(){
    const hour = new Date().getHours()
    root.dataset.sky = hour < 6 || hour >= 20 ? 'night' : hour >= 16 ? 'evening' : 'day'
  }
  updateSky()
  window.setInterval?.(updateSky, 60000)
  apply(read())
  media.addEventListener('change',()=>{if(current.mode==='system')apply(current)})
  window.addEventListener('storage',e=>{if(!e.key||e.key===key)apply(read())})
  window.expenseAppearance={
    presets, valid, get:()=>current, set:patch=>apply({...current,...patch},true),
    reset:()=>apply(defaults,true),subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn)}
  }
})()

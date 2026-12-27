import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'

const script=readFileSync(new URL('../public/appearance.js',import.meta.url),'utf8')
function browser(saved,blocked=false){
  const vars={}, root={dataset:{},style:{setProperty:(k,v)=>{vars[k]=v}}}
  const media={matches:false,addEventListener:(_,fn)=>{media.change=fn}}
  const localStorage={
    getItem(){if(blocked)throw Error('blocked');return saved},
    setItem(key,value){assert.equal(key,'app_appearance_v1');if(blocked)throw Error('blocked');saved=value}
  }
  const window={addEventListener:(_,fn)=>{window.sync=fn}}
  runInNewContext(script,{document:{documentElement:root},window,matchMedia:()=>media,localStorage})
  return {vars,root,media,store:window.expenseAppearance,saved:()=>saved}
}

test('light boot, system tracking and reset work even with blocked storage',()=>{
  for(const b of [browser(),browser('{'),browser(null,true)]){
    assert.equal(b.root.dataset.theme,'light')
    b.store.set({mode:'system'})
    b.media.matches=true
    b.media.change()
    assert.equal(b.root.dataset.theme,'dark')
    b.store.reset()
    assert.equal(b.root.dataset.theme,'light')
  }
})

test('previous color preferences are retained but cannot override the accessible palette',()=>{
  const old={mode:'dark',presetId:'violet',customButtonColor:'#FFFF00',customShadowColor:'#FF0000'}
  const b=browser(JSON.stringify(old))
  assert.equal(b.store.get().dark,true)
  b.store.set({mode:'light'})
  assert.deepEqual(b.vars,{})
  assert.deepEqual(JSON.parse(b.saved()),{...old,mode:'light'})
})

function luminance(hex){
  const channels=hex.slice(1).match(/../g).map(part=>{
    const s=parseInt(part,16)/255
    return s<=0.04045?s/12.92:((s+0.055)/1.055)**2.4
  })
  return channels.reduce((sum,c,i)=>sum+c*[.2126,.7152,.0722][i],0)
}
function contrast(a,b){
  const [low,high]=[a,b].map(luminance).sort((x,y)=>x-y)
  assert.ok((high+.05)/(low+.05)>=4.5,a+' on '+b)
}
const css=readFileSync(new URL('../app/globals.css',import.meta.url),'utf8')
function color(block,name){
  return block.match(new RegExp('--'+name+':(#[a-f0-9]{6});','i'))[1]
}
for(const mode of ['light','dark']){
  test(mode+' palette passes WCAG AA for text, links and actions',()=>{
    const block=css.split('[data-theme="'+mode+'"] {')[1].split('}')[0]
    for(const surface of ['bg-canvas','bg-bento','bg-inset']){
      const bg=color(block,surface)
      contrast(color(block,'text-primary'),bg)
      contrast(color(block,'text-muted'),bg)
      if(mode==='light')contrast(color(css,'cta-bg'),bg)
    }
    contrast(color(css,'cta-fg'),color(css,'cta-bg'))
  })
}

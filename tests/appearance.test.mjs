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

test('first paint defaults to dark even when the system is light or storage is blocked',()=>{
  for(const b of [browser(),browser('{'),browser(null,true)]){
    assert.equal(b.root.dataset.theme,'dark')
    assert.equal(b.vars['--cta-bg'],'#C6F432')
    b.store.set({mode:'light'})
    assert.equal(b.root.dataset.theme,'light')
  }
})

test('system follows OS changes, including the paired Mono Ink fill and shadow',()=>{
  const b=browser()
  b.store.set({presetId:'ink',mode:'system'})
  assert.equal(b.vars['--cta-bg'],'#09090B')
  assert.equal(b.vars['--cta-fg'],'#FAFAFA')
  assert.equal(b.vars['--cta-shadow'],'#C6F432')
  b.media.matches=true
  b.media.change()
  assert.equal(b.vars['--cta-bg'],'#F4F4F5')
  assert.equal(b.vars['--cta-fg'],'#09090B')
  assert.equal(b.vars['--cta-shadow'],'#C6F432')
})

test('only validated overrides survive reload and reset restores paired defaults',()=>{
  const b=browser()
  b.store.set({mode:'light',presetId:'violet',customShadowColor:'#123456',customButtonColor:'#000000'})
  assert.deepEqual(JSON.parse(b.saved()),{mode:'light',presetId:'violet',customShadowColor:'#123456',customButtonColor:'#000000'})
  const copy=browser(b.saved())
  assert.equal(copy.vars['--cta-shadow'],'#123456')
  assert.equal(copy.vars['--cta-fg'],'#FAFAFA')
  copy.store.set({customButtonColor:'url(x)',customShadowColor:'#12'})
  assert.equal(copy.vars['--cta-bg'],'#A78BFA')
  assert.equal(copy.vars['--cta-shadow'],'var(--cta-shadow-default)')
  copy.store.reset()
  assert.equal(copy.root.dataset.theme,'dark')
  assert.equal(copy.vars['--cta-bg'],'#C6F432')
})

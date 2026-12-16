const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = process.argv[2] || 'http://127.0.0.1:8386/skyforge/'
const mode = process.argv[3] || 'all'
const out = 'output/skyforge/'
fs.mkdirSync(out,{recursive:true})

async function check(browser,vr,touch=false,afterDark=false,farm=false,tour=false) {
  const page=await browser.newPage({viewport:touch?{width:390,height:840}:{width:1080,height:640},hasTouch:touch})
  const errors=[]
  page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,200));if(m.type()==='error')errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
  if(tour)await page.addInitScript(()=>{
    const create=AudioContext.prototype.createDynamicsCompressor
    AudioContext.prototype.createDynamicsCompressor=function(){
      const limiter=create.call(this),meter=this.createAnalyser()
      limiter.connect(meter)
      window.peak=0
      const data=new Float32Array(meter.fftSize)
      setInterval(()=>{
        meter.getFloatTimeDomainData(data)
        for(const v of data)window.peak=Math.max(window.peak,Math.abs(v))
      },18)
      return limiter
    }
  })
  if(vr)await page.addInitScript({content:fs.readFileSync('node_modules/iwer/build/iwer.js','utf8')+
    '\nwindow.device=new IWER.XRDevice(IWER.metaQuest2);device.installRuntime({forceInstall:true});'})
  await page.goto(url,{waitUntil:'networkidle'})
  const state=()=>page.evaluate(()=>JSON.parse(render_game_to_text()))
  const delay=ms=>page.waitForTimeout(ms)
  const snap=async name=>{
    await delay(320)
    const s=await state()
    console.log(name,s.mode,s.vr,s.selected,s.mined,s.placed,s.player.y.toFixed(1),s.calls,s.triangles)
    await page.screenshot({path:out+name+'.jpg',quality:92})
    return s
  }
  const press=async (side,button)=>{
    for(const value of [1,0]){
      await page.evaluate(([s,b,v])=>device.controllers[s].updateButtonValue(b,v),[side,button,value])
      await delay(value?220:440)
    }
  }
  const choose=async id=>{
    const s=await state()
    const b=s.controls.find(b=>b.id===id)
    assert.ok(b,'Missing '+id)
    const x=(b.x+b.w/2)/980,y=(b.y+b.h/2)/700
    if(s.vr){
      await page.evaluate(([x,y])=>{
        const r=device.controllers.right
        r.quaternion.set(0,0,0,1)
        r.position.set(device.position.x+(x-.5)*1.62,device.position.y-.12+(.5-y)*1.62/1.4,device.position.z-.3)
      },[x,y])
      await page.waitForFunction(id=>JSON.parse(render_game_to_text()).hands.some(h=>h.hover===id),id,{timeout:6000})
      await press('right','trigger')
    }else{
      const rect=await page.locator('#sheet canvas').boundingBox()
      await page.mouse.click(rect.x+x*rect.width,rect.y+y*rect.height)
    }
    await delay(240)
  }
  const click=async (button='left')=>{await page.mouse.down({button});await page.mouse.up({button})}
  const key=async k=>{await page.keyboard.press(k);await delay(330)}
  const pose=async()=>page.evaluate(()=>{
    for(const [i,c] of [device.controllers.left,device.controllers.right].entries()){
      c.position.set(device.position.x+(i-.5)*.38,device.position.y-.34,device.position.z-.38)
      c.quaternion.set(Math.sin(-.245),0,0,Math.cos(-.245))
    }
  })
  try{
    if(tour){
      const prefix=vr?'xr-':''
      await page.click('#villages')
      await snap(prefix+'atlas')
      await choose('go-1')
      await snap(prefix+'snow-preview')
      await page.click(vr?'#vr':'#play')
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).people.length>=7)
      let s=await snap(prefix+'Frostpine')
      assert.equal(s.village,'Frostpine')
      assert.ok(s.people.some(m=>m.animal==='yak'))
      assert.equal(s.audio.state,'running')
      const peak=await page.evaluate(()=>window.peak)
      console.log('Master audio peak',peak)
      assert.ok(peak>.003&&peak<1)
      if(vr){
        await page.evaluate(()=>{
          const c=device.controllers.right
          c.position.set(device.position.x,device.position.y-.4,device.position.z-.32)
          c.quaternion.set(0,0,0,1)
        })
        await page.waitForFunction(()=>JSON.parse(render_game_to_text()).hands.some(h=>h.target?.friend===1))
        await press('right','trigger')
      }else{
        assert.equal(s.target.friend,1)
        await click('right')
      }
      assert.equal((await snap(prefix+'trading')).mode,'trade')
      await choose('trade-0')
      assert.equal((await state()).trades,1)
      await choose('close')
      if(vr){await press('left','x-button');await choose('pause')}
      else await key('p')
      await choose('mixer');await choose('volume-nature-25')
      await choose('volume-effects-75');await choose('volume-voices-50')
      await snap(prefix+'mixer')
      await choose('audio')
      await delay(330);await page.evaluate(()=>window.peak=0);await delay(275)
      assert.ok(await page.evaluate(()=>window.peak<.0001))
      await choose('audio');await choose('close')
      await choose('atlas')
      for(const i of vr?[4]:[2,3,5,4]){
        if((await state()).mode==='play')await key('v')
        await choose('go-'+i)
        s=await snap(prefix+['','Frostpine','Sunspire','Petalwick','Coalheart','Bluehaven'][i])
        assert.equal(s.destination,1)
        assert.equal(s.village,['','Frostpine','Sunspire','Petalwick','Coalheart','Bluehaven'][i])
        assert.ok(s.people.length>=7)
      }
      if(vr){await press('left','x-button');await choose('pause')}
      else await key('p')
      await choose('light');await choose('close')
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).monsters.length>0)
      await delay(800)
      s=await snap(prefix+'colossus')
      assert.equal(s.monsters[0].kind,6)
      if(!vr){
        await page.reload({waitUntil:'networkidle'})
        s=await state()
        assert.deepEqual(s.audio.levels,{nature:.25,voices:.5,effects:.75})
        assert.equal(s.trades,1)
        assert.equal(s.village,'Coalheart')
      }
    }else if(farm){
      await page.click('#world')
      await choose('world-0-1')
      const prefix=vr?'vr':''
      await page.click(vr?'#vr':'#play')
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).mode==='play')
      const use=()=>vr?press('left','trigger'):click('right')
      const aim=async(yaw,pitch)=>{
        if(vr){
          await pose()
          await page.evaluate(([yaw,pitch])=>{
            const a=Math.cos(yaw/2),b=Math.sin(yaw/2),c=Math.cos(pitch/2),d=Math.sin(pitch/2)
            device.controllers.left.quaternion.set(a*d,b*c,-b*d,a*c)
          },[yaw,pitch])
        }else{
          const p=(await state()).player
          const movementX=Math.round((p.yaw-yaw)/.0022),movementY=Math.round((p.pitch-pitch)/.0022)
          await page.evaluate(({movementX,movementY})=>document.querySelector('#game').dispatchEvent(
            new PointerEvent('pointermove',{bubbles:true,pointerType:'mouse',buttons:1,movementX,movementY})),{movementX,movementY})
        }
        await delay(560)
        const s=await state()
        return vr?s.hands.find(h=>h.side==='left').target:s.target
      }
      let target=await aim(.464,vr?-.19:-.25)
      assert.equal(target?.id,52)
      await snap(prefix+'Garden')
      await use()
      assert.equal((await snap(prefix+'Chest')).mode,'chest')
      await choose('take-58')
      assert.equal((await state()).bag[58],4)
      await choose('amount')
      await choose('put-58')
      assert.equal((await state()).chest[58],1)
      await choose('close')
      target=await aim(.34,-.04)
      assert.equal(target?.id,55)
      await use()
      await delay(500)
      assert.equal((await state()).bag[56],3)
      if(vr){
        await press('left','x-button')
        await choose('food')
      }else{
        await page.evaluate(()=>advanceTime(76000))
        await key('r')
      }
      await snap(prefix+'Food')
      await choose('eat-58')
      assert.equal((await state()).bag[58],vr?3:2)
      await choose('homestead')
      const farmTab=await snap(prefix+'Homestead')
      assert.equal(farmTab.tab,4)
      await choose('make-39')
      assert.equal((await state()).selected,'Hay bale')
      await choose('pause')
      await choose('title')
      if(vr)await page.waitForFunction(()=>!JSON.parse(render_game_to_text()).vr)
      await page.reload({waitUntil:'networkidle'})
      const saved=await state()
      assert.equal(saved.bag[64],2)
      assert.equal(saved.bag[58],vr?3:2)
      assert.equal(Object.keys(saved.plants).length,vr?1:0)
    }else if(afterDark){
      const prefix=vr?'xr':''
      const pointForward=async()=>{
        if(!vr)return
        await pose()
        await page.evaluate(()=>device.controllers.right.quaternion.set(Math.sin(-.105),0,0,Math.cos(-.105)))
      }
      const openBag=()=>vr?press('left','x-button'):key('e')
      const targetCreature=()=>page.waitForFunction(()=>{
        const s=JSON.parse(render_game_to_text())
        return s.vr?s.hands.some(h=>h.side==='right'&&h.target?.mob):s.target?.mob
      },null,{timeout:25000})
      await page.click('#night')
      await snap(prefix+'Dusk')
      await page.click(vr?'#vr':'#play')
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).night)
      await pointForward()
      if(!vr)await page.evaluate(()=>advanceTime(3700))
      await targetCreature()
      const night=await snap(prefix+'Encounter')
      assert.ok(night.night&&night.monsters.length)
      await openBag()
      await choose('kit')
      await snap(prefix+'Kit')
      await choose('item-47')
      await pointForward()
      await targetCreature()
      assert.equal((await state()).selected,'Sun charm')
      if(vr)await press('right','trigger')
      else await click()
      const win=await snap(prefix+'Charm')
      assert.ok(win.banished>=1&&win.bag[51]>=1)
      await openBag()
      await choose('craft')
      await choose('tab-2')
      await snap(prefix+'Tools')
      await choose('make-22')
      await choose('close')
      await pointForward()
      assert.equal((await snap(prefix+'Lantern')).selected,'Lantern')
      await openBag()
      await choose('pause')
      await choose('light')
      await choose('close')
      await page.waitForFunction(()=>!JSON.parse(render_game_to_text()).night)
      assert.equal((await state()).monsters.length,0)
    }else if(vr){
      await page.click('#vr')
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).vr,null,{timeout:8000})
      await pose()
      let s=await snap('headset')
      console.log(s.hands)
      assert.ok(s.hands.every(h=>h.target))
      assert.equal(s.hands.find(h=>h.side==='right').action,'mine')
      await press('right','trigger')
      assert.ok((await state()).mined>=1)
      await press('right','squeeze')
      assert.equal((await state()).selected,'Boards')
      await press('left','trigger')
      assert.ok((await snap('vrBuild')).placed>=1)
      await press('left','x-button')
      assert.equal((await snap('vrBag')).mode,'bag')
      await choose('pause')
      await choose('help')
      await choose('triggers')
      assert.ok((await state()).mineLeft)
      await choose('close')
      await choose('bag')
      await choose('item-8')
      assert.equal((await state()).selected,'Brick')
      await pose()
      await delay(400)
      assert.equal((await state()).hands.find(h=>h.side==='left').action,'mine')
      await press('left','trigger')
      assert.ok((await state()).mined>=2)
      await press('right','trigger')
      assert.ok((await state()).placed>=2)
      await pose()
      await press('right','b-button')
      await press('right','a-button')
      s=await snap('air')
      assert.ok(s.player.flight&&s.player.y>27)
      await page.evaluate(()=>device.controllers.left.updateAxes('thumbstick',0,-1))
      await delay(600)
      await page.evaluate(()=>device.controllers.left.updateAxes('thumbstick',0,0))
      assert.ok((await state()).player.z<6.4)
      await press('left','x-button')
      await choose('pause')
      await choose('title')
      await page.waitForFunction(()=>!JSON.parse(render_game_to_text()).vr)
      await page.reload({waitUntil:'networkidle'})
      assert.equal((await state()).selected,'Brick')
      assert.ok((await state()).mineLeft)
      await snap('vrExit')
    }else if(touch){
      await snap('phone')
      await page.tap('#play');await delay(300)
      await page.tap('#mine')
      assert.ok((await snap('touch')).mined>=1)
      await page.tap('#bar button:last-child')
      await snap('touchBag')
      await choose('item-10')
      assert.equal((await state()).selected,'Sun lamp')
    }else{
      await snap('cover')
      await page.click('#help')
      await snap('help')
      await choose('close')
      await page.click('#play')
      let s=await snap('ground')
      assert.equal(s.target.id,1)
      await key('2')
      await click('right')
      s=await snap('build')
      assert.equal(s.placed,1);assert.equal(s.target.id,5)
      await click()
      assert.equal((await snap('mine')).mined,1)
      await key('z')
      assert.equal((await state()).target.id,5)
      await key('e')
      await snap('bag')
      await choose('item-26')
      await key('b')
      await key('g')
      await page.keyboard.down('Space')
      await delay(460)
      await page.keyboard.up('Space')
      assert.ok((await state()).player.y>27)
      await key('h')
      await key('p')
      await choose('light');await choose('close')
      await snap('night')
      await key('p')
      await choose('title')
      await page.reload({waitUntil:'networkidle'})
      s=await state()
      assert.equal(s.placed,1);assert.equal(s.selected,'Blue tile')
      await page.click('#world')
      await snap('worlds')
      await choose('world-0-1')
      await page.click('#play')
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).target?.id===1)
      await click()
      await delay(650)
      assert.equal((await state()).mined,1)
      await click('right')
      await delay(600)
      s=await snap('survival')
      assert.ok(s.mined>=1);assert.ok(s.placed>=1)
      await click()
      await delay(620)
      await click()
      await delay(560)
      assert.equal((await state()).bag[1],2)
      await key('e')
      await choose('craft')
      await snap('recipes')
      await choose('make-7')
      assert.equal((await state()).crafted,4)
      assert.equal((await state()).selected,'Thatch')
      await choose('bag')
      await choose('pause')
      await choose('title')
      await page.click('#world')
      await choose('world-0-0')
      assert.equal((await state()).selected,'Blue tile')
    }
    assert.deepEqual(errors,[])
  }catch(e){
    console.log(await state().catch(()=>null))
    await page.screenshot({path:out+'failure.jpg'})
    throw e
  }finally{await page.close()}
}
;(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']})
  try{
    if(mode==='villages'||mode==='all')await check(browser,false,false,false,false,true)
    if(mode==='vrvillages'||mode==='all')await check(browser,true,false,false,false,true)
    if(mode==='farm'||mode==='all')await check(browser,false,false,false,true)
    if(mode==='vrfarm'||mode==='all')await check(browser,true,false,false,true)
    if(mode==='night'||mode==='all')await check(browser,false,false,true)
    if(mode==='vrnight'||mode==='all')await check(browser,true,false,true)
    if(mode==='vr'||mode==='all')await check(browser,true)
    if(mode==='desktop'||mode==='all')await check(browser,false)
    if(mode==='touch'||mode==='all')await check(browser,false,true)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})

const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = process.argv[2] || 'http://127.0.0.1:8386/skyforge/'
const mode = process.argv[3] || 'all'
const out = 'output/skyforge/'
fs.mkdirSync(out,{recursive:true})

async function check(browser,vr,touch=false) {
  const page=await browser.newPage({viewport:touch?{width:390,height:840}:{width:1080,height:640},hasTouch:touch})
  const errors=[]
  page.on('pageerror',e=>{errors.push(String(e));console.error(e)})
  page.on('console',m=>{if(['error','warning'].includes(m.type()))console.log(m.text().slice(0,200));if(m.type()==='error')errors.push(m.text())})
  page.on('response',r=>{if(r.status()>=400)errors.push(r.url())})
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
    if(vr){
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
    if(vr){
      await page.click('#vr')
      await page.waitForFunction(()=>JSON.parse(render_game_to_text()).vr,null,{timeout:8000})
      await pose()
      let s=await snap('headset')
      console.log(s.hands)
      assert.ok(s.hands.every(h=>h.target))
      await press('left','trigger')
      assert.ok((await state()).mined>=1)
      await press('right','squeeze')
      assert.equal((await state()).selected,'Boards')
      await press('right','trigger')
      assert.ok((await snap('vrBuild')).placed>=1)
      await press('left','x-button')
      assert.equal((await snap('vrBag')).mode,'bag')
      await choose('item-8')
      assert.equal((await state()).selected,'Brick')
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
    if(mode==='vr'||mode==='all')await check(browser,true)
    if(mode==='desktop'||mode==='all')await check(browser,false)
    if(mode==='touch'||mode==='all')await check(browser,false,true)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})

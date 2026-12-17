import * as T from '../assets/three.module.min.js'
import {regions} from './regions.js'
import {trade,settle} from './locals.js'
import {villagers} from './folk.js'
import {creatures} from './beasts.js'
import {eat,transfer,chestContents,inventoryIds} from './farm.js'
import {isTool,names,useLabel,recipes} from './land.js'
import {miningHint,chapters} from './workshop.js'
import {mineStart} from './caverns.js'
import {Run,eye,storage} from './play.js'
import {panel,controls,drawPanel,hitControl} from './menu.js'
import {headset,outline,point} from './headset.js'
import {wildlife} from './wildlife.js'
import {effects} from './effects.js'
import {icon} from './tiles.js'
import {Landscape} from './mesh.js'
import {atmosphere} from './sky.js'
import {$,symbol} from './ui.js'

const scene=new T.Scene(), camera=new T.PerspectiveCamera(69,1,.045,320)
const renderer=new T.WebGLRenderer({canvas:$('#game'),antialias:false,alpha:false,powerPreference:'high-performance'})
renderer.xr.enabled=true
renderer.setPixelRatio(Math.min(1.5,devicePixelRatio))
const rig=new T.Group()
scene.add(rig);rig.add(camera)
function resize(){
  if(renderer.xr.isPresenting)return
  renderer.setSize(innerWidth,innerHeight,false)
  camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix()
}
addEventListener('resize',resize);resize()
const sky=atmosphere(scene),animals=wildlife(scene)
const monsters=creatures(scene),folk=villagers(scene)
const fx=effects(scene,camera),focus=outline(0xfffbd4)
scene.add(focus)
const game=$('#game'),hud=$('#hud'),bar=$('#bar'),sheet=$('#sheet')
const xr=renderer.xr,vr=headset(renderer,rig,scene,{page,choose,hover})
sheet.append(panel)
const prefs=storage.get('preferences')||{}
const mix=fx.stats().levels
Object.assign(mix,prefs.mix)
fx.mix(mix)
let g,land,playing=false,inVR=false,menu='',over='',t=0,noticeTime=0,tipTime=0,walking=false
let holdDelay=0,startNight=false,mousePress=null
let menuNote='',destination=null
let sound=prefs.sound??true,held='',hit=null,drag=null,stick=null,lastTime=0
const keys=new Set(),coarse=matchMedia('(pointer:coarse)').matches
const dir=new T.Vector3()
const sites=[...regions,{name:'Prism Hollow',biome:'Crystal caverns',...mineStart}]
const active=()=>playing&&!menu
function prefsSave(){
  storage.set('preferences',{slot:g.slot,creative:g.creative,sound,mix,mineLeft:g.mineLeft})
}
function selectWorld(slot,creative){
  land?.dispose()
  g=new Run(slot,creative)
  g.mineLeft=prefs.mineLeft===true
  land=new Landscape(g.land,scene)
  g.open=page;g.fx=fx.play;g.change=refresh;g.remesh=cells=>land.rebuild(cells);g.notify=note
  $('#world span').textContent=g.name
  $('#world small').textContent=g.mode
  $('#audio').innerHTML=symbol(sound?'sound':'mute')
  $('#play span').textContent=g.saved?'Continue':'Play'
  if(!storage.ok)$('#foot span').textContent='Storage unavailable'
}
function titleCamera(){
  rig.position.set(0,0,0);rig.rotation.set(0,0,0)
  camera.position.set(-9,34,5)
  camera.lookAt(-18,32.2,-16)
  if(destination===6){
    camera.position.set(mineStart.x,mineStart.y+eye,mineStart.z)
    camera.lookAt(43,11,2)
  }else if(destination){
    const t=regions[destination]
    camera.position.set(t.x+5,t.y+7,t.z+12)
    camera.lookAt(t.x-6,t.y+3,t.z-4)
  }
  camera.fov=65;camera.updateProjectionMatrix()
}
function title(keepNight=false){
  destination=null
  $('#villages span').textContent='Villages & caves'
  $('#villages small').textContent='Choose a destination'
  playing=false;inVR=false;hit=null;resetInput();page('')
  if(!keepNight){
    startNight=false
    $('#night').setAttribute('aria-pressed','false')
    $('#night span').textContent='Start at night'
  }
  $('#night').hidden=false
  document.exitPointerLock?.()
  fx.activity(false)
  hud.hidden=true
  for(const s of ['#title','#tools','#foot','#shade'])$(s).hidden=false
  titleCamera()
  land.stream(camera.position,5,true)
  $('#status').textContent=''
  $('#play span').textContent=g.saved?'Continue':'Play'
  $('#play').disabled=$('#vr').disabled=false
}
function start(vrMode){
  $('#night').hidden=true
  if(startNight){g.day=343;g.night.active=false;g.night.mobs.length=0;g.night.shield=0}
  if(destination!==null)g.travel(destination)
  inVR=vrMode;playing=true;tipTime=t+12;$('#notice').hidden=true
  page('')
  for(const s of ['#title','#tools','#foot','#shade'])$(s).hidden=true
  hud.hidden=inVR
  camera.fov=72;camera.updateProjectionMatrix()
  camera.position.set(0,0,0);camera.rotation.set(0,0,0)
  land.stream(g.pos,inVR?3:5,true)
  if(g.blocked(g.pos.x,g.pos.y,g.pos.z))g.respawn()
  settle(g)
  if(inVR)vr.recenter()
  else {lock();desktopPose()}
  fx.sound(sound);fx.play('start');refresh()
  if(destination===6)note('Prism Hollow  •  Supplies in the chest on your right')
  if(!g.creative&&!g.saved&&!startNight&&!destination)note('Use the chest by the wheat for supplies')
}
function lock(){
  if(inVR||coarse||document.pointerLockElement||!active())return
  try{game.requestPointerLock?.()?.catch(()=>{})}catch{}
}
function resetInput(){
  keys.clear();held='';drag=null;mousePress=null;stick=null;walking=false
  $('#joystick b').style.transform=''
}
function note(s){
  noticeTime=t+2.1
  if(['bag','food','chest','craft','kit','pause','trade'].includes(menu)){menuNote=s;repaint();return}
  if(inVR)return vr.note(s)
  $('#notice').textContent=s;$('#notice').hidden=false
}
function toggleSound(){
  sound=!sound;fx.sound(sound);fx.play('tick');prefsSave()
  $('#audio').innerHTML=symbol(sound?'sound':'mute')
  note(sound?'Sound on':'Sound off')
  if(menu)repaint()
}
function fullscreen(){
  if(document.fullscreenElement)document.exitFullscreen()
  else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>note('Fullscreen unavailable'))
  else note('Fullscreen unavailable')
}
function buildBar(){
  bar.replaceChildren()
  g.belt.forEach((id,i)=>{
    const b=document.createElement('button'),pic=document.createElement('canvas')
    b.className=g.slotIndex===i?'selected':''
    b.title=names[id];b.setAttribute('aria-label',names[id])
    b.innerHTML='<small>'+(i+1)+'</small>'+(g.creative?'':'<b>'+(g.pack[id]||0)+'</b>')
    pic.width=pic.height=80
    icon(pic.getContext('2d'),id,40,40,75)
    b.append(pic);b.onclick=()=>g.select(i);bar.append(b)
  })
  const b=document.createElement('button')
  b.innerHTML=symbol('bag');b.setAttribute('aria-label','Block bag');b.onclick=()=>page('bag')
  bar.append(b)
}
function refresh(){
  if(!playing)return
  if(!inVR){
    buildBar()
    const count=g.remaining()
    $('#label').textContent=names[g.hand]+(isTool(g.hand)?!g.hasGear(g.hand)?' • worn out':isFinite(count)?' • '+count+' uses':'':g.batch?'  ×5':'')
    $('#down').hidden=!(g.flight||g.water)
    $('#tips').textContent='Drag  Look  •  Click  Mine  •  Right click  Place / Use  •  E  Bag  •  R  Food  •  C  Craft  •  '+(g.creative?'G  Fly':'Space  Jump')+'  •  V  Villages  •  Esc  Menu'
  }
  if(menu)repaint()
}
function repaint(){
  drawPanel(g,menu,over,inVR,menuNote,sound,mix)
  if(inVR)vr.redraw(true)
}
function hover(id){
  if(over!==id&&menu){over=id;repaint()}
}
function page(name){
  menu=name;over='';menuNote=''
  fx.activity(!!playing&&!menu)
  if(menu)$('#notice').hidden=true
  resetInput()
  sheet.hidden=!menu||inVR
  hud.hidden=!active()||inVR
  if(menu){
    if(playing)g.save()
    if(document.pointerLockElement)document.exitPointerLock()
    repaint()
  }else{
    if(inVR)vr.redraw(false)
    if(playing)refresh()
  }
}
function choose(id){
  if(!id)return
  fx.play('tick')
  if(id==='atlas')page('atlas')
  else if(id.startsWith('trade-'))trade(g,+id.slice(6))
  else if(id.startsWith('go-')){
    const i=+id.slice(3)
    if(!playing){
      destination=i;page('')
      $('#villages span').textContent=sites[i].name
      $('#villages small').textContent='Change destination'
      titleCamera();land.stream(camera.position,5,true)
    }else{
      const yaw=g.yaw-(g.facing??g.yaw)
      g.travel(i)
      if(inVR)g.yaw+=yaw
      land.stream(g.pos,1,true)
      land.stream(g.pos,inVR?3:5)
      settle(g)
      if(inVR)vr.recenter()
      else desktopPose()
      page('');lock();fx.play('arrival');note(sites[i].name+'  •  '+sites[i].biome)
    }
  }else if(id.startsWith('volume-')){
    const [,group,value]=id.split('-')
    mix[group]=+value/100
    if(!sound&&mix[group]>0)toggleSound()
    fx.mix(mix);prefsSave();repaint()
    fx.play(({effects:'craft',nature:'bird',voices:'sheep'})[group])
  }else if(id==='mixer')page('mixer')
  else if(id.startsWith('world-')){
    const [,s,m]=id.split('-')
    selectWorld(+s,m==='0');prefsSave();title(true)
  }else if(id==='triggers'){
    prefs.mineLeft=g.mineLeft=!g.mineLeft;prefsSave();repaint()
  }else if(id.startsWith('eat-')){
    eat(g,+id.slice(4))
  }else if(id==='homestead'){
    g.recipeTab=4;page('craft')
  }else if(id==='amount'){
    g.one=!g.one;repaint()
  }else if(id==='prev'||id==='next'){
    const total=Math.max(1,Math.ceil(inventoryIds(g.pack).length/16))
    g.chestPage=(Math.min(g.chestPage,total-1)+(id==='prev'?-1:1)+total)%total
    repaint()
  }else if(id.startsWith('put-')||id.startsWith('take-')){
    transfer(g,+id.split('-')[1],id.startsWith('take-'),!g.one)
  }else if(id.startsWith('shelf-')){
    g.shelf=+id.slice(6);menuNote='';over='';repaint()
  }else if(id.startsWith('tab-')){
    g.recipeTab=+id.slice(4);menuNote='';repaint()
  }else if(id.startsWith('item-')){
    const item=+id.slice(5)
    if((item===61||item>=65&&item<=72)&&!g.hasGear(item)){note(miningHint(item));return}
    if(item>=32&&!g.hasGear(item)){
      const recipe=recipes.findIndex(r=>r[0]===item)
      if(recipe<0)return note('Gather '+names[item]+' first')
      g.recipeTab=Math.floor(recipe/8)
      page('craft');note('Craft '+names[item]+' to equip it.');return
    }
    g.equip(item);page('');lock()
  }else if(id.startsWith('make-')){
    g.craft(+id.slice(5));repaint()
  }else if(['bag','pause','craft','help','kit','food'].includes(id))page(id)
  else if(id==='title'){
    g.save()
    if(inVR)xr.getSession().end()
    else title()
  }else if(id==='audio')toggleSound()
  else if(id==='cycle'){g.cycle=!g.cycle;g.mark()}
  else if(id==='heal')g.heal()
  else if(id==='rest')g.rest()
  else if(id==='light'){
    if(!g.creative&&g.daylight<=.21){g.rest();repaint()}
    else {g.day=g.daylight>.21?343:120;g.mark()}
  }
  else if(id==='batch'){g.batch=!g.batch;g.mark()}
  else if(id==='close'&&(menu==='help'||menu==='mixer')&&playing)page('pause')
  else{
    if(id==='undo')g.revert()
    if(id==='home'){g.respawn();land.stream(g.pos,inVR?3:5,true)}
    if(id==='fly')g.fly()
    page('');lock()
  }
}
function pointerControl(e){
  const rect=panel.getBoundingClientRect()
  return hitControl((e.clientX-rect.left)*980/rect.width,(e.clientY-rect.top)*700/rect.height)
}
panel.onpointermove=e=>hover(pointerControl(e))
panel.onclick=e=>choose(pointerControl(e))
sheet.onclick=e=>{if(e.target===sheet)choose('close')}
$('#help').onclick=()=>page('help')
$('#villages').onclick=()=>page('atlas')
$('#world').onclick=()=>page('worlds')
$('#pause').onclick=()=>page('pause')
$('#audio').onclick=toggleSound
$('#full').onclick=fullscreen
$('#night').onclick=()=>{
  startNight=!startNight
  $('#night').setAttribute('aria-pressed',String(startNight))
  $('#night span').textContent=startNight?'Night start on':'Start at night'
}
$('#play').onclick=()=>start(false)
$('#vr').onclick=async()=>{
  let session
  try{
    if(!navigator.xr)throw Error('No WebXR')
    fx.sound(sound)
    $('#vr').disabled=true
    session=await navigator.xr.requestSession('immersive-vr')
    xr.setReferenceSpaceType('local')
    xr.setFramebufferScaleFactor(.84)
    await xr.setSession(session)
  }catch(e){
    if(session)await session.end().catch(()=>{})
    $('#vr').disabled=false
    note('Open this link in Meta Quest Browser, or choose Play for screen controls.')
  }
}
xr.addEventListener('sessionstart',()=>{
  xr.setFoveation(.65)
  start(true)
  xr.getSession().addEventListener('visibilitychange',()=>{
    if(xr.getSession()?.visibilityState!=='visible'&&active())page('pause')
  })
})
xr.addEventListener('sessionend',()=>{
  g.save();vr.recenter();title();resize()
})
document.addEventListener('pointerlockchange',()=>{
  if(!document.pointerLockElement&&active()&&!inVR)page('pause')
})
document.addEventListener('visibilitychange',()=>{
  if(playing&&document.hidden){resetInput();g.save()}
  fx.activity(active()&&!document.hidden)
})
addEventListener('pagehide',()=>{if(playing)g.save()})
addEventListener('blur',()=>{if(!inVR)resetInput()})
addEventListener('keydown',e=>{
  if(inVR||e.ctrlKey||e.metaKey||e.altKey)return
  const k=e.code
  if(e.repeat)return
  if(k==='KeyF')return fullscreen()
  if(k==='KeyM')return toggleSound()
  if(k==='Escape'||k==='KeyP'){
    if(menu){e.preventDefault();choose('close')}
    else if(playing)page('pause')
    return
  }
  if(!playing){
    if(k==='Enter'&&!menu&&document.activeElement===document.body)start(false)
    return
  }
  if(k==='KeyE'||k==='Tab'){
    e.preventDefault()
    if(menu){page('');lock()}
    else page('bag')
    return
  }
  if(!active())return
  keys.add(k)
  if(k==='Space')e.preventDefault()
  if(k==='KeyV')page('atlas')
  if(k==='KeyC')page('craft')
  if(k==='KeyT')page('kit')
  if(k==='KeyR')page('food')
  if(k==='KeyG')g.fly()
  if(k==='KeyH'){g.respawn();land.stream(g.pos,5,true)}
  if(k==='KeyZ')g.revert()
  if(k==='KeyB'){g.batch=!g.batch;g.mark()}
  if(/^Digit[1-8]$/.test(k))g.select(+k.at(-1)-1)
})
addEventListener('keyup',e=>keys.delete(e.code))
addEventListener('wheel',e=>{if(active()&&!inVR)g.select(g.slotIndex+Math.sign(e.deltaY))})
game.oncontextmenu=e=>e.preventDefault()
game.onpointerdown=e=>{
  if(!active()||inVR)return
  if(e.pointerType==='touch'){
    drag={id:e.pointerId,x:e.clientX,y:e.clientY};game.setPointerCapture(e.pointerId)
  }else if(e.pointerType==='mouse'&&e.button===0){
    // Wait for release so even a long press can become a drag without mining.
    mousePress={id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0,turning:false}
    if(document.pointerLockElement!==game)game.setPointerCapture(e.pointerId)
  }else{
    const action=['mine','pick','place'][e.button]
    if(action){
      holdDelay=g.act(action,hit)?.4:0
      held=action==='pick'||!active()?'':action
      if(active())lock()
    }
  }
}
function look(dx,dy){
  g.yaw-=dx;g.pitch=Math.max(-1.54,Math.min(1.54,g.pitch-dy))
}
addEventListener('pointermove',e=>{
  if(!active()||inVR)return
  if(drag?.id===e.pointerId){
    look((e.clientX-drag.x)*.005,(e.clientY-drag.y)*.005)
    drag.x=e.clientX;drag.y=e.clientY
  }else if(mousePress?.id===e.pointerId){
    const m=mousePress,locked=document.pointerLockElement===game
    m.dx+=locked?e.movementX:e.clientX-m.x
    m.dy+=locked?e.movementY:e.clientY-m.y
    m.x=e.clientX;m.y=e.clientY
    // Ignore slight click jitter. Turning stays latched even after dragging back.
    if(m.turning||Math.hypot(m.dx,m.dy)>=4){
      m.turning=true
      look(m.dx*.0022,m.dy*.0022)
      m.dx=m.dy=0
    }
  }else if(e.pointerType==='mouse'&&document.pointerLockElement===game)look(e.movementX*.0022,e.movementY*.0022)
  if(e.pointerId===stick?.id){
    const dx=e.clientX-stick.x,dy=e.clientY-stick.y,l=Math.max(36,Math.hypot(dx,dy))
    stick.side=dx/l;stick.forward=-dy/l
    $('#joystick b').style.transform='translate('+stick.side*36+'px,'+(-stick.forward*36)+'px)'
  }
})
function release(e){
  if(e.pointerType==='mouse')held=''
  if(mousePress?.id===e.pointerId){
    const click=!mousePress.turning&&e.type==='pointerup'&&e.button===0
    mousePress=null
    if(click&&active()&&!inVR){
      desktopPose()
      g.act('mine',hit)
      lock()
    }
  }
  if(drag?.id===e.pointerId)drag=null
  if(stick?.id===e.pointerId){stick=null;$('#joystick b').style.transform=''}
}
addEventListener('pointerup',release);addEventListener('pointercancel',release)
$('#joystick').onpointerdown=e=>{
  e.currentTarget.setPointerCapture(e.pointerId)
  stick={id:e.pointerId,x:e.clientX,y:e.clientY,side:0,forward:0}
}
for(let id of ['mine','place','jump','down']){
  const btn=$('#'+id),key=id==='jump'?'Space':'ShiftLeft'
  btn.onpointerdown=e=>{
    btn.setPointerCapture(e.pointerId)
    if(id==='jump'||id==='down')keys.add(key)
    else {held=id;holdDelay=g.act(id,hit)?.4:0}
  }
  btn.onlostpointercapture=()=>{if(held===id)held='';if(id==='jump'||id==='down')keys.delete(key)}
}
function desktopPose(){
  rig.position.set(g.pos.x,g.pos.y+eye,g.pos.z)
  camera.rotation.set(g.pitch,g.yaw,0,'YXZ')
  camera.getWorldDirection(dir)
  hit=g.trace(rig.position,dir)
  point(focus,active()?hit?.p:null)
}
function keyboard(dt){
  const down=k=>Number(keys.has(k))
  look((down('ArrowRight')-down('ArrowLeft'))*dt*1.85,(down('ArrowDown')-down('ArrowUp'))*dt*1.45)
  return {forward:stick?.forward??down('KeyW')-down('KeyS'),side:stick?.side??down('KeyD')-down('KeyA'),
    yaw:g.yaw,jump:!!down('Space'),down:!!down('ShiftLeft'),sprint:!!down('ShiftLeft')&&!g.flight}
}
function tick(dt){
  t+=dt
  if(!playing)return
  const cmd=inVR?vr.input(g,dt):keyboard(dt)
  if(!active())return
  walking=Math.hypot(cmd.side,cmd.forward)>.08
  const count=Math.ceil(dt*90)||1
  for(let i=0;i<count;i++)g.tick(dt/count,cmd)
  if(inVR)vr.locate(g,dt)
  else{
    desktopPose()
    holdDelay=Math.max(0,holdDelay-dt)
    if(held&&!holdDelay&&!hit?.friend&&!(held==='place'&&useLabel(hit?.id)))g.act(held,hit)
  }
  land.stream(g.pos,inVR?3:5)
}
let lastVitals=''
function drawVitals(){
  const stats=$('#vitals')
  stats.hidden=g.creative
  if(g.creative)return
  const hp=Math.ceil(g.hp),food=Math.ceil(g.hunger)
  const signature=[hp,food,g.armor].join('/')
  if(signature===lastVitals)return
  lastVitals=signature
  const c=stats.getContext('2d')
  stats.setAttribute('aria-label','Health '+hp+' of 10, food '+food+' of 10, armor '+g.armor)
  c.clearRect(0,0,580,32)
  function meter(glyph,x,y,size,color){
    for(let row=0;row<glyph.length;row++)for(let col=0;col<glyph[row].length;col++){
      const pixel=glyph[row][col]
      if(pixel===' ')continue
      c.fillStyle=pixel==='.'?'#172032':pixel==='+'?'#fff1c8':color
      c.fillRect(x+col*size,y+row*size,size,size)
    }
  }
  for(let i=0;i<10;i++){
    const heart=[' ..  .. ','.##..##.','.+#####.','.######.',' .####. ','  .##.  ','   ..   ']
    const apple=['    .##.','   ..   ',' ..##.. ','.+#####.','.######.','.######.',' .####. ','  ....  ']
    meter(i<hp?heart:heart.map(r=>r.replace('+','#')),i*26,6,3,i<hp?'#fc454c':'#684351')
    meter(i<food?apple:apple.map(r=>r.replace('+','#')),556-i*26,4,3,i<food?'#ffb62e':'#5f514c')
  }
  if(g.armor)meter(['.     .','..   ..','.#####.','.+####.','.#####.',' .###. ','  .#.  ','   .   '],276,0,4,g.armor===2?'#26d7ff':'#ef8d51')
}
function draw(dt){
  const p=playing?g.pos:camera.position
  const daylight=playing?g.daylight:startNight?0:1
  document.body.classList.toggle('danger',active()&&g.damageTime>0)
  document.body.classList.toggle('aiming',active()&&!!hit?.mob)
  if(!active()||inVR)focus.visible=false
  if(!playing){
    camera.position.y=(destination===6?mineStart.y+eye:destination?regions[destination].y+7:34)+Math.sin(t*.33)*.13
  }else if(!inVR){
    $('#tips').hidden=t>tipTime
    $('#down').hidden=!(g.flight||g.water)
    const basic=g.creative?g.flight?'Flying':'':('Height '+Math.floor(g.pos.y)+(g.under?'   Air '+Math.ceil(g.air):''))
    const hint=hit?.action||useLabel(hit?.id)
    const prompt=hint?(coarse?'Place':'Right click')+'  ·  '+hint:''
    $('#use').hidden=!prompt
    if($('#use').textContent!==prompt)$('#use').textContent=prompt
    const placeLabel=hint?'Use':'Place'
    if($('#place').textContent!==placeLabel)$('#place').textContent=placeLabel
    drawVitals()
    const phase=daylight<.21?'Night  ·  '+g.night.mobs.length+' nearby':daylight<.73?(g.day>120&&g.day<360?'Dusk':'Dawn'):''
    const location=g.underground?'Caverns':g.village?.name||(g.region?regions[g.region].biome:'')
    const target=hit?.mob?hit.name+'  '+hit.hp:hit?.name||(hit?.id>=65?names[hit.id]:'')
    const status=[location,basic,phase,target].filter(Boolean).join('   /   ')
    $('#meters').hidden=!status
    if($('#meters').textContent!==status)$('#meters').textContent=status
  }
  if(t>noticeTime){
    $('#notice').hidden=true
    if(menuNote){menuNote='';repaint()}
  }
  const phase=playing?g.day:startNight?343:120
  sky(p,t,daylight,inVR,playing&&g.under,phase,!playing,playing?g.underground:destination===6)
  animals(g.land,p,t,daylight,!playing)
  folk(g,p,t,daylight,playing)
  monsters(g,playing,startNight&&!destination?t+2:0)
  land.light(t,daylight,p,playing&&g.hand===46&&g.hasGear(46),phase)
  fx.mining(active()&&g.work>0&&g.strike&&g.land.at(...g.strike.cell)===g.strike.id?g.strike:null,g.strength)
  if(active())fx.ambience(t,walking,g)
  fx.frame(dt,active()&&!inVR&&(!isTool(g.hand)||g.hasGear(g.hand))?g.hand:0,walking,t)
  renderer.render(scene,camera)
}
selectWorld(prefs.slot||0,prefs.creative??true)
title()
draw(0)
window.advanceTime=ms=>{
  const count=Math.max(1,Math.ceil(ms/16.67))
  for(let i=0;i<count;i++)tick(ms/1000/count)
  draw(ms/1000)
}
window.render_game_to_text=()=>JSON.stringify({
  mode:menu||(playing?'play':'title'),world:g.name,rules:g.mode,vr:inVR,controls:menu?controls:undefined,
  coordinates:'Y up in metres, +X east, -Z north, yaw 0 north. Cells are lower corners.',
  player:{...g.pos,vy:g.vy,yaw:g.yaw,pitch:g.pitch,grounded:g.grounded,flight:g.flight,water:g.water,hp:g.hp,air:g.air,hunger:g.hunger,armor:g.armor},
  biome:regions[g.region].biome,village:g.village?.name,destination,visited:g.visited,trades:g.trades,
  people:g.people.map(({uid,name,animal,x,y,z,friend})=>({uid,name,animal,x,y,z,friend})),
  mineLeft:g.mineLeft,plants:g.plants,chest:menu==='chest'?chestContents(g,g.openChest):undefined,
  hands:inVR?vr.state():undefined,target:playing&&!inVR?hit:null,hover:over,
  selected:names[g.hand],belt:g.belt.map(b=>names[b]),line:g.batch,bag:g.pack,mined:g.broken,placed:g.built,crafted:g.crafted,
  tab:g.recipeTab||0,shelf:g.shelf||0,underground:g.underground,recipes:recipes.length,
  chapter:chapters[g.recipeTab||0],uses:g.remaining(),strokes:g.work?g.strength:0,
  night:g.night.active,banished:g.banished,monsters:g.night.mobs.map(m=>({id:m.id,kind:m.kind,x:m.x,y:m.y,z:m.z,hp:m.hp,warning:m.warning})),
  chunks:land.meshes.size,day:g.day,cycling:g.cycle,sound,audio:fx.stats(),saved:g.saved,
  calls:renderer.info.render.calls,triangles:renderer.info.render.triangles
})
renderer.setAnimationLoop(now=>{
  const dt=Math.min(.066,Math.max(0,(now-lastTime)*.001))
  lastTime=now;tick(dt);draw(dt)
})

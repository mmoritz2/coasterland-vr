import assert from 'node:assert/strict'
import {Run,eye} from './play.js'
import {C,recipes,blocks,isTool,names,equippable} from './land.js'
import {chapters,requirement,oreDepth} from './workshop.js'
import {mineChest} from './caverns.js'
import {transfer,chestContents} from './farm.js'

const saves=new Map()
globalThis.localStorage={getItem:k=>saves.get(k)??'null',setItem:(k,v)=>saves.set(k,v)}
const load=(g,x=0,z=0)=>g.land.make(Math.floor(x/C),Math.floor(z/C))
const tick=(g,forward=0,yaw=0)=>g.tick(1/90,{forward,side:0,yaw,jump:false,down:false})
const walk=(g,x,z)=>{
  for(let i=0;i<1400&&Math.hypot(g.pos.x-x,g.pos.z-z)>.1;i++)
    tick(g,1,Math.atan2(g.pos.x-x,g.pos.z-z))
  assert.ok(Math.hypot(g.pos.x-x,g.pos.z-z)<.11,'Walking to '+[x,z]+' from '+JSON.stringify(g.pos))
}
assert.equal(recipes.length,chapters.length*8)
for(let id=65;id<=130;id++){
  assert.ok(names[id]&&equippable(id))
  assert.equal(isTool(id),id>=129)
  if(id>72)assert.ok(recipes.some(([out])=>out===id))
}
for(const [id,n,needs,station] of recipes){
  assert.ok(blocks[id]&&n>0&&(!station||blocks[station]))
  for(const [b,count] of Object.entries(needs))assert.ok(blocks[b]&&count>0)
}
for(let slot=0;slot<3;slot++){
  const g=new Run(slot,false),w=g.land
  for(let a=-1;a<=5;a++)for(let b=-1;b<=1;b++)w.make(a,b)
  walk(g,.5,7.5);walk(g,41.5,7.5)
  assert.equal(g.pos.y,8)
  assert.ok(g.underground)
  walk(g,1,7.5)
  assert.equal(g.pos.y,27)
  assert.equal(g.hp,10)
  const exposed=new Set()
  let open=0
  for(let x=23;x<60;x++)for(let z=-10;z<25;z++)for(let y=1;y<24;y++){
    const id=w.at(x,y,z)
    if(!id)open++
    else if(id>=65&&id<=72&&[w.at(x-1,y,z),w.at(x+1,y,z),w.at(x,y+1,z),w.at(x,y,z-1),w.at(x,y,z+1)].includes(0))
      exposed.add(id)
  }
  assert.equal(exposed.size,oreDepth.length)
  assert.ok(open>8500)
  g.travel(6)
  assert.ok(g.underground&&g.nearby(32))
  assert.equal(w.at(...mineChest),52)
  const origin={...g.pos,y:g.pos.y+eye}
  const dir=mineChest.map((v,i)=>v+.5-[origin.x,origin.y,origin.z][i])
  const [x,y,z]=dir.map(d=>d/Math.hypot(...dir))
  const hit=g.trace(origin,{x,y,z})
  assert.deepEqual(hit.p,mineChest)
  assert.ok(g.act('use',hit))
  for(const id of Object.keys(chestContents(g,mineChest)))transfer(g,+id,true,true)
  assert.deepEqual(chestContents(g,mineChest),{})
  const make=id=>g.craft(recipes.findIndex(r=>r[0]===id))
  make(41);assert.equal(g.hand,41)
  make(121);assert.equal(g.hand,121)
  g.cooldown=0
  assert.ok(g.act('place',{p:[28,10,8],near:[28,11,8],id:14}))
  assert.ok(g.nearby(121))
  g.save()
  const reload=new Run(slot,false)
  load(reload,28,7)
  assert.deepEqual(chestContents(reload,mineChest),{})
  assert.ok(reload.nearby(121))
  assert.equal(reload.land.at(28,11,8),121)
}

const g=new Run(0,true)
load(g);g.creative=false
const w=g.land
const mine=(p,near)=>{g.cooldown=0;return g.act('mine',{id:w.at(...p),p,near})}
for(let id=65;id<=72;id++){
  const p=[3,28,3]
  w.set(...p,id)
  if(requirement(id)){
    g.equip(1);assert.equal(mine(p),false)
  }
  g.equip(129);g.pack[129]=1
  assert.ok(mine(p));assert.equal(g.pack[id],1)
}
for(let z=2;z<7;z++)w.set(4,28,z,3)
g.yaw=0
assert.ok(mine([4,28,6]));assert.equal(g.pack[3],5)
g.revert();assert.equal(g.pack[3],0)
for(let x=4;x<7;x++)for(let y=27;y<30;y++)w.set(x,y,3,128)
w.set(6,28,3,72)
g.pack[130]=1;g.equip(130)
assert.ok(mine([5,28,3],[5,28,4]))
assert.equal(g.pack[128],8);assert.equal(w.at(6,28,3),72);assert.equal(g.remaining(),539)
g.revert();assert.equal(g.remaining(),540);assert.equal(g.pack[128],0)
for(let i=0;i<30;i++)tick(g)
g.hp=4;g.pack[56]=1
assert.ok(g.act('use',{id:124}));assert.equal(g.hp,10);assert.equal(g.pack[56],0)
w.set(0,26,6,123);g.grounded=true;tick(g)
assert.ok(g.vy>12)
console.log('Passed cave access on all seeds, exposed deposits, mine supplies, forging, save reload, tool tiers, area mining, undo and devices')

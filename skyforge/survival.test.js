import assert from 'node:assert/strict'
import {pantry,loft,gearHub} from './mill.js'
import {chestContents,transfer,eat} from './farm.js'
import {Run} from './play.js'
import {recipes,uses,equippable} from './land.js'

const db=new Map()
globalThis.localStorage={getItem:key=>db.get(key)??'null',setItem:(k,v)=>db.set(k,v)}
function start(reset=true,creative=false){
  if(reset)db.clear()
  const g=new Run(0,creative)
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)g.land.make(i,j)
  return g
}
const advance=(g,seconds)=>{
  for(let i=0;i<seconds*90;i++)g.tick(1/90,{forward:0,side:0,yaw:0,jump:false,down:false})
}
const recipe=id=>recipes.findIndex(r=>r[0]===id)
const craft=(g,id)=>g.craft(recipe(id))
const mine=(g,x,y,z)=>g.act('mine',{id:g.land.at(x,y,z),p:[x,y,z]})
const place=(g,x,z)=>{
  advance(g,.4)
  assert.ok(g.act('place',{p:[x,26,z],near:[x,27,z],id:1}))
}
// Follow the recipe chains from logs and raw minerals. Check station proximity,
// ingredient consumption and persistence across a reload.
let g=start()
g.pack={4:4,3:12,20:2}
craft(g,5);craft(g,5);craft(g,5)
craft(g,48);craft(g,40)
assert.equal(g.pack[48],3)
assert.equal(g.hand,40)
craft(g,41)
assert.equal(g.pack[41],undefined)
assert.equal(g.pack[3],12)
craft(g,32);place(g,-1,5)
assert.ok(g.nearby(32))
craft(g,41)
assert.equal(g.hand,41)
craft(g,33);place(g,1,5)
assert.ok(g.nearby(33))
craft(g,31);craft(g,49);craft(g,49);craft(g,42)
assert.equal(g.pack[49],1)
assert.equal(g.pack[20],0)
assert.equal(g.pack[31],1)
assert.equal(g.hand,42)
for(let z=1;z<4;z++)g.land.set(0,27,z,3)
advance(g,.4)
const n=g.pack[3]
assert.ok(mine(g,0,27,3))
assert.equal(g.pack[3],n+3)
assert.equal(g.remaining(),uses[2]-1)
g.revert()
assert.equal(g.remaining(),uses[2])
assert.equal(g.pack[3],n)
advance(g,.4)
g.wearLeft[42]=1
mine(g,0,27,3)
assert.equal(g.hasGear(42),false)
g.revert()
assert.equal(g.remaining(),1)
assert.equal(g.hasGear(42),true)
g.save()
g=start(false)
assert.ok(g.nearby(32)&&g.nearby(33))
assert.equal(g.remaining(),1)
g.pos.x=8
assert.ok(!g.nearby(32)&&!g.nearby(33))
g.pos.x=.5
g.land.set(-1,27,5,0)
assert.ok(!g.nearby(32))

// Every recipe can be made at its intended station. Ingredient checks also
// prevent a second craft when the materials have been spent.
assert.equal(recipes.length,112)
for(const [i,[id,n,needs,station]] of recipes.entries()){
  g=start()
  g.pack={...needs}
  if(station)g.land.set(2,27,5,station)
  assert.ok(g.afford(recipes[i]))
  g.craft(i)
  assert.equal(g.pack[id],n)
  assert.equal(g.afford(recipes[i]),false)
  if(equippable(id))assert.equal(g.hand,id)
}
for(const [tool,id,offsets] of [
  [43,4,[[0,0,0],[0,1,0],[0,2,0],[0,3,0]]],
  [44,2,[[0,0,0],[0,0,-1],[0,0,-2]]],
  [45,7,[[0,0,0],[1,0,0],[0,0,1],[-1,0,0]]],
]){
  g=start();g.pack[tool]=1;g.equip(tool)
  for(const [a,b,c] of offsets)g.land.set(a,27+b,3+c,id)
  mine(g,0,27,3)
  assert.equal(g.pack[id],offsets.length)
  assert.equal(g.remaining(),uses[tool-40]-1)
}

g=start()
g.land.set(0,27,4,20)
for(let i=0;i<4;i++){
  assert.equal(g.land.at(0,27,4),20)
  assert.ok(mine(g,0,27,4))
  advance(g,.35)
}
assert.equal(g.pack[20],1)
g.hp=2;g.pack[50]=1;g.heal()
assert.equal(g.hp,7)
assert.equal(g.pack[50],0)

// The first visitor must give warning before dealing any damage.
g=start();g.day=343
let warned=false
g.fx=event=>{if(event==='growl')warned=true}
advance(g,2)
assert.ok(g.night.active&&g.night.mobs.length===1)
assert.equal(g.hp,10)
advance(g,3)
assert.ok(warned&&g.hp<10)
advance(g,8)
assert.deepEqual(g.night.mobs.map(m=>m.kind),[0,1,2])
g.day=120;advance(g,.1)
assert.ok(!g.night.active&&!g.night.mobs.length&&g.nights===1)

// A covered shelter is safe, including when the player aims through a wall.
g=start();g.day=343
for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
  for(let h=a||b?27:29;h<=29;h++)g.land.set(a,h,6+b,5)
}
advance(g,20)
assert.ok(g.night.mobs.length>=3)
assert.equal(g.hp,10)
assert.equal(g.trace({x:.5,y:28.62,z:6.5},{x:0,y:0,z:-1}).id,5)
for(const id of [34,35]){
  g=start();g.day=343
  g.land.set(1,27,6,id)
  advance(g,24)
  assert.equal(g.hp,10)
  assert.ok(g.night.active&&g.night.mobs.length>0)
  g.rest()
  assert.ok(g.night.active)
  g.land.set(2,27,6,36)
  g.rest()
  assert.ok(g.daylight>.21&&!g.night.mobs.length&&!g.night.active)
}

g=start();g.day=343
advance(g,2)
let hit=g.trace({x:.5,y:28.62,z:6.5},{x:0,y:Math.sin(-.25),z:-Math.cos(.25)})
assert.equal(hit.name,'Briarback')
for(let i=0;i<3;i++){
  assert.ok(g.act('mine',hit))
  advance(g,.35)
}
assert.equal(g.banished,1)
assert.equal(g.pack[51],1)
advance(g,4)
g.equip(47);g.pack[47]=1
assert.ok(g.act('place',{mob:g.night.mobs[0].id}))
assert.equal(g.pack[51],2)
assert.equal(g.remaining(),uses[7]-1)
g.save()
g=start(false)
assert.equal(g.banished,2)
assert.equal(g.pack[51],2)
g=start(true,true);g.day=343
advance(g,25)
assert.equal(g.night.mobs.length,5)
assert.equal(g.hp,10)
// Verify persistent per-chest stacks, guarded mining and no regenerated loot.
g=start()
for(let i=0;i<3;i++){
  const valley=new Run(i,false)
  valley.land.make(-1,0);valley.land.make(-1,-2)
  assert.equal(valley.land.at(...gearHub),22)
  assert.equal(valley.land.at(...pantry),52)
  assert.equal(valley.land.at(...loft),52)
  valley.land.make(0,0);valley.land.make(-1,-1)
  // Walk from spawn across each world's riverbank and through the mill door.
  const route=[[-2.5,5.5],[-2.5,1.5],[-2.5,-3.5]]
  for(let z=-5;z>=-16;z--)route.push([-3.5+Math.ceil((z+5)*.4),z+.5])
  route.push([-7.5,-21.5])
  for(const [x,z] of route){
    const p=valley.pos
    for(let k=0;k<260&&Math.hypot(p.x-x,p.z-z)>.07;k++){
      valley.tick(1/90,{forward:1,side:0,jump:false,down:false,yaw:Math.atan2(p.x-x,p.z-z)})
    }
    assert.ok(Math.hypot(p.x-x,p.z-z)<=.07,valley.name+' has a blocked path at '+[x,z])
  }
  assert.ok(valley.nearby(32)&&valley.nearby(33))
}
assert.equal(mine(g,...pantry),false)
g.openChest=pantry
transfer(g,58,true,false)
assert.equal(g.pack[58],1)
assert.equal(chestContents(g,pantry)[58],3)
assert.equal(chestContents(g,loft)[49],4)
g=start(false)
g.openChest=pantry
assert.equal(chestContents(g,pantry)[58],3)
for(const id of Object.keys(chestContents(g,pantry)))transfer(g,+id,true,true)
assert.equal(g.pack[58],4)
assert.ok(mine(g,...pantry))
g.equip(52)
advance(g,.5)
assert.ok(g.act('place',{p:[-2,26,2],id:1,near:pantry}))
assert.deepEqual(chestContents(g,pantry),{})
transfer(g,57,false,true)
assert.equal(chestContents(g,pantry)[57],2)
assert.equal(g.pack[57],undefined)
assert.equal(g.undo.length,0)
g=start(false)
assert.equal(chestContents(g,pantry)[57],2)
assert.equal(mine(g,...pantry),false)

const crop=[-2,27,1]
assert.equal(g.land.at(...crop),55)
assert.ok(g.act('place',{id:55,p:crop}))
assert.equal(g.pack[56],3)
assert.equal(g.land.at(...crop),53)
advance(g,27)
assert.equal(g.land.at(...crop),54)
g.save();g=start(false)
advance(g,35)
assert.equal(g.land.at(...crop),55)
assert.equal(Object.keys(g.plants).length,0)
g.land.set(2,27,5,33)
craft(g,57)
assert.equal(g.pack[57],2)
g.hunger=2;g.hp=6
advance(g,2);assert.equal(g.hp,6)
eat(g,57)
assert.ok(g.hunger>5&&g.hp>7)
assert.equal(g.pack[57],1)
assert.ok(mine(g,...crop))
assert.equal(g.pack[56],3)
g.revert()
assert.equal(g.land.at(...crop),55)
assert.equal(g.pack[56],0)

g=start();g.land.set(1,27,4,61)
assert.equal(mine(g,1,27,4),false)
g.pack[41]=1;g.equip(41)
assert.ok(mine(g,1,27,4))
assert.equal(g.pack[61],1)
g.land.set(1,27,5,32)
g.pack[49]=4;g.pack[61]+=2
craft(g,60);g.hurt(2,true)
assert.equal(g.hp,8.5)
craft(g,62);g.hurt(2,true)
assert.equal(g.hp,7.5)
g.hurt(2)
assert.equal(g.hp,5.5)
console.log('Passed crops, baking, food, storage, sapphire mining and armor')
console.log('Passed 112 recipes, stations, tiered tools, wear, saves, healing, shelter, monster cues, night shards and dawn')

import assert from 'node:assert/strict'
import {Run,eye} from './play.js'
import {settle,trade} from './locals.js'
import {regions,regionAt} from './regions.js'
import {surface} from './sound.js'

const store=new Map()
globalThis.localStorage={getItem:k=>store.get(k)??'null',setItem:(k,v)=>store.set(k,v)}
const idle={forward:0,side:0,jump:false,down:false,yaw:0}
function load(g,i){
  g.travel(i)
  const {x,z}=regions[i]
  for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++)g.land.make(x/16+a,z/16+c)
  settle(g)
}
for(let slot=0;slot<3;slot++){
  const g=new Run(slot,false)
  const heard=[],animals=new Set()
  g.fx=(type,point)=>heard.push({type,point})
  for(let i=0;i<regions.length;i++){
    const town=regions[i]
    g.day=100
    g.night.active=false
    load(g,i)
    const {x,y,z}=g.pos
    assert.equal(regionAt(x,z),i)
    assert.ok(!g.blocked(x,y,z))
    for(const m of g.people)if(m.animal)animals.add(m.animal)
    if(!i)continue
    assert.equal(g.village,town)
    assert.equal(g.people.length,7)
    assert.ok(g.visited[i])
    const origin={x,y:y+eye,z}
    const look={x:0,y:Math.sin(g.pitch),z:-Math.cos(g.pitch)}
    const target=g.trace(origin,look)
    assert.equal(target.friend,1)
    const block=[town.x,y+1,town.z+7]
    g.land.set(...block,3)
    assert.equal(g.trace(origin,look).id,3)
    g.land.set(...block,0)
    assert.ok(g.act('place',target))
    g.pack[1]=1;g.pack[58]=0
    trade(g,0)
    assert.equal(g.pack[1],1)
    g.pack[1]=2;trade(g,0)
    assert.equal(g.pack[1],0)
    assert.equal(g.pack[58],3)
    const animal=g.people.find(m=>m.animal)
    g.cooldown=0
    assert.ok(g.act('place',{friend:animal.uid}))
    assert.ok(animal.friend>0)
    assert.equal(g.pack[58],2)
    assert.ok(heard.some(h=>h.type===animal.animal&&h.point===animal))
    g.day=340
    for(let j=0;j<90;j++)g.tick(1/90,idle)
    const m=g.night.mobs[0]
    assert.equal(m.kind,[0,3,4,5,6,5][i])
    assert.ok(heard.some(h=>h.point===m))
    assert.ok(g.people.every(e=>e.animal))
    g.day=100
    for(let j=0;j<10;j++)g.tick(1/90,idle)
    assert.equal(g.night.mobs.length,0)
    assert.ok(g.people.some(e=>!e.animal))
  }
  assert.equal(animals.size,8)
  g.save()
  const loaded=new Run(slot,false)
  assert.equal(loaded.trades,5)
  assert.deepEqual(loaded.visited,g.visited)
  assert.equal(loaded.village.name,'Bluehaven')
}
assert.equal(new Set([1,2,3,4,9,11,12,20].map(surface)).size,8)
console.log('Passed all three worlds, 5 villages, 8 animals, trade, feeding, occlusion, regional nights, positioned calls and 8 sound surfaces')

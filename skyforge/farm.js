import {names,key,index,plot,isTool} from './land.js'
import {pantry,loft} from './mill.js'
import {mineChest} from './caverns.js'

export const food={57:4,58:2,59:7}
const initial={
  [mineChest]:{4:4,5:8,48:4,65:3,73:2,57:2,10:6,3:7},
  [pantry]:{4:3,53:2,58:4,57:2,32:1},
  [loft]:{49:4,61:1,56:5,16:2,36:1}
}

export function chestContents(g,p){
  if(g.chests[p])return g.chests[p]
  const [x,,z]=p
  // A new chest placed on a former treasure site must start empty.
  return g.land.edits[key(x,z)]?.[index(...p)]===undefined?initial[p]??{}:{}
}

export function inventoryIds(pack){
  return Object.keys(pack).map(Number).filter(id=>pack[id]>0&&!isTool(id)&&id!==60&&id!==62)
}

export function transfer(g,id,take,all){
  if(!g.openChest||g.land.at(...g.openChest)!==52)return
  const box=g.chests[g.openChest]??={...chestContents(g,g.openChest)}
  const [src,dst]=take?[box,g.pack]:[g.pack,box]
  if(!inventoryIds(src).includes(id))return
  if(!take&&!box[id]&&inventoryIds(box).length>=16)return g.notify('Chest full • take a stack first')
  const n=all?src[id]:1
  dst[id]=(dst[id]||0)+n;src[id]-=n
  if(!src[id])delete src[id]
  g.undo.length=0
  g.fx('tick');g.mark();g.save()
}

export function eat(g,id){
  if(!food[id]||!g.creative&&!g.pack[id])return g.notify('Find apples in leaves or bake grain at a kiln')
  if(g.hunger>9&&g.hp>=10)return g.notify('Already full')
  if(!g.creative)g.pack[id]--
  g.hunger=Math.min(10,g.hunger+food[id])
  g.hp=Math.min(10,g.hp+food[id]*.4)
  g.fx('eat');g.notify('Ate '+names[id].toLowerCase());g.mark();g.save()
}

export function useBlock(g,hit){
  const {id,p}=hit
  if(id===52){
    g.openChest=p;g.chestPage=0
    g.fx('chest',p);g.open('chest')
  }else if(id===121||id===122){
    g.recipeTab=id===121?5:6;g.open('craft')
    g.notify(id===121?'Forge steel here. See Devices and Delving for upgrades.':'Cut stone or select Jewels to compress gemstones.')
  }else if(id===124){
    if(g.hp>=10){g.notify('Already healthy');return true}
    if(!g.creative&&!g.pack[56]){g.notify('The spring needs one grain');return true}
    if(!g.creative){g.pack[56]--;g.undo.length=0}
    g.hp=10;g.fx('craft');g.mark();g.save();g.notify('Health restored')
  }else if(id===125){
    g.respawn();g.fx('arrival');g.notify('Returned to camp')
  }else if(id===32||id===33){
    g.recipeTab=id===32?2:1;g.open('craft')
    if(id===33)g.notify('Choose Metals for ore, Lights or Glass for decoration, Farm for food.')
  }else if(id===36)g.rest()
  else if(plot(id)){
    if(id===55){
      g.land.set(...p,53)
      g.plants[p]=g.age
      g.pack[56]=(g.pack[56]||0)+3
      g.undo.length=0
      g.remesh([[...p,id]]);g.fx('mine',p,55)
      g.notify('+3 grain • replanted');g.mark()
    }else{
      const covered=g.land.at(p[0],p[1]+1,p[2])!==0
      g.notify(covered?'Clear the block above the wheat':('Wheat • '+Math.max(1,Math.ceil(60-g.age+g.plants[p]))+'s to harvest'))
    }
  }else return false
  g.cooldown=.32
  return true
}

// Time only advances during play. Check loaded beds once per second, then
// rebuild each affected chunk once, even when an entire field ripens.
export function tend(g,dt,effort){
  if(!g.creative){
    const prev=g.hunger
    g.hunger=Math.max(0,prev-dt*effort/72)
    if(prev>3&&g.hunger<=3)g.notify('Hungry • open Bag → Food')
  }
  const before=g.age
  g.age+=dt
  if(Math.floor(before)===Math.floor(g.age))return
  const changed=[]
  for(const [coord,start] of Object.entries(g.plants)){
    const p=coord.split(',').map(Number)
    if(!g.land.chunks.has(key(p[0],p[2])))continue
    const id=g.land.at(...p)
    if(id!==53&&id!==54){delete g.plants[coord];continue}
    if(g.land.at(p[0],p[1]+1,p[2])!==0){
      g.plants[coord]+=1
      continue
    }
    const next=g.age-start>=60?55:g.age-start>=25?54:53
    if(id===next)continue
    g.land.set(...p,next)
    if(next===55)delete g.plants[coord]
    changed.push([...p,id])
  }
  if(changed.length){g.remesh(changed);g.dirty=true}
}

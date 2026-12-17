import {regions,regionAt,townAt} from './regions.js'
import {locals,localTarget,interact} from './locals.js'
import {Night} from './night.js'
import {mineStart} from './caverns.js'
import {deepRock,tier,toolName,requirement} from './workshop.js'
import {chestContents,inventoryIds,tend,useBlock} from './farm.js'
import {World,solid,names,recipes,H,C,key,index,isTool,uses,plot,equippable,rand} from './land.js'

export const places=['Green Hollow','Birch Bend','Cedar Run']
const seeds=[51,13,802]
export const home={x:.5,y:27,z:6.5}
export const eye=1.62
const materials=[1,5,3,4,9,8,10,7]
export const storage={
  ok:true,
  get(key){try{return JSON.parse(localStorage.getItem('blockvale.v1.'+key))}catch{this.ok=false}},
  set(key,value){
    try{localStorage.setItem('blockvale.v1.'+key,JSON.stringify(value));return true}
    catch{this.ok=false;return false}
  }
}

export class Run {
  constructor(slot,creative){
    this.slot=slot;this.creative=creative
    this.name=places[slot]
    this.mode=creative?'Creative':'Survival'
    this.id='world.'+slot+'.'+this.mode
    const saved=storage.get(this.id)
    this.saved=!!saved
    this.land=new World(seeds[slot],saved?.edits)
    this.pos={...home};this.yaw=0;this.pitch=-.34;this.vy=0
    this.hp=10;this.air=10;this.flight=false;this.grounded=false
    this.slotIndex=0;this.belt=materials.slice()
    this.pack={};this.broken=0;this.built=0;this.crafted=0;this.day=80;this.cycle=true
    this.wearLeft={};this.night=new Night();this.banished=0;this.nights=0
    this.lastHit=null;this.strength=0;this.work=0
    this.hunger=10;this.chests={};this.plants={};this.age=0
    this.people=[];this.visited={0:true};this.trades=0
    this.open=()=>{}
    this.batch=false;this.undo=[];this.dirty=false
    this.sinceSave=0;this.cooldown=0
    if(saved)for(const k of this.fields)if(saved[k]!==undefined)this[k]=saved[k]
    this.notify=()=>{};this.change=()=>{};this.fx=()=>{};this.remesh=()=>{}
  }
  get fields(){return ['pos','yaw','pitch','hp','flight','slotIndex','belt','pack','broken','built','crafted','day','cycle','batch','wearLeft','banished','nights','age','hunger','chests','plants','visited','trades']}
  get region(){return regionAt(this.pos.x,this.pos.z)}
  get village(){return townAt(this.pos.x,this.pos.z)}
  get underground(){
    const {x,y,z}=this.pos
    return y<23&&this.land.height(Math.floor(x),Math.floor(z))>y+2
  }
  travel(i){
    const t=i===6?mineStart:regions[i]
    if(!t)return
    if(!i)this.respawn()
    else{
      const p=i===6?t:{x:t.x+.5,y:t.y+1,z:t.z+9.5}
      this.land.make(Math.floor(p.x/C),Math.floor(p.z/C))
      Object.assign(this.pos,p)
      while(this.blocked(this.pos.x,this.pos.y,this.pos.z)&&this.pos.y<H)this.pos.y++
      this.pitch=-.13;this.yaw=i===6?-Math.PI/2:0;this.vy=0;this.flight=false;this.air=10
      this.night.reset();this.night.delay=this.night.shield=.6;this.night.serial=0
    }
    this.area=null;this.visited[i]=true;this.grounded=false
    this.strike=null;this.lastHit=null;this.cooldown=0;this.work=0
    this.mark();this.save()
  }
  get armor(){return this.pack[62]?2:this.pack[60]?1:0}
  get hand(){return this.belt[this.slotIndex]}
  get daylight(){return Math.min(1,Math.max(0,.65+Math.cos((this.day-120)*Math.PI/240)*1.1))}
  get water(){return this.sample(1.2)===12}
  get under(){return this.sample(eye)===12}
  sample(h){return this.land.at(Math.floor(this.pos.x),Math.floor(this.pos.y+h),Math.floor(this.pos.z))}
  save(){
    const state={edits:this.land.edits}
    for(const k of this.fields)state[k]=this[k]
    if(!storage.set(this.id,state))this.notify('Browser storage unavailable. Changes may not save.')
    else this.saved=true
    this.sinceSave=0;this.dirty=false
  }
  mark(){
    this.dirty=true;this.change()
  }
  select(i){
    this.slotIndex=(i+this.belt.length)%this.belt.length
    this.mark();this.fx('tick')
  }
  equip(id){
    const i=this.belt.indexOf(id)
    if(i<0)this.belt[this.slotIndex]=id
    this.select(i<0?this.slotIndex:i)
  }
  trace(origin,direction){
    return localTarget(this,origin,direction,this.night.target(origin,direction,this.land.trace(origin,direction,7,true)))
  }
  nearby(id,r=5,origin=this.pos){
    const {x,y,z}=origin
    for(let a=Math.floor((x-r)/C);a<=Math.floor((x+r)/C);a++)
      for(let b=Math.floor((z-r)/C);b<=Math.floor((z+r)/C);b++){
        const c=this.land.chunks.get(a+','+b)
        if(!c)continue
        for(const i of c.stations){
          if(c.data[i]!==id)continue
          const xx=a*C+Math.floor(i/H)%C+.5,zz=b*C+Math.floor(i/(C*H))+.5
          if((xx-x)**2+(zz-z)**2+(i%H+.5-y)**2<=r*r)return true
        }
      }
    return false
  }
  hasGear(id){return this.creative||this.pack[id]>0}
  remaining(id=this.hand){return this.creative?Infinity:(this.wearLeft[id]??(id===129?320:id===130?540:uses[id-40]))}
  wear(id){
    if(this.creative||!isTool(id)||id===46)return
    this.wearLeft[id]=this.remaining(id)-1
    if(!this.wearLeft[id]){
      this.pack[id]--;delete this.wearLeft[id]
      this.notify(names[id]+' wore out')
    }
  }
  heal(){
    if(this.hp>=10||!this.pack[50])return this.notify(this.hp>=10?'Already healthy':'Make balm from leaves and meadow')
    this.pack[50]--;this.hp=Math.min(10,this.hp+5)
    this.fx('craft');this.mark();this.save()
  }
  rest(){
    if(!this.nearby(36))return this.notify('Place a bedroll within five blocks')
    this.day=4;this.hp=10;this.night.reset()
    if(this.night.active)this.nights++
    this.night.active=false
    this.notify('Rested until sunrise');this.mark();this.save()
  }
  afford(recipe){
    if(this.creative)return true
    if(recipe[3]&&!this.nearby(recipe[3]))return false
    return Object.entries(recipe[2]).every(([id,n])=>(this.pack[id]||0)>=n)
  }
  craft(i){
    const recipe=recipes[i]
    if(!recipe)return
    if(!this.creative&&recipe[3]&&!this.nearby(recipe[3]))return this.notify('Place a '+names[recipe[3]]+' within five blocks')
    if(!this.afford(recipe))return this.notify('Gather the ingredients first')
    const [id,count,needs]=recipe
    if(!this.creative){
      for(const [b,n] of Object.entries(needs))this.pack[b]-=n
      this.crafted+=count
      this.undo.length=0
    }
    if(!this.creative||!equippable(id))this.pack[id]=(this.pack[id]||0)+count
    if(equippable(id))this.equip(id)
    else this.mark()
    this.notify('Made '+count+' × '+names[id]);this.fx('craft')
    this.save()
  }
  occupied(x,y,z){
    const p=this.pos
    return p.x+.29>x&&p.x-.29<x+1&&p.y+1.8>y&&p.y<y+1&&p.z+.29>z&&p.z-.29<z+1
  }
  blocked(x,y,z){
    for(let a=Math.floor(x-.29);a<=Math.floor(x+.29);a++)
      for(let c=Math.floor(z-.29);c<=Math.floor(z+.29);c++)
        for(let b=Math.floor(y+.001);b<=Math.floor(y+1.799);b++)
          if(solid(this.land.at(a,b,c)))return true
    return false
  }
  act(action,hit,heading=this.yaw){
    if(!hit||this.cooldown>0)return false
    if(hit.friend)return action==='pick'?false:interact(this,hit)
    if(hit.mob)return action==='pick'?false:this.night.pulse(this,hit.mob)
    if(action==='pick'){this.equip(plot(hit.id)?53:hit.id);return true}
    if((action==='place'||action==='use')&&useBlock(this,hit))return true
    if(action==='use')return false
    if(action==='place'&&(this.hand===46||this.hand===47))return false
    const mine=action==='mine'||isTool(this.hand),cell=mine?hit.p:hit.near
    if(!cell)return false
    const id=mine?hit.id:this.hand
    if(mine&&id===52&&inventoryIds(chestContents(this,cell)).length){
      this.notify('Empty this chest before mining it');return false
    }
    const tool=isTool(this.hand)&&this.hasGear(this.hand)?this.hand:0
    const stone=[3,14,16,18,20,21,61].includes(id)||deepRock(id)
    if(mine&&!this.creative&&tier(tool)<requirement(id)){
      this.notify(names[id]+' needs a '+toolName[requirement(id)].toLowerCase()+' or better');return false
    }
    const leaves=[7,15,19].includes(id),soil=[1,2,6,11,13].includes(id)
    const bonus=(stone&&tier(tool)>0)||(tool===43&&id===4)||(soil&&tool===44)||(leaves&&tool===45)
    if(mine&&!this.creative){
      const cost=stone?(id===3?3:4):id===4?2:1
      const needed=bonus?(tool===40&&cost>3?2:1):cost
      const target=cell.join(',')+'-'+id
      if(target!==this.lastHit||this.work<=0){this.lastHit=target;this.strength=0}
      this.work=1.35
      if(++this.strength<needed){
        this.strike={cell,needed,id}
        this.cooldown=.23;this.fx('chip',cell,id)
        this.notify(names[id]+' • '+this.strength+' / '+needed+'  ·  Keep mining')
        return true
      }
    }
    this.lastHit=null;this.work=0;this.strike=null
    const changes=[]
    let apples=0
    const stock=mine||this.creative?Infinity:this.pack[id]||0
    if(!mine&&!stock){this.notify('No '+names[id]+' left. Mine or craft some.');return false}
    const dx=-Math.sin(heading),dz=-Math.cos(heading)
    const alongX=Math.abs(dx)>Math.abs(dz)
    let offsets=[[0,0,0]]
    const row=(!mine&&this.batch)?5:mine&&bonus&&tool===129?5:mine&&bonus&&(tool===44||tool===42)?3:1
    for(let n=1;n<row;n++)offsets.push([alongX?Math.sign(dx)*n:0,0,alongX?0:Math.sign(dz)*n])
    if(mine&&bonus&&tool===130){
      const axis=hit.near?.findIndex((v,i)=>v!==cell[i])??(alongX?0:2)
      for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++)if(a||b)
        offsets.push(axis===1?[a,0,b]:axis===0?[0,a,b]:[a,b,0])
    }
    if(mine&&bonus&&tool===43)for(let i=1;i<=5;i++)offsets.push([0,i,0])
    if(mine&&bonus&&tool===45)offsets.push([1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0])
    for(const [a,b,c] of offsets){
      if(changes.length>=stock)break
      const x=cell[0]+a,y=cell[1]+b,z=cell[2]+c
      const old=this.land.at(x,y,z)
      if(y<1||y>=H-1){
        if(changes.length&&tool===130)continue
        this.notify(y<1?'Solid bedrock':'Build limit reached');break
      }
      if(mine&&old!==hit.id&&(tool===45||tool===130))continue
      if(mine?old!==hit.id:solid(old)||this.occupied(x,y,z)||this.night.mobs.concat(this.people).some(m=>
        Math.abs(x+.5-m.x)<.8&&Math.abs(z+.5-m.z)<.8&&y+1>m.y&&y<m.y+2))break
      const natural=mine&&leaves&&!this.creative&&this.land.edits[key(x,z)]?.[index(x,y,z)]===undefined
      if(!this.land.set(x,y,z,mine?0:id))break
      if(natural&&rand(x,z,y+43)<.19)apples++
      changes.push([x,y,z,old])
    }
    if(!changes.length)return false
    const delta=changes.length*(mine?1:-1)
    const drop=plot(id)?53:id,extra={}
    const planted={}
    if(plot(id))for(const [x,y,z] of changes){
      const coord=[x,y,z]
      if(mine){
        if(id===55)extra[56]=(extra[56]||0)+3
        else planted[coord]=this.plants[coord]??this.age
        delete this.plants[coord]
      }else this.plants[coord]=this.age
    }
    if(apples)extra[58]=apples
    if(!this.creative)this.pack[drop]=(this.pack[drop]||0)+delta
    for(const [other,n] of Object.entries(extra))this.pack[other]=(this.pack[other]||0)+n
    if(mine)this.broken+=changes.length
    else this.built+=changes.length
    this.undo.push({changes,id,drop,extra,planted,delta,tool:mine&&bonus?tool:0,remaining:this.remaining(tool),quantity:this.pack[tool]})
    if(this.undo.length>40)this.undo.shift()
    this.cooldown=mine&&!bonus&&!this.creative?.31:.155
    this.remesh(changes);this.fx(mine?'mine':'place',cell,id)
    if(mine&&!this.creative){
      const found=Object.entries(extra).map(([item,n])=>'   +'+n+' '+names[item]).join('')
      this.notify('+'+changes.length+' '+names[drop]+(found||'  ·  '+this.pack[drop]+' in bag'))
    }
    if(mine&&bonus)this.wear(tool)
    this.mark()
    return true
  }
  revert(){
    const last=this.undo.at(-1)
    if(!last)return this.notify('Nothing to undo')
    const {changes,id,delta,drop,extra,planted}=last
    for(const [x,y,z,old] of changes){
      if(solid(old)&&this.occupied(x,y,z))return this.notify('Step away from that block first')
      if(!this.land.chunks.has(key(x,z)))return this.notify('Move closer to your last edit')
    }
    this.undo.pop()
    for(const c of changes)this.land.set(...c)
    if(!this.creative)this.pack[drop]-=delta
    for(const [other,n] of Object.entries(extra))this.pack[other]-=n
    for(const [x,y,z] of changes)delete this.plants[[x,y,z]]
    Object.assign(this.plants,planted)
    if(last.tool&&!this.creative){
      this.pack[last.tool]=last.quantity
      this.wearLeft[last.tool]=last.remaining
    }
    if(delta>0)this.broken-=delta;else this.built+=delta
    this.remesh(changes.map(([x,y,z])=>[x,y,z,id]));this.fx('tick');this.mark();this.notify('Edit undone')
  }
  fly(){
    if(!this.creative)return this.notify('Flight is available in Creative')
    this.flight=!this.flight;this.vy=0
    this.notify(this.flight?'Flight on':'Flight off')
    this.mark()
  }
  respawn(){
    this.night.reset()
    Object.assign(this.pos,home)
    this.land.make(0,0)
    while(this.blocked(this.pos.x,this.pos.y,this.pos.z)&&this.pos.y<H)this.pos.y++
    this.yaw=0;this.pitch=-.34;this.vy=0;this.flight=false;this.air=10
    this.mark()
  }
  hurt(n,monster=false){
    if(this.creative)return
    this.damageTime=.32
    if(monster)n*=1-this.armor*.25
    this.hp-=n;this.fx('hurt');this.mark()
    if(this.hp<=0){
      this.respawn();this.hp=10; this.hunger=Math.max(6,this.hunger)
      this.notify('Back at camp • inventory kept')
    }else this.notify('−'+n+' health')
  }
  tick(dt,input){
    const p=this.pos,swim=this.water
    const {forward,side,jump,down,yaw,sprint}=input
    tend(this,dt,forward||side?sprint?2.5:1.4:1)
    if(this.cycle)this.day=(this.day+dt)%480
    this.cooldown=Math.max(0,this.cooldown-dt)
    this.work=Math.max(0,this.work-dt)
    this.damageTime=Math.max(0,(this.damageTime||0)-dt)
    this.facing=yaw
    this.night.step(this,dt)
    locals(this,dt)
    this.sinceSave+=dt
    const speed=(this.flight?7:swim?3.2:4.6)*(sprint&&this.hunger>1?1.65:1)*dt/Math.max(1,Math.hypot(forward,side))
    const c=Math.cos(yaw),s=Math.sin(yaw)
    for(const [k,d] of [['x',(side*c-forward*s)*speed],['z',(-forward*c-side*s)*speed]]){
      if(!d)continue
      const original=p[k]
      p[k]+=d
      if(!this.blocked(p.x,p.y,p.z))continue
      if((this.grounded||swim)&&!this.flight&&!this.blocked(p.x,p.y+1,p.z)&&!this.blocked(k==='x'?original:p.x,p.y+1,k==='z'?original:p.z))
        p.y=Math.floor(p.y+.01)+1
      else p[k]=original
    }
    if(this.flight)this.vy=(Number(jump)-Number(down))*6
    else if(swim)this.vy=jump?4.7:down?-3:-.85
    else if(this.grounded&&this.sample(-.08)===123){this.vy=14.8;this.fx('jump')}
    else if(jump&&this.grounded)this.vy=8.45
    else this.vy=Math.max(-28,this.vy-dt*23)
    const target=p.y+this.vy*dt
    this.grounded=false
    if(this.blocked(p.x,target,p.z)){
      if(this.vy<=0){
        p.y=Math.floor(target+.001)+1
        this.grounded=true
        if(this.vy<-15&&this.sample(.1)!==12&&this.sample(-.08)!==123)this.hurt(Math.floor((-this.vy-12)/2))
      }else p.y=Math.floor(target+1.799)-1.8
      this.vy=0
    }else p.y=Math.min(target,H+4)
    if(!this.creative){
      if(this.under){
        this.air-=dt
        if(this.air<0){this.hurt(2);this.air=1.5}
      }else{
        this.air=10
        if(this.hunger>=4)this.hp=Math.min(10,this.hp+dt*.12)
      }
    }
    if(this.sinceSave>(this.dirty?1:12))this.save()
  }
}

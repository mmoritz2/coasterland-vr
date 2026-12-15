import {World,solid,names,recipes,H} from './land.js'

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
    this.batch=false;this.undo=[];this.dirty=false
    this.sinceSave=0;this.cooldown=0
    if(saved)for(const k of this.fields)if(saved[k]!==undefined)this[k]=saved[k]
    this.notify=()=>{};this.change=()=>{};this.fx=()=>{};this.remesh=()=>{}
  }
  get fields(){return ['pos','yaw','pitch','hp','flight','slotIndex','belt','pack','broken','built','crafted','day','cycle','batch']}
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
  afford(recipe){
    return Object.entries(recipe[2]).every(([id,n])=>(this.pack[id]||0)>=n)
  }
  craft(i){
    const recipe=recipes[i]
    if(this.creative||!this.afford(recipe))return this.notify('Gather the ingredients first')
    const [id,count,needs]=recipe
    for(const [b,n] of Object.entries(needs))this.pack[b]-=n
    this.pack[id]=(this.pack[id]||0)+count
    this.crafted+=count;this.undo.length=0;this.equip(id)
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
    if(action==='pick'){this.equip(hit.id);return true}
    const mine=action==='mine',cell=mine?hit.p:hit.near
    if(!cell)return false
    const id=mine?hit.id:this.hand
    const changes=[]
    const stock=mine||this.creative?Infinity:this.pack[id]||0
    if(!mine&&!stock){this.notify('No '+names[id]+' left. Mine or craft some.');return false}
    const dx=-Math.sin(heading),dz=-Math.cos(heading)
    const alongX=Math.abs(dx)>Math.abs(dz)
    for(let step=0;step<(!mine&&this.batch?5:1)&&step<stock;step++){
      const [x,y,z]=[cell[0]+(alongX?Math.sign(dx)*step:0),cell[1],cell[2]+(alongX?0:Math.sign(dz)*step)]
      const old=this.land.at(x,y,z)
      if(y<1||y>=H-1){this.notify(y<1?'Solid bedrock':'Build limit reached');break}
      if(mine?old!==hit.id:solid(old)||this.occupied(x,y,z))break
      if(!this.land.set(x,y,z,mine?0:id))break
      changes.push([x,y,z,old])
    }
    if(!changes.length)return false
    const delta=changes.length*(mine?1:-1)
    if(!this.creative)this.pack[id]=(this.pack[id]||0)+delta
    if(mine)this.broken++
    else this.built+=changes.length
    this.undo.push({changes,id,delta})
    if(this.undo.length>40)this.undo.shift()
    this.cooldown=mine&&!this.creative?.31:.155
    this.remesh(changes);this.fx(action,cell,id)
    if(mine&&!this.creative)this.notify('+1 '+names[id]+'  ·  '+this.pack[id]+' in bag')
    this.mark()
    return true
  }
  revert(){
    const last=this.undo.at(-1)
    if(!last)return this.notify('Nothing to undo')
    const {changes,id,delta}=last
    for(const [x,y,z,old] of changes){
      if(solid(old)&&this.occupied(x,y,z))return this.notify('Step away from that block first')
      if(!this.land.chunks.has(Math.floor(x/16)+','+Math.floor(z/16)))return this.notify('Move closer to your last edit')
    }
    this.undo.pop()
    for(const c of changes)this.land.set(...c)
    if(!this.creative)this.pack[id]-=delta
    if(delta>0)this.broken--;else this.built+=delta
    this.remesh(changes.map(([x,y,z])=>[x,y,z,id]));this.fx('tick');this.mark();this.notify('Edit undone')
  }
  fly(){
    if(!this.creative)return this.notify('Flight is available in Creative')
    this.flight=!this.flight;this.vy=0
    this.notify(this.flight?'Flight on':'Flight off')
    this.mark()
  }
  respawn(){
    Object.assign(this.pos,home)
    this.land.make(0,0)
    while(this.blocked(this.pos.x,this.pos.y,this.pos.z)&&this.pos.y<H)this.pos.y++
    this.yaw=0;this.pitch=-.34;this.vy=0;this.flight=false;this.air=10
    this.mark()
  }
  hurt(n){
    if(this.creative)return
    this.hp-=n;this.fx('hurt');this.mark()
    if(this.hp<=0){
      this.respawn();this.hp=10
      this.notify('Back at camp • inventory kept')
    }else this.notify('−'+n+' health')
  }
  tick(dt,input){
    const p=this.pos,swim=this.water
    const {forward,side,jump,down,yaw,sprint}=input
    if(this.cycle)this.day=(this.day+dt)%480
    this.cooldown=Math.max(0,this.cooldown-dt)
    this.sinceSave+=dt
    const speed=(this.flight?7:swim?3.2:4.6)*(sprint?1.65:1)*dt/Math.max(1,Math.hypot(forward,side))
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
    else if(jump&&this.grounded)this.vy=8.45
    else this.vy=Math.max(-28,this.vy-dt*23)
    const target=p.y+this.vy*dt
    this.grounded=false
    if(this.blocked(p.x,target,p.z)){
      if(this.vy<=0){
        p.y=Math.floor(target+.001)+1
        this.grounded=true
        if(this.vy<-15&&this.sample(.1)!==12)this.hurt(Math.floor((-this.vy-12)/2))
      }else p.y=Math.floor(target+1.799)-1.8
      this.vy=0
    }else p.y=Math.min(target,H+4)
    if(!this.creative){
      if(this.under){
        this.air-=dt
        if(this.air<0){this.hurt(2);this.air=1.5}
      }else{
        this.air=10
        this.hp=Math.min(10,this.hp+dt*.12)
      }
    }
    if(this.sinceSave>(this.dirty?1:12))this.save()
  }
}

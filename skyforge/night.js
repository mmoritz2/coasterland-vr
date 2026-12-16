import {solid,rand} from './land.js'

// Creature simulation is independent of the renderer. Coordinates describe feet.
export const species=[
  {name:'Briarback',height:1.28,radius:.57,speed:1.55,health:3,damage:2},
  {name:'Veilwing',fly:true,height:1.05,radius:.59,speed:1.96,health:2,damage:1},
  {name:'Hollow stag',height:2.26,radius:.61,speed:1.1,health:5,damage:3},
  {name:'Rimefang',height:1.36,radius:.55,speed:1.95,health:3,damage:2},
  {name:'Dune scarab',height:1.05,radius:.75,speed:1.4,health:5,damage:2},
  {name:'Lantern wisp',fly:true,height:1.14,radius:.51,speed:1.76,health:2,damage:1},
  {name:'Cinder colossus',height:2.55,radius:.76,speed:.93,health:7,damage:4}
]
const clamp=(x,n)=>Math.min(n,Math.max(-n,x))
export function sheltered(game,p){
  return game.nearby(34,8,p)||game.nearby(35,4,p)
}

function clear(w,a,b){
  const x=b.x-a.x,y=b.y-a.y,z=b.z-a.z
  const len=Math.hypot(x,y,z)
  if(!len)return true
  return !w.trace(a,{x:x/len,y:y/len,z:z/len},len)
}
function fits(w,x,y,z,height){
  for(const a of [x-.31,x+.31])for(const b of [z-.31,z+.31]){
    for(let j=Math.floor(y+.02);j<=Math.floor(y+height-.03);j++)
      if(solid(w.at(Math.floor(a),j,Math.floor(b))))return false
  }
  return true
}
export class Night {
  constructor(){
    this.mobs=[]
    this.serial=0
    this.elapsed=0
    this.active=false
    this.shield=0
  }
  spawn(game,kind,heading){
    const w=game.land,p=game.pos,type=species[kind]
    for(let attempt=0;attempt<32;attempt++){
      const angle=heading+(attempt===0?0:(rand(attempt,this.serial)-.5)*5.9)
      const dist=attempt?6+rand(this.serial,attempt)*8:kind===0?6:8
      const x=Math.floor(p.x-Math.sin(angle)*dist)+.5,z=Math.floor(p.z-Math.cos(angle)*dist)+.5
      const h=w.height(Math.floor(x),Math.floor(z))
      const ground=w.at(Math.floor(x),h,Math.floor(z))
      const y=h+1+(type.fly?1.04:0)
      if(h<0||![1,2,3,5,6,11,14,17,21,25].includes(ground)||Math.abs(y-p.y)>5||w.at(Math.floor(x),h+1,Math.floor(z))===12)continue
      if(!fits(w,x,y,z,type.height)||sheltered(game,{x,y,z})||
        this.mobs.some(m=>Math.hypot(m.x-x,m.z-z)<2))continue
      this.mobs.push({id:++this.serial,kind,x,y,z,hp:type.health,blink:0,
        yaw:Math.atan2(p.x-x,p.z-z),stride:0,age:0,vy:0,canSee:false,warning:0,cool:1.3})
      game.fx(['briar','wing','stag','frost','scarab','wisp','cinder'][kind],this.mobs.at(-1))
      return true
    }
    return false
  }
  reset(){
    this.mobs.length=0
    this.shield=6
    this.delay=6
  }
  target(origin,d,wall){
    let hit=wall
    for(const m of this.mobs){
      const type=species[m.kind]
      let near=0,far=Math.min(hit?.d??8,8)
      for(const axis of ['x','y','z']){
        const r=axis==='y'?type.height*.53:type.radius
        const center=m[axis]+(axis==='y'?type.height*.5:0)-origin[axis]
        if(Math.abs(d[axis])<.00001){if(Math.abs(center)>r)far=-1;continue}
        const a=(center-r)/d[axis],b=(center+r)/d[axis]
        near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
      }
      if(far>near)hit={mob:m.id,name:type.name,d:near,hp:m.hp}
    }
    return hit
  }
  pulse(game,id){
    const m=this.mobs.find(a=>a.id===id)
    if(!m)return false
    const charm=game.hand===47&&game.hasGear(47)
    game.cooldown=.32
    m.hp-=charm?6:1
    m.blink=.32;m.warning=0;m.cool=.8
    if(charm)game.wear(47)
    game.fx('pulse',[m.x-.5,m.y+.2,m.z-.5],51)
    if(m.hp<=0){
      this.mobs.splice(this.mobs.indexOf(m),1)
      game.fx('banish',m)
      game.banished++
      const amount=m.kind===6?3:m.kind===2||m.kind===4?2:1
      game.pack[51]=(game.pack[51]||0)+amount
      game.notify('Banished  •  +'+amount+' night shard'+(amount===1?'':'s'))
      game.mark()
    }
    return true
  }
  step(game,dt){
    const night=game.daylight<.21
    this.shield=Math.max(0,this.shield-dt)
    if(!night){
      if(this.active){
        this.active=false
        this.mobs.length=0
        game.nights++
        game.notify('Dawn • The valley is clear')
        game.fx('craft')
      }
      return
    }
    if(!this.active){
      this.active=true;this.delay=this.shield;this.elapsed=0
      game.notify('Nightfall • Aim and tap to repel monsters')
      game.fx('dusk')
    }
    this.elapsed+=dt;this.delay-=dt
    const p=game.pos,w=game.land
    if(this.delay<=0&&this.mobs.length<5){
      const roster=[
        [0,1,2,4,5,3,6],[3,1,2,3,5],[4,0,6,4,1],
        [5,2,0,5,1],[6,4,1,6,3],[5,4,1,0,5]
      ][game.region||0]
      const kind=roster[this.serial%roster.length]
      const offset=[0,.55,-.62,.94,-.9][this.mobs.length]
      this.spawn(game,kind,(game.facing??game.yaw)+offset)
      // Leave time to learn each creature's cues in Survival.
      this.delay=game.creative?(this.elapsed<5?1.2:7):(this.elapsed<12?6:10)
    }
    this.mobs=this.mobs.filter(m=>Math.hypot(m.x-p.x,m.z-p.z)<29&&m.y>0)
    for(const m of this.mobs){
      const type=species[m.kind],fly=type.fly
      m.blink=Math.max(0,m.blink-dt)
      m.age+=dt;m.cool-=dt
      const dx=p.x-m.x,dz=p.z-m.z,dist=Math.hypot(dx,dz)
      const mid=m.y+type.height*.55
      m.yaw=Math.atan2(dx,dz)
      if((m.sense??0)<=0){
        m.protected=sheltered(game,m)
        m.canSee=clear(w,{x:m.x,y:mid,z:m.z},{x:p.x,y:p.y+1.18,z:p.z})
        m.sense=.12
      }
      m.sense-=dt
      const close=dist<1.58&&Math.abs(p.y+1-mid)<1.2
      const retreat=m.protected||this.shield>0||m.blink>0
      if(!game.creative&&close&&m.canSee&&!retreat){
        if(m.cool<=0){
          if(m.warning<=0){m.warning=m.kind===6?1.05:.68;game.fx('growl',m)}
          else if((m.warning-=dt)<=0){
            if(!sheltered(game,p)&&clear(w,{x:m.x,y:mid,z:m.z},{x:p.x,y:p.y+1.18,z:p.z})){
              game.hurt(type.damage,true)
              this.shield=Math.max(this.shield,1.45)
            }
            m.cool=2.2
          }
        }
      }else m.warning=0
      let speed=retreat?(m.blink?-4.1:-2.3):dist<(game.creative?2.85:1.19)?0:type.speed
      if(speed>0&&m.kind===3&&dist>2&&dist<5)speed*=1.82
      if(speed>0&&m.kind===4)speed*=m.age%2<.72?2.35:.34
      if(m.age<.64)speed=0
      const weave=m.kind===5&&!retreat?.84*Math.sin(m.age*2.3):0
      // Check the straight approach first, then try a short detour around walls.
      if(speed)for(const turn of [0,.84,-.84,1.46,-1.46]){
        const a=m.yaw+weave+turn*(m.id%2?1:-1)
        const x=m.x+Math.sin(a)*speed*dt,z=m.z+Math.cos(a)*speed*dt
        const next=w.at(Math.floor(x),Math.floor(m.y-.12),Math.floor(z))
        if(!fly&&next===12)continue
        if(!fits(w,x,m.y,z,type.height)){
          if(fly||m.vy!==0||!fits(w,x,m.y+1,z,type.height))continue
          m.y=Math.round(m.y)+1
        }
        m.x=x;m.z=z;m.stride+=Math.abs(speed)*dt*5
        break
      }
      if(fly){
        const y=m.y+clamp(p.y+1+.28*Math.sin(m.age*2)-m.y,dt*1.4)
        if(fits(w,m.x,y,m.z,type.height))m.y=y
      }else{
        m.vy=Math.max(-12,m.vy-19*dt)
        const y=m.y+m.vy*dt
        if(fits(w,m.x,y,m.z,type.height))m.y=y
        else {m.y=Math.round(m.y);m.vy=0}
      }
    }
  }
}

import {regions} from './regions.js'
import {rand,solid,names} from './land.js'

const traders=['Ora','Finn','Zia','Ivy','Ash','Kai']
const specialties=[[],[11,6,46,1],[6,6,49,2],[15,4,59,2],[21,6,42,1],[5,6,53,2]]
export function offers(b){
  // cost id, price, reward id, amount
  return [[1,2,58,3],[56,3,57,2],[4,3,50,1],specialties[b],[51,3,61,1],[51,6,47,1]]
}
export function trade(g,i){
  const deal=offers(g.vendor?.region)[i]
  if(!deal||!g.people.includes(g.vendor))return
  const [cost,n,id,amount]=deal
  if(!g.creative){
    if((g.pack[cost]||0)<n)return g.notify('Bring '+n+' × '+names[cost])
    g.pack[cost]-=n;g.undo.length=0
  }
  g.pack[id]=(g.pack[id]||0)+amount
  g.trades++;g.mark();g.notify('Received '+amount+' × '+names[id]);g.fx('trade');g.save()
}

const size={cow:1.49,sheep:1.1,camel:2,fox:.88,yak:1.62,goat:1.14,otter:.83,boar:1.13}
function invite(g,x,z,animal='',job=0){
  const w=g.land,a=Math.floor(x),c=Math.floor(z),h=w.height(a,c)
  if(h<0||![1,2,3,5,6,11,14,17,21,25].includes(w.at(a,h,c))||w.at(a,h+1,c)===12)return
  const region=g.region
  const name=animal?animal[0].toUpperCase()+animal.slice(1):[traders[region],'Pip','Moss'][job]
  const uid=g.people.length+1
  g.people.push({uid,region,name,animal,job,x,y:h+1,z,ox:x,oz:z,height:size[animal]||1.85,
    yaw:Math.atan2(g.pos.x-x,g.pos.z-z),stride:0,phase:uid*5.1,friend:0})
}
export function settle(g){
  const {x,z}=g.pos,t=g.village
  const camp=Math.hypot(x,z)<22
  const b=g.region,area=t?.name||(camp?'camp':'wild'+b)
  const night=g.night.active
  if(area===g.area&&night===g.sleeping&&Math.hypot(x-g.centerX,z-g.centerZ)<(t||camp?65:18))return
  g.area=area;g.sleeping=night;g.centerX=x;g.centerZ=z
  g.people=[]
  if(t&&!g.visited[b]){
    g.visited[b]=true;g.mark();g.notify('Discovered '+t.name);g.fx('arrival')
  }
  if(t&&!night){
    invite(g,t.x+.5,t.z+4.5)
    for(const s of [-1,1])invite(g,t.x+s*5+.5,t.z+4.3,'',s<0?1:2)
  }
  const animals=regions[b].animals
  if(t){
    for(const s of [-1,1]){
      invite(g,t.x+.5+s*2.8,t.z+6.4,animals[s<0?0:1])
      invite(g,t.x+.5+s*3.2,t.z+10.6,animals[s<0?1:0])
    }
  }else if(camp){
    invite(g,4.5,2.5,'cow');invite(g,3.5,4.5,'sheep')
  }else{
    for(let i=0;i<22&&g.people.length<5;i++){
      const a=rand(Math.floor(x/18),i)*6.28,d=6+rand(i,Math.floor(z/18))*9
      invite(g,Math.floor(x+Math.sin(a)*d)+.5,Math.floor(z+Math.cos(a)*d)+.5,animals[i%2])
    }
  }
}
export function locals(g,dt){
  g.localTime=(g.localTime||0)+dt
  if(g.localTime<.045)return
  dt=g.localTime;g.localTime=0
  settle(g)
  const w=g.land,p=g.pos
  for(const m of g.people){
    m.friend=Math.max(0,m.friend-dt)
    const angle=m.phase+g.age*.58
    const range=Math.hypot(m.x-p.x,m.z-p.z)
    const reach=m.animal?1.15:m.job?.68:0
    const dx=(m.friend?p.x:m.ox+Math.sin(angle)*reach)-m.x
    const dz=(m.friend?p.z:m.oz+Math.cos(angle*.67)*reach)-m.z
    const d=Math.hypot(dx,dz)
    const walking=d>(m.friend?2:.23)&&(m.friend||Math.sin(angle*.76)>.02)
    if(walking||range<8){
      const aim=walking&&range>3?Math.atan2(dx,dz):Math.atan2(p.x-m.x,p.z-m.z)
      m.yaw+=Math.atan2(Math.sin(aim-m.yaw),Math.cos(aim-m.yaw))*dt*5
    }
    const speed=walking?Math.min(d,dt*(m.friend?3.7:.58)):0
    const x=m.x+dx*speed/(d||1),z=m.z+dz*speed/(d||1),a=Math.floor(x),c=Math.floor(z)
    const h=w.height(a,c)
    if(h<0||w.at(a,h+1,c)===12||h+1>m.y+1||speed&&h+1<m.y-1)continue
    if(solid(w.at(a,h+2,c)))continue
    m.x=x;m.y=h+1;m.z=z;m.stride+=speed*6;m.walk=!!speed
  }
}
export function localTarget(g,origin,dir,hit){
  if(hit?.mob)return hit
  for(const m of g.people){
    let near=0,far=Math.min(6,hit?.d??6)
    for(const k of ['x','y','z']){
      const r=k==='y'?m.height/2:m.animal?.53:.38
      const v=m[k]+(k==='y'?r:0)-origin[k]
      if(Math.abs(dir[k])<1e-6){if(Math.abs(v)>r)far=-1;continue}
      const a=(v-r)/dir[k],b=(v+r)/dir[k]
      near=Math.max(near,Math.min(a,b));far=Math.min(far,Math.max(a,b))
    }
    if(far>near&&near>.02)hit={friend:m.uid,name:m.name,d:near,action:m.animal?m.friend?'Pet '+m.name:'Feed '+m.name:'Trade with '+m.name}
  }
  return hit
}
export function interact(g,hit){
  const m=g.people.find(m=>m.uid===hit.friend)
  if(!m)return false
  g.cooldown=.32
  if(!m.animal){g.vendor=m;g.open('trade');g.fx('merchant',m);return true}
  if(!m.friend&&!g.creative){
    const id=g.pack[56]>0?56:58
    if(!g.pack[id]){g.notify('Bring grain or an apple');return false}
    g.pack[id]--;g.undo.length=0;g.mark();g.save()
  }
  m.friend=40;g.fx(m.animal,m);g.notify(m.name+' will follow you nearby')
  return true
}

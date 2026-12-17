import * as T from '../assets/three.module.min.js'
import {modelMaterial} from './pixels.js'
import {species} from './night.js'

// One instanced batch for bodies, articulated joints and luminous markings.
export function creatures(scene){
  const geo=new T.BoxGeometry(),shade=[]
  for(const v of [.64,.85,1,.38,.96,.57])for(let n=0;n<4;n++)shade.push(v,v,v)
  geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  const bodies=new T.InstancedMesh(geo,modelMaterial(),560)
  const ring=new T.RingGeometry(.36,.4,32)
  const flashes=new T.InstancedMesh(ring,new T.MeshBasicMaterial({side:T.DoubleSide,transparent:true,
    opacity:.76,depthWrite:false,blending:T.AdditiveBlending}),6)
  const glow=document.createElement('canvas')
  glow.width=glow.height=64
  const c=glow.getContext('2d'),grad=c.createRadialGradient(32,32,0,32,32,32)
  grad.addColorStop(0,'#fff');grad.addColorStop(.22,'#ffffff77');grad.addColorStop(1,'#ffffff00')
  c.fillStyle=grad;c.fillRect(0,0,64,64)
  const haze=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(glow),side:T.DoubleSide,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),40)
  const shadows=new T.InstancedMesh(haze.geometry,new T.MeshBasicMaterial({
    map:haze.material.map,transparent:true,depthWrite:false,color:0x020714,opacity:.96}),6)
  for(const obj of [bodies,flashes,haze,shadows]){scene.add(obj);obj.frustumCulled=false;obj.count=0}
  const root=new T.Object3D(),part=new T.Object3D(),matrix=new T.Matrix4(),tint=new T.Color()
  const amber=new T.Color(1,.49,.15)
  let flash
  const white=0xffebbe,bone=0xcfb68e,bark=0x573444,fur=0x37324c,ink=0x151731
  const colors=[0xff5515,0xd654ff,0x37ffcf,0x67eaff,0xffda45,0xff70d2,0xff7012]
  function box(x,y,z,a,b,d,color,rx=0,rz=0,batch=bodies){
    part.position.set(x,y,z)
    part.rotation.set(rx,0,rz)
    part.scale.set(a,b,d)
    part.updateMatrix()
    matrix.multiplyMatrices(root.matrix,part.matrix)
    const i=batch.count++
    batch.setMatrixAt(i,matrix)
    tint.setHex(color)
    if(batch===bodies){
      if(colors.includes(color))tint.multiplyScalar(3.6)
      else if(flash)tint.lerp(amber,.65)
    }
    batch.setColorAt(i,tint)
  }
  function lit(x,y,z,w,h,col){
    box(x,y,z,w,h,.07,col)
    box(x,y,z+.06,w*4.2,w*3.8,1,col,0,0,haze)
  }
  function briar(m,t){
    const bob=Math.cos(m.stride*2)*.033,lean=m.warning?.17:0
    const y=.89+bob-lean+.027*Math.sin(t*3)
    box(0,.68+bob,-.12,.71,.54,1.23,fur)
    box(0,.74+bob,.2,.87,.72,.56,bark)
    box(0,y,.59,.8,.55,.58,fur)
    box(0,y-.12,.9,.49,.24,.33,ink)
    box(0,y-.21,.98,.5,.07,.21,colors[0])
    box(0,y-.3,.87,.5,.1,.36,fur)
    for(const s of [-1,1]){
      box(.32*s,y+.36,.48,.17,.37,.19,ink,-.28,-.28*s)
      box(.32*s,y+.36,.58,.074,.23,.045,0xd46344,-.28,-.28*s)
      box(.25*s,y+.095,.9,.31,.08,.11,bark,0,s*.28)
      lit(.23*s,y+.014,.887,.135,.075,colors[0])
      box(.19*s,y-.19,1.05,.062,.175,.07,white,0,s*.18)
      for(let j=0;j<3;j++){
        box(.39*s,y-.03,.45-j*.17,.15,.35,.19,j===1?bone:bark,-.5,.5*s)
        box(.39*s,.75+bob,-.41+j*.22,.06,.2,.07,colors[0],-.42)
      }
      for(const end of [-1,1]){
        const phase=m.stride+(s===end?0:Math.PI)
        const z=end*.43+Math.sin(phase)*.15-.09
        box(.31*s,.47+bob,z,.26,.47,.29,fur,Math.sin(phase)*.3)
        box(.31*s,.2,z,.17,.34,.18,ink)
        box(.31*s,.091,z+.065,.235,.18,.32,bark)
      }
    }
    for(let i=0;i<5;i++)box(0,1.08-i*.047+bob,-.15-i*.17,.16,.36-i*.028,.17,i===0?colors[0]:bark,-.68)
    box(.13*Math.sin(t*5),.83,-.93,.2,.23,.62,fur,.47)
  }
  function wing(m,t){
    const a=.54*Math.sin(t*6.2)
    box(0,.52,0,.38,.56,.42,0x51315f)
    box(0,.56,.22,.35,.27,.12,ink)
    lit(0,.56,.3,.16,.14,colors[1])
    for(const s of [-1,1]){
      box(.15*s,.89,0,.05,.35,.05,bone,0,-s*.52)
      for(let j=0;j<7;j++){
        const u=j/7,x=.24+u*.95
        const y=.6+x*Math.sin(a)+u*u*.32
        const px=s*x*Math.cos(a)
        box(px,y,0,.18,.09,.56-u*.24,0x9256c6,.15,a*s)
        box(px,y-.12-u*.02,-.05,.18,.23,.42,0x352c62,.2,a*s)
        box(px,y+.054,.225-u*.14,.17,.04,.07,colors[1],0,a*s)
        if(j%2===0)box(px,y-.29,-.1,.12,.26,.13,0x8945a9,.6,a*s)
      }
      for(let j=0;j<6;j++)box(.12*s+.105*Math.sin(t*3+j*.8),.25-j*.1,-.08*j,.06,.14,.06,j===5?colors[1]:0x9e76c9)
    }
  }
  function stag(m,t){
    const y=1.92+.06*Math.cos(m.stride*2)-.23*Number(m.warning>0)
    box(0,1.18,0,.57,.84,.51,0x263847)
    box(0,1.56,0,.92,.42,.58,0x405056)
    box(0,y,.23,.59,.6,.5,bone)
    box(0,y-.21,.53,.35,.39,.21,white,.18)
    lit(0,1.37,.32,.19,.19,colors[2])
    for(const s of [-1,1]){
      box(.175*s,y+.03,.467,.21,.16,.07,ink,0,s*.28)
      lit(s*.175,y+.03,.51,.109,.069,colors[2])
      box(.36*s,y+.43,.14,.12,.66,.14,bark,-.3,-s*.53)
      box(.62*s,y+.75,.07,.13,.56,.13,bone,.02,-s*.41)
      box(.85*s,y+.84,.09,.085,.47,.1,0x67dec0,.1,-s*.72)
      box(.45*s,y+.82,.15,.08,.43,.08,0x9aedce,.12,.26*s)
      box(.28*s,y-.17,.43,.056,.36,.09,bone,.1,-s*.32)
      const shift=Math.sin(m.stride*.72)*s*.28
      box(.22*s,.53,shift,.21,.99,.28,ink,-shift*.65)
      box(.22*s,.14,shift+.09,.26,.26,.44,0x425964)
      box(.56*s,1.15,-shift,.25,.93,.27,0x394252,shift*.4,s*.24)
      for(let j=0;j<4;j++)box((.46+j*.096)*s,1.57,.095-.08*j,.154,.48-j*.04,.36,j%2?0x234048:0x367169,.3,-s*.6)
      for(let j=0;j<3;j++){
        box(.62*s,.76,-shift+.1*j,.059,.33,.08,bone,.14)
        box(.286*s,1.48-j*.14,.265,.27,.055,.09,0x90b099,0,s*.32)
      }
    }
  }
  function frost(m,t){
    const whiteIce=0xc8eaff,ice=0x568bc3,navy=0x17305c
    const y=.82+Math.cos(m.stride*2)*.04,h=y+.18-(m.warning?.22:0)
    box(0,y,-.13,.74,.59,1.4,ice)
    box(0,y+.09,.37,.86,.8,.5,whiteIce)
    box(0,h,.63,.71,.56,.53,navy)
    box(0,h-.14,.94,.45,.24,.29,ice)
    box(0,h-.04,1.08,.25,.12,.105,navy)
    for(const s of [-1,1]){
      box(.25*s,h+.37,.52,.177,.37,.16,ice,-.38,-s*.2)
      lit(.19*s,h+.035,.908,.152,.065,colors[3])
      box(.19*s,h+.142,.903,.29,.066,.07,whiteIce,0,s*.25)
      box(.17*s,h-.305,1.01,.068,.26,.08,whiteIce)
      for(let i=0;i<5;i++)box(s*.33,y+.34-i*.037,.26-i*.22,.11,.68-i*.054,.13,
        i%2?whiteIce:colors[3],-.61,-s*.47)
      for(const end of [-1,1]){
        const z=end*.46-.106+s*end*Math.sin(m.stride)*.19
        box(.27*s,.42,z,.22,.64,.26,navy)
        box(.27*s,.13,z+.048,.25,.24,.33,whiteIce)
      }
    }
    for(let i=0;i<4;i++)box(Math.sin(t*4)*.045*i,.82+i*.082,-.81-i*.17,.25,.25,.26,i===3?colors[3]:ice,.42)
  }
  function scarab(m,t){
    const y=.57+.045*Math.sin(t*5)
    box(0,y,-.03,1.03,.58,1.24,ink)
    box(0,y+.28,-.04,.13,.18,1.18,colors[4])
    for(const s of [-1,1]){
      box(s*.31,y+.18,-.09,.5,.385,1.06,0x149791,0,-s*.23)
      for(let i=0;i<3;i++){
        const a=Math.sin(m.stride+i*2)*.13*s
        box(.711*s,.43,a+.4-i*.39,.56,.122,.15,0xc67a29,.11,-s*.28)
        box(.965*s,.21,a+.4-i*.39,.094,.46,.116,0x74523c,.11,s*.31)
        box(.4*s,y+.36,.25-i*.32,.35,.07,.072,0xffbb3d,0,-s*.28)
      }
      lit(.255*s,y,.62,.15,.094,colors[4])
      box(.385*s,y-.17,.74,.127,.17,.47,0xffc468,.12)
      box(.291*s,y-.083,.986,.22,.114,.129,0xffda85,.47)
    }
  }
  function wisp(m,t){
    const y=.67+.043*Math.sin(t*5)
    box(0,y,0,.59,.59,.56,0x703875)
    box(0,y+.26,0,.79,.14,.78,0xc16bcc)
    box(0,y+.405,0,.49,.165,.5,colors[5])
    box(0,y,.286,.52,.21,.055,ink)
    for(const s of [-1,1])lit(s*.127,y,.327,.074,.137,colors[5])
    for(let j=0;j<6;j++){
      const a=j*Math.PI/3+t*1.22
      for(let i=0;i<5;i++){
        const r=.28+.14*Math.sin(i*.7+t*3+j)
        box(r*Math.cos(a),y-.22-.11*i,r*Math.sin(a),.085,.144,.092,i===4?colors[5]:0xc1abef)
      }
      box(.59*Math.cos(a),y+.11*Math.sin(a*2),.59*Math.sin(a),.14,.146,.14,colors[5],t,t)
    }
  }
  function cinder(m,t){
    const y=1.49+.06*Math.cos(m.stride*2)
    box(0,y,0,1.08,1.07,.73,0x44283b)
    box(0,y+.67,.07,.74,.66,.66,ink)
    lit(0,y+.7,.411,.43,.084,colors[6])
    lit(0,y,.38,.25,.25,colors[6])
    for(const s of [-1,1]){
      const move=s*Math.sin(m.stride)*.22
      box(.74*s,y+.22,-move,.48,.63,.74,0x70493f)
      box(.78*s,y-.26,-move,.38,.46,.42,colors[6])
      box(.78*s,y-.72+(m.warning?.46:0),-move,.54,.77,.64,0x342437)
      box(.25*s,.56,move,.32,.93,.41,0x703848,-move*.6)
      box(.25*s,.22,move+.067,.45,.42,.62,ink)
      for(let j=0;j<3;j++){
        box(.34*s,y+.29-.26*j,.39,.31,.079,.074,j===1?colors[6]:0xb85a35,0,.32*s)
        box((.39+j*.216)*s,y+.49,.01,.128,.648-j*.12,.171,0x934733,-.26,-.54*s)
      }
      for(let j=0;j<5;j++)box(s*(.7+.1*Math.cos(t*3+j)),y+.61+(t+j*.2)%1,-.24,.07,.085,.06,colors[6],t,j)
    }
  }
  return (g,playing,preview)=>{
    bodies.count=haze.count=flashes.count=shadows.count=0
    const mobs=playing?g.night.mobs:preview?[{kind:2,x:-9.5,y:g.land.height(-10,-13)+1,z:-12.55,
      age:preview,stride:0,yaw:.06}]:[]
    for(const m of mobs){
      const t=m.age
      const emerge=Math.min(1,.12+t*1.5)
      const size=playing?1:1.12
      root.position.set(m.x,m.y,m.z);root.rotation.y=m.yaw
      root.scale.set(size,emerge*size,size);root.updateMatrix()
      flash=m.blink>.19
      ;[briar,wing,stag,frost,scarab,wisp,cinder][m.kind](m,t)
      if(m.warning)box(0,.06,0,3.2-m.warning,3.2-m.warning,1,0xff5023,-Math.PI/2,0,flashes)
      const floor=g.land.height(Math.floor(m.x),Math.floor(m.z))+1
      if(floor<=m.y+.25)box(0,floor-m.y+.02,0,2,2,1,0xffffff,-Math.PI/2,0,shadows)
      if(m.hp<species[m.kind].health){
        const y=species[m.kind].height+.3
        box(0,y,0,1,.075,.044,ink)
        const hp=m.hp/species[m.kind].health
        box((hp-1)*.48,y,.032,hp*.96,.048,.035,colors[m.kind])
      }
    }
    for(const obj of [bodies,haze,flashes,shadows])if(obj.count){
      obj.instanceMatrix.needsUpdate=true
      obj.instanceColor.needsUpdate=true
    }
  }
}

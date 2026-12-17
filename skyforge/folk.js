import * as T from '../assets/three.module.min.js'
import {modelMaterial} from './pixels.js'
import {regions,regionAt} from './regions.js'

// Body width, length, leg height, coat, face and trim.
const coats={
  cow:[.81,1.38,.52,0xfff1cf,0x66392b,0x44252a],
  sheep:[.78,1,.32,0xfff8df,0x60413c,0xd9cdb2],
  fox:[.43,.87,.27,0xe56118,0xed7927,0x452835],
  yak:[1.04,1.44,.4,0x6a4031,0x382637,0xb17548],
  goat:[.58,.97,.41,0xb9a392,0xe5d7bc,0x684639],
  camel:[.79,1.52,.78,0xd48b42,0xeaa958,0x824827],
  otter:[.46,.9,.17,0x784327,0x915537,0xffe5b8],
  boar:[.76,1.13,.32,0x82493f,0x5a3033,0x402633]
}
const dark=0x211a27,ivory=0xffedc3
export function villagers(scene){
  const geo=new T.BoxGeometry(),shades=[]
  for(const v of [.73,.86,1,.4,.97,.64])for(let i=0;i<4;i++)shades.push(v,v,v)
  geo.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  const batch=new T.InstancedMesh(geo,modelMaterial(),740)
  scene.add(batch);batch.frustumCulled=false
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=32
  const c=canvas.getContext('2d'),fade=c.createRadialGradient(16,16,0,16,16,16)
  fade.addColorStop(0,'#fff');fade.addColorStop(.51,'#ffffff9c');fade.addColorStop(1,'#ffffff00')
  c.fillStyle=fade;c.fillRect(0,0,32,32)
  const shadows=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({
    map:new T.CanvasTexture(canvas),color:0x1b1522,transparent:true,opacity:.65,depthWrite:false}),8)
  scene.add(shadows);shadows.frustumCulled=false
  const body=new T.Object3D(),part=new T.Object3D(),mat=new T.Matrix4(),tint=new T.Color()
  function box(x,y,z,w,h,d,color,tilt=0,lean=0){
    part.position.set(x,y,z);part.scale.set(w,h,d);part.rotation.set(tilt,0,lean)
    part.updateMatrix()
    mat.multiplyMatrices(body.matrix,part.matrix)
    batch.setMatrixAt(batch.count,mat);batch.setColorAt(batch.count++,tint.setHex(color))
  }
  function artisan(m,t,swing){
    const skin=[0xd88354,0x9d5838,0xffbf87][(m.region+m.job)%3]
    const fabric=m.job?[0,0x428c7e,0xb64444][m.job]:regions[m.region].color
    const hair=[0x542b22,0x371f26,0x814339][m.job],gold=0xffc645
    const y=.93+.028*Math.sin(t*3)
    box(0,y,0,.57,.68,.385,fabric)
    box(0,y-.18,0,.6,.11,.406,hair)
    box(0,y-.18,.215,.14,.104,.035,gold)
    box(0,y+.5,0,.57,.52,.5,skin)
    box(0,y+.69,0,.64,.23,.55,hair)
    box(0,y+.56,-.18,.63,.4,.25,hair)
    box(-.18,y+.55,.23,.24,.13,.09,hair)
    box(.01,y+.305,.26,.117,.026,.025,0x8a392f)
    box(0,y+.24,0,.61,.12,.49,ivory)
    box(-.11,y+.08,.219,.136,.26,.052,ivory)
    if(!m.job){
      box(0,y+.8,0,.96,.084,.84,0xf9b841)
      box(0,y+.9,0,.65,.18,.55,0xffd662)
      box(0,y+.86,0,.67,.07,.57,fabric)
      box(.22,y+.89,.291,.114,.115,.05,0x3fffdc,0,.75)
    }else if(m.job===1)box(0,y+.8,-.23,.35,.3,.3,hair)
    else box(0,y+.79,0,.66,.18,.57,fabric)
    for(const s of [-1,1]){
      box(s*.136,y+.427,.258,.085,.106,.036,dark)
      box(s*.136-.018,y+.452,.28,.033,.036,.012,0xffffff)
      box(s*.214,y+.351,.253,.1,.047,.025,0xd36e52)
      box(s*.145,.36,s*swing*.1,.239,.53,.291,0x31334d,-s*swing*.33)
      box(s*.145,.114,.057+s*swing*.18,.25,.215,.35,hair)
      const wave=!m.job&&s===1&&t%6<2
      const lift=wave?1:.05
      box(s*(.37+.129*lift),y+.02+.21*lift,-s*swing*.1,.177,.45,.269,fabric,s*swing*.4,-s*lift)
      box(s*(.37+.32*lift),y-.19+.57*lift,-s*swing*.16,.172,.19,.2,skin,0,wave?Math.sin(t*10)*.5:0)
    }
  }
  function grazer(m,t,swing){
    const kind=m.animal,[w,l,leg,coat,face,trim]=coats[kind]
    const fox=kind==='fox',yak=kind==='yak',camel=kind==='camel',cow=kind==='cow'
    const otter=kind==='otter',sheep=kind==='sheep',boar=kind==='boar',goat=kind==='goat'
    const h=w*.88,y=leg+h*.5+.016*Math.sin(t*4)
    box(0,y,0,w,h,l,coat)
    const head=w*(fox||otter?1.14:.81),z=l*.52+(camel?.25:.06)
    const graze=m.walk||m.friend?0:Math.max(0,Math.sin(t*1.42)-.49)*.49
    const top=y+(camel?.55:boar?.05:otter?.17:.21)-graze
    if(camel){
      box(0,top-.18,z-.19,.36,.78,.4,coat,.4)
      for(const end of [-1,1])box(0,y+.38,end*.34,.57,.37,.44,face)
    }
    if(sheep||yak)box(0,y+.205,0,w+.08,h*.6,l+.07,yak?trim:coat)
    if(boar)for(let i=0;i<5;i++)box(0,y+h*.55,.29-i*.17,.2,.17,.18,trim,-.42)
    box(0,top,z,head,head*.86,head*.81,face)
    const muzzle=cow||boar?0xf0a391:fox||otter||goat?ivory:camel?0xf5c888:trim
    box(0,top-head*.185,z+head*.48,head*.67,head*.353,head*.36,muzzle)
    if(fox||otter||goat)box(0,top-head*.097,z+head*.69,.129,.071,.073,dark)
    if(goat)box(0,top-.29,z+.22,.15,.26,.13,ivory,-.2)
    for(const s of [-1,1]){
      const ex=head*.262*s
      box(ex,top+.04,z+head*.41,.083,.096,.037,dark)
      box(ex-.015,top+.06,z+head*.439,.03,.033,.017,0xffffff)
      if(!fox&&!otter&&!goat)box(ex*.57,top-head*.15,z+head*.667,.052,.05,.04,dark)
      const earH=fox?.24:otter?.09:.14
      box(s*head*.462,top+head*.369,z,.153,earH,.145,fox||boar?dark:face,0,-.43*s)
      if(cow)for(let j=0;j<3;j++)box(s*(w/2-.016),y+.1*(j%2?1:-1),-.41+.4*j,.06,j===1?.24:.47,.3,face)
      if(cow||yak||goat){
        box(s*head*.41,top+head*.57,z-.065,.12,goat?.4:.23,.123,ivory,-.4,-s*(yak?1:.36))
        if(yak)box(s*head*.57,top+head*.685,z-.095,.092,.26,.102,ivory,-.2,-.18*s)
      }
      if(boar)box(s*.22,top-.105,z+.39,.081,.23,.085,ivory,.3,-s*.27)
      for(const end of [-1,1]){
        const a=s*end*swing
        const x=s*w*.327,b=end*l*.312+a*.088
        box(x,leg*.57,b,w*.231,leg*1.12,w*.24,fox?trim:face,-.3*a)
        box(x,.079+Math.max(0,a)*.09,b+a*.056,w*.258,.15,w*.284,dark)
      }
    }
    const tail=fox||otter?.63:.28
    box(.108*Math.sin(t*4),y,-l*.5-tail*.36,tail*.41,tail*.42,tail,coat,fox?.51:-.45)
    if(fox)box(.108*Math.sin(t*4),y+.18,-l*.5-tail*.77,.26,.24,.19,ivory,.51)
    if(m.friend){
      const up=m.height+.24+.06*Math.sin(t*3)
      box(0,up,0,.17,.17,.05,0xff3153,0,Math.PI/4)
      for(const s of [-1,1])box(s*.063,up+.064,0,.124,.102,.05,0xff3153)
    }
  }
  return (g,p,t,light,playing)=>{
    shadows.count=batch.count=0
    if(playing)for(const m of g.people){
      const swing=m.walk?Math.sin(m.stride):0
      body.position.set(m.x,m.y,m.z);body.rotation.y=m.yaw;body.updateMatrix()
      part.position.set(0,.018,0);part.rotation.set(-Math.PI/2,0,0)
      part.scale.set(1.36,m.animal?coats[m.animal][1]+.91:1,1);part.updateMatrix()
      shadows.setMatrixAt(shadows.count++,mat.multiplyMatrices(body.matrix,part.matrix))
      if(m.animal)grazer(m,t+m.phase,swing)
      else artisan(m,t+m.phase,swing)
    }
    const b=regionAt(p.x,p.z)
    if(b){
      body.position.set(0,0,0);body.rotation.y=0;body.updateMatrix()
      const shade=[0,0xffffff,0xffe9af,0xff91ad,0xff7631,0xffef75][b]
      const fall=b===4||b===5?1:-1,size=b===3?.077:b===2?.025:.044
      const wrap=n=>n-20*Math.floor(n/20)
      for(let i=0;i<(b===1?135:66);i++){
        const x=wrap(i*7.67+t*(b===2?3:.43)-p.x)-10+p.x
        const y=wrap(i*11.4+t*fall-p.y)-7+p.y
        const z=wrap(i*9.343+Math.cos(t+i)-p.z)-10+p.z
        box(x,y,z,size,.022,size,shade,t+i,i+t*.37)
      }
    }
    if(shadows.count)shadows.instanceMatrix.needsUpdate=true
    batch.material.color.setScalar(.36+.64*light)
    if(batch.count){batch.instanceMatrix.needsUpdate=true;batch.instanceColor.needsUpdate=true}
  }
}

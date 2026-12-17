import * as T from '../assets/three.module.min.js'
import {modelMaterial} from './pixels.js'
import {gearHub} from './mill.js'
import {rand,river,SEA} from './land.js'

// All animals share one draw call. Feet, ears and heads have separate pivots.
export function wildlife(scene){
  const geo=new T.BoxGeometry()
  const shade=[]
  for(const v of [.83,.68,1,.5,.94,.7])for(let n=0;n<4;n++)shade.push(v,v,v)
  geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  const flock=new T.InstancedMesh(geo,modelMaterial(),880)
  flock.frustumCulled=false;scene.add(flock)
  const root=new T.Object3D(),piece=new T.Object3D(),m=new T.Matrix4(),col=new T.Color()
  let n=0
  function body(x,y,z,angle,size){
    root.position.set(x,y,z);root.rotation.y=angle;root.scale.setScalar(size)
    root.updateMatrix()
  }
  function part(x,y,z,w,h,l,color,tilt=0,bank=0){
    piece.position.set(x,y,z);piece.rotation.set(tilt,0,bank);piece.scale.set(w,h,l)
    piece.updateMatrix();m.multiplyMatrices(root.matrix,piece.matrix)
    flock.setMatrixAt(n,m);flock.setColorAt(n,col.set(color));n++
  }
  const cream=0xfff2d6,orange=0xe98a44,dark=0x28223b
  function bunny(x,y,z,yaw,phase,hop,size,fur){
    body(x,y+hop,z,yaw,size)
    const nod=.03*Math.sin(phase*3)
    part(0,.39,-.09,.58,.57,.74,fur)
    part(0,.39,-.52,.25,.26,.23,cream)
    part(0,.69+nod,.24,.66,.52,.51,fur)
    part(0,.57+nod,.5,.43,.21,.1,cream)
    part(0,.65+nod,.57,.115,.08,.06,0xe87575)
    for(const s of [-1,1]){
      part(s*.18,.135,.22,.18,.26,.29,cream,hop*.7)
      part(s*.26,.155,-.22,.22,.31,.42,fur,-hop)
      const bank=s*(-.15-.14*Math.sin(phase*2+s))
      part(s*.18,1.16+nod,.22,.18,.56,.18,fur,0,bank)
      part(s*.18,1.16+nod,.32,.096,.38,.03,0xff9d9b,0,bank)
      const blink=phase%4<.12
      part(s*.218,.76+nod,.505,.088,blink?.02:.12,.05,dark)
      if(!blink)part(s*.213,.795+nod,.536,.039,.041,.011,0xffffff)
    }
  }
  function duck(x,y,z,yaw,phase,baby){
    body(x,y+.042*Math.sin(phase*3),z,yaw,baby?.58:1)
    const wing=baby?0xffd057:0x996a48,head=baby?0xffe77d:0x116259
    part(0,.115,0,.49,.37,.82,baby?head:cream)
    part(0,.24,-.46,.31,.12,.27,wing,-.22)
    part(0,.42,.31,.4,.4,.38,head)
    part(0,.37,.58,.33,.096,.23,0xff981c)
    for(const s of [-1,1]){
      part(s*.243,.15,-.06,.12,.27,.54,wing)
      part(s*.155,.47,.502,.06,.071,.025,dark)
    }
  }
  return (w,p,t,light,preview)=>{
    n=0
    if(w.at(...gearHub)===22&&Math.hypot(p.x+7.5,p.z+17.5)<64){
      const wood=0x623a27
      body(-7.5,35.5,-17.65,0,1)
      part(0,0,-.35,.87,.87,1.25,wood)
      for(let i=0;i<4;i++){
        root.rotation.z=t*.28+.38+i*Math.PI/2
        root.updateMatrix()
        part(0,2.86,0,.24,5.73,.25,wood)
        part(.65,3.52,0,1.12,3.64,.12,0xffe4ae)
        part(.65,4.96,.06,1.13,.49,.13,0xd64928)
        part(.65,2.06,.06,1.13,.28,.13,0xee8740)
        for(let j=0;j<5;j++)part(.66,1.78+j*.89,.18,1.42,.1,.1,wood)
        part(1.23,3.57,.16,.09,3.76,.1,wood)
      }
      part(0,0,.24,1,1,.43,0xb57434)
      part(0,0,.5,.61,.61,.23,0xffc851)
      root.rotation.z=0
    }
    const rx=Math.floor(p.x/16),rz=Math.floor(p.z/16)
    if(light>.23)for(let i=rx-2;i<=rx+2;i++)for(let j=rz-2;j<=rz+2;j++){
      const f=rand(i,j,w.seed)
      const a=i*16+Math.floor(3+f*10),b=j*16+Math.floor(3+rand(j,i,44)*10)
      const special=i===0&&j===-1
      const x=special?(preview?-10:2):a,z=special?(preview?-13:-2):b
      if(Math.hypot(x-p.x,z-p.z)>34)continue
      const phase=t+f*12
      const y=w.height(x,z)
      if(w.at(x,y,z)!==1)continue
      const left=w.height(x-1,z)===y&&w.at(x-1,y,z)===1
      const hop=left&&!(special&&p.y>32)?Math.min(1,(phase%8)%4*1.65):0
      const offset=left?(phase%8<4?hop:1-hop):0
      const yaw=hop>0&&hop<1?(phase%8<4?-1.57:1.57):Math.atan2(p.x-x,p.z-z)+Math.sin(phase)*.28
      bunny(x+.5-offset,y+1,z+.5,yaw,phase,Math.sin(hop*Math.PI)*.42,special?1.07:.75+f*.2,special||f>.5?cream:orange)
    }
    for(let i=-1;i<=1;i++){
      const mid=rz*16+i*16-4+Math.sin(t*.17)*3
      for(let j=0;j<3;j++){
        const z=mid-j*.93,x=river(z)+Math.sin(z*.51+t*.24)
        if(w.at(Math.floor(x),SEA,Math.floor(z))===12&&w.at(Math.floor(x),SEA+1,Math.floor(z))===0)
          duck(x,SEA+.86,z,Math.atan2(river(z+.5)-river(z-.5),1),t+j,j>0)
      }
    }
    // A wisp above the cabin disappears if its chimney has been mined.
    if(w.at(16,37,-16)===17){
      for(let i=0;i<6;i++){
        const s=(t*.24+i/6)%1,size=(.3+s*1.1)*Math.min(1,4-4*s)
        body(16.5+s*s*3,38+s*6,-15.5+s,0,size)
        part(0,0,0,1,.72,1,0xd0e2e7)
      }
    }
    if(light>.21)for(let i=0;i<24;i++){
      const x=rx*16+Math.floor(30*rand(i,83)-7),z=rz*16+Math.floor(30*rand(i,61)-7)
      const y=w.height(x,z)
      if(w.at(x,y,z)!==1)continue
      const phase=t+i
      body(x+.5+Math.sin(phase)*.54,y+2.03+Math.sin(phase*2)*.45,z+.5+Math.cos(phase)*.48,phase,1)
      for(const s of [-1,1])part(s*.063,.03,0,.13,.024,.145,[0x60ddff,0xff9921,0xfffb83][i%3],0,s*Math.sin(phase*15))
    }
    flock.material.color.setRGB(.55+.45*light,.62+.38*light,.8+.2*light)
    flock.count=n;flock.instanceMatrix.needsUpdate=true
    if(flock.instanceColor)flock.instanceColor.needsUpdate=true
  }
}

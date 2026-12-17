import * as T from '../assets/three.module.min.js'
import {map,tile} from './tiles.js'

// Both hands share the terrain atlas. Each articulated glove is one draw call.
export function glove(parent){
  const base=new T.BoxGeometry(),shade=[]
  for(const l of [.65,.81,1,.45,.91,.69])for(let i=0;i<4;i++)shade.push(l,l,l)
  base.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  const hand=new T.InstancedMesh(base,new T.MeshBasicMaterial({vertexColors:true}),36)
  hand.frustumCulled=false
  hand.position.set(0,-.041,.012)
  hand.rotation.x=.23
  parent.add(hand)
  const cube=new T.Mesh(base.clone(),new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.4}))
  parent.add(cube)
  cube.visible=false
  const part=new T.Object3D(),tint=new T.Color()
  let last=0,pose=''
  function box(x,y,z,w,h,d,col,rx=0,ry=0,rz=0){
    part.position.set(x,y,z);part.scale.set(w,h,d)
    part.rotation.set(rx,ry,rz);part.updateMatrix()
    hand.setMatrixAt(hand.count,part.matrix)
    hand.setColorAt(hand.count++,tint.setHex(col))
  }
  return (left,mine,id,trigger,grip)=>{
    const side=left?-1:1
    const curl=Math.round(trigger*12)/12,hold=Math.round(grip*10)/10
    const key=[left,mine,curl,hold].join('/')
    if(key!==pose){
      pose=key
      const deep=0x132431,leather=0x934735,edge=0xc77544,trim=0xedb450
      const panel=mine?0xc8642e:0x147681,glow=mine?0xffbb57:0x6ffff3
      hand.count=0
      box(0,0,0,.09,.061,.103,leather)
      box(0,0,.068,.093,.076,.069,deep)
      box(0,0,.053,.102,.083,.037,panel)
      for(const z of [.034,.072])box(0,0,z,.103,.084,.005,trim)
      box(0,.031,-.005,.08,.015,.06,deep)
      box(0,.039,-.005,.07,.007,.05,panel)
      box(0,.044,-.005,.029,.005,.029,trim,0,.785)
      box(0,.048,-.005,.019,.005,.019,glow,0,.785)
      // The index finger responds to the trigger, the remaining fingers to grip.
      for(let j=0;j<4;j++){
        const x=side*(j-1.5)*.022,k=j===0?curl:hold
        const a=-.22-.95*k-(j===0?0:.39)
        const z=-.043+.002*j
        box(x,.02,z,.02,.026,.031,edge)
        box(x,.034,z,.017,.006,.019,j===0?glow:trim)
        box(x,.016+Math.sin(a)*.018,z-Math.cos(a)*.018,.02,.023,.039,leather,a)
        box(x,.016+Math.sin(a)*.033-.009,z-Math.cos(a)*.034-.003,.019,.025,.022,deep,a-.58)
      }
      box(-side*.05,-.005,.001,.03,.034,.052,edge,0,-side*.34)
      box(-side*(.058-.011*hold),.005,-.032,.029,.03,.04,leather,.12,side*(.38+.7*hold))
      box(-side*(.052-.012*hold),.007,-.05,.028,.029,.016,deep,.12,side*.38)
      hand.instanceColor.needsUpdate=hand.instanceMatrix.needsUpdate=true
    }
    cube.visible=!!id
    if(!id)return
    if(last!==id){
      const uv=cube.geometry.attributes.uv
      for(let i=0;i<6;i++)for(let j=0;j<4;j++){
        const k=tile(id,i)
        uv.setXY(i*4+j,(k%8+(j%2?.985:.015))/8,1-((k>>3)+(j>=2?.985:.015))/16)
      }
      uv.needsUpdate=true;last=id
    }
    cube.position.set(side*.045,.018+curl*.018,-.107)
    cube.rotation.set(.12,side*.51,0);cube.scale.setScalar(.081)
  }
}

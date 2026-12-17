import * as T from '../assets/three.module.min.js'
import {soundscape} from './sound.js'
import {heldGear} from './gear.js'
import {blocks,rand,isTool} from './land.js'
import {map,tile} from './tiles.js'

export function effects(scene,camera){
  const cube=new T.BoxGeometry()
  // A single cutout shell progressively fractures the block under the pick.
  const cracks=[]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=16
  const ink=canvas.getContext('2d')
  for(let stage=1;stage<=3;stage++){
    for(let branch=0;branch<6;branch++){
      const a=branch*Math.PI/3+.38
      for(let j=0;j<=stage*3;j++){
        const d=a+(rand(branch,j)-.5)*.21
        const x=Math.round(7+j*Math.cos(d)),y=Math.round(8+j*Math.sin(d))
        ink.fillStyle='#201a25';ink.fillRect(x,y,1,1)
        if(stage>=2&&j===4)ink.fillRect(x-1,y+1,2,1)
        if(stage===3&&j===5)ink.fillRect(x-2,y+2,1,2)
      }
    }
    const copy=document.createElement('canvas')
    copy.width=copy.height=16
    copy.getContext('2d').drawImage(canvas,0,0)
    const tex=new T.CanvasTexture(copy)
    tex.magFilter=T.NearestFilter
    tex.colorSpace=T.SRGBColorSpace
    cracks.push(tex)
  }
  const fracture=new T.Mesh(cube,new T.MeshBasicMaterial({map:cracks[0],alphaTest:.27}))
  fracture.scale.setScalar(1.004);fracture.visible=false;scene.add(fracture)
  const pieces=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),80)
  pieces.frustumCulled=false;pieces.count=0;scene.add(pieces)
  const particles=[],pose=new T.Object3D()
  const held=new T.Group(),heldMat=new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.4})
  const geo=cube.clone(),heldCube=new T.Mesh(geo,heldMat)
  const shades=[]
  for(const l of [.62,.74,1,.48,.9,.72])for(let i=0;i<4;i++)shades.push(l,l,l)
  geo.setAttribute('color',new T.Float32BufferAttribute(shades,3))
  heldCube.scale.setScalar(.139);heldCube.rotation.set(.24,-.6,.08)
  held.add(heldCube);camera.add(held)
  const gear=heldGear(held)
  let block=0,swing=0
  const audio=soundscape()
  function play(name,cell,id){
    audio.play(name,cell,id)
    if(!cell||!Array.isArray(cell)||!['mine','place','pulse','chip'].includes(name))return
    const mine=name==='mine'||name==='chip'
    swing=.25
    for(let i=0;i<(mine?13:7)&&particles.length<80;i++){
      const a=Math.random()*6.28,s=mine?2.8:1.4
      particles.push({p:new T.Vector3(...cell).addScalar(.5),
        v:new T.Vector3(Math.sin(a)*s,Math.random()*4+1,Math.cos(a)*s),life:.4+Math.random()*.15,
        color:new T.Color(blocks[id][1]).multiplyScalar(.65+Math.random()*.6)})
    }
  }
  return {
    ...audio,play,
    mining(strike,strength){
      fracture.visible=!!strike
      if(!strike)return
      fracture.position.set(...strike.cell).addScalar(.5)
      fracture.material.map=cracks[Math.ceil(3*strength/strike.needed)-1]
    },
    frame(dt,hand,walking,t){
      held.visible=!!hand
      heldCube.visible=!isTool(hand)
      gear(hand,false,Math.sin(swing*Math.PI*4))
      if(hand&&heldCube.visible&&block!==hand){
        block=hand
        for(let f=0;f<6;f++){
          const i=tile(hand,f)
          for(let j=0;j<4;j++){
            const x=(i%8*16+((j%2)?15.8:.2))/128
            const y=1-((i>>3)*16+(j>=2?15.8:.2))/256
            geo.attributes.uv.setXY(4*f+j,x,y)
          }
        }
        geo.attributes.uv.needsUpdate=true
      }
      swing=Math.max(0,swing-dt)
      const arc=Math.sin(swing*Math.PI*4)
      held.position.set(Math.min(.339,camera.aspect*.186)-arc*.072,-.198+(walking?.008*Math.sin(t*12):0)+arc*.03,-.437-arc*.078)
      held.rotation.x=arc*.5
      for(let i=particles.length-1;i>=0;i--){
        const p=particles[i]
        p.life-=dt
        if(p.life<=0){particles.splice(i,1);continue}
        p.p.addScaledVector(p.v,dt);p.v.y-=12*dt
        pose.position.copy(p.p);pose.scale.setScalar(p.life*.22)
        pose.rotation.set(t*6,p.life*8,i);pose.updateMatrix()
        pieces.setMatrixAt(i,pose.matrix);pieces.setColorAt(i,p.color)
      }
      pieces.count=particles.length
      if(pieces.count){
        pieces.instanceMatrix.needsUpdate=true;pieces.instanceColor.needsUpdate=true
      }
    }
  }
}

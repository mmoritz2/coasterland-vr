import * as T from '../assets/three.module.min.js'
import {soundscape} from './sound.js'
import {heldGear} from './gear.js'
import {blocks,rand} from './land.js'
import {map,tile} from './tiles.js'

export function effects(scene,camera){
  const cube=new T.BoxGeometry()
  // A single cutout shell progressively fractures the block under the pick.
  const cracks=[]
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=128
  const ink=canvas.getContext('2d')
  ink.lineJoin='bevel'
  for(let stage=1;stage<=3;stage++){
    for(let branch=0;branch<7;branch++){
      const a=branch*.898+rand(stage,branch)*.29
      let x=64,y=64
      ink.beginPath();ink.moveTo(x,y)
      for(let j=1;j<=stage*3;j++){
        const d=rand(branch,j)*1.48-.74
        x+=9*Math.cos(a+d);y+=9*Math.sin(a+d)
        ink.lineTo(x,y)
        if(j===4||j===7){
          ink.lineTo(x+12*Math.cos(a+1),y+12*Math.sin(a+1))
          ink.moveTo(x,y)
        }
      }
      ink.lineWidth=stage+1
      ink.strokeStyle='#161323';ink.stroke()
    }
    const copy=document.createElement('canvas')
    copy.width=copy.height=128
    copy.getContext('2d').drawImage(canvas,0,0)
    const tex=new T.CanvasTexture(copy)
    tex.colorSpace=T.SRGBColorSpace
    cracks.push(tex)
  }
  const fracture=new T.Mesh(cube,new T.MeshBasicMaterial({map:cracks[0],alphaTest:.27}))
  fracture.scale.setScalar(1.004);fracture.visible=false;scene.add(fracture)
  const pieces=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),80)
  pieces.frustumCulled=false;pieces.count=0;scene.add(pieces)
  const particles=[],pose=new T.Object3D()
  const held=new T.Group(),heldMat=new T.MeshBasicMaterial({map,alphaTest:.4})
  const geo=cube.clone(),heldCube=new T.Mesh(geo,heldMat)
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
      heldCube.visible=hand<40||hand>=52
      gear(hand,false,Math.sin(swing*Math.PI*4))
      if(hand&&heldCube.visible&&block!==hand){
        block=hand
        for(let f=0;f<6;f++){
          const i=tile(hand,f)
          for(let j=0;j<4;j++){
            const x=(i%8*16+((j%2)?15.8:.2))/128
            const y=1-((i>>3)*16+(j>=2?15.8:.2))/128
            geo.attributes.uv.setXY(4*f+j,x,y)
          }
        }
        geo.attributes.uv.needsUpdate=true
      }
      swing=Math.max(0,swing-dt)
      const arc=Math.sin(swing*Math.PI*4)
      held.position.set(Math.min(.345,camera.aspect*.203)-arc*.072,-.191+(walking?.008*Math.sin(t*12):0)+arc*.03,-.408-arc*.078)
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

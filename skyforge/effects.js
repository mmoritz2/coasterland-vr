import * as T from '../assets/three.module.min.js'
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
  let block=0,swing=0,audio=null,enabled=true
  function tone(hz,length,type='sine',gain=.05,delay=0,end=hz){
    if(!audio||!enabled)return
    const source=audio.createOscillator(),amp=audio.createGain(),start=audio.currentTime+delay
    source.type=type;source.frequency.setValueAtTime(hz,start);source.frequency.exponentialRampToValueAtTime(end,start+length)
    amp.gain.setValueAtTime(.001,start);amp.gain.exponentialRampToValueAtTime(gain,start+.009)
    amp.gain.exponentialRampToValueAtTime(.0001,start+length)
    source.connect(amp).connect(audio.destination);source.start(start);source.stop(start+length+.01)
  }
  function play(name,cell,id){
    if(name==='tick')tone(580,.075,'sine',.045,0,400)
    if(name==='eat')for(let i=0;i<4;i++)tone(280-i*26,.09,'triangle',.068,i*.061,62)
    if(name==='chest'){tone(100,.26,'triangle',.072,0,305);tone(415,.18,'sine',.04,.15,180)}
    if(name==='hurt')tone(160,.33,'triangle',.14,0,48)
    if(name==='craft'||name==='start')for(const [i,f] of [392,587,784,988].entries())tone(f,.42,'sine',.046,i*.055)
    if(name==='dusk'||name==='growl'){
      tone(96,1.1,'sawtooth',.024,0,42)
      tone(66,1.4,'triangle',.075,.12,36)
      if(name==='dusk')tone(390,2,'sine',.039,0,162)
    }
    if(name==='briar')for(const delay of [0,.29]){
      tone(142,.31,'triangle',.095,delay,55)
      tone(108,.24,'sawtooth',.014,delay+.02,45)
    }
    if(name==='wing')for(let i=0;i<5;i++){
      tone(700+i*95,.18,'sine',.024,i*.095,1520-i*107)
      tone(192,.16,'triangle',.028,i*.095,132)
    }
    if(name==='stag')for(const base of [124,187,248]){
      tone(base*.72,.43,'sine',.056,0,base)
      tone(base,1.65,'triangle',.048,.31,base*.48)
    }
    if(name==='pulse'){tone(930,.28,'sine',.09,0,270);tone(1220,.35,'sine',.06,.06,650)}
    if(!cell)return
    const mine=name==='mine'||name==='chip'
    swing=.25
    tone(mine?130:235,.15,'triangle',.15,0,61)
    if(mine)for(let i=0;i<7;i++)tone(250+Math.random()*175,.05,'sawtooth',.016,i*.011,85)
    for(let i=0;i<(mine?13:7)&&particles.length<80;i++){
      const a=Math.random()*6.28,s=mine?2.8:1.4
      particles.push({p:new T.Vector3(...cell).addScalar(.5),
        v:new T.Vector3(Math.sin(a)*s,Math.random()*4+1,Math.cos(a)*s),life:.4+Math.random()*.15,
        color:new T.Color(blocks[id][1]).multiplyScalar(.65+Math.random()*.6)})
    }
  }
  let lastStep=0,nextBird=4,nextChirp=2
  return {
    play,
    mining(strike,strength){
      fracture.visible=!!strike
      if(!strike)return
      fracture.position.set(...strike.cell).addScalar(.5)
      fracture.material.map=cracks[Math.ceil(3*strength/strike.needed)-1]
    },
    ambience(t,walking,g){
      if(!enabled||!audio)return
      if(walking&&t-lastStep>(g.water?.74:.41)&&(g.grounded||g.water)&&!g.flight){
        lastStep=t
        if(g.water)tone(260,.19,'sine',.041,0,590)
        else{
          tone(103+Math.random()*25,.115,'triangle',.054,0,44)
          tone(250,.058,'triangle',.016,.035,116)
        }
      }
      if(t>nextChirp&&g.pos.y>22&&!g.under&&g.night.active){
        nextChirp=t+2.8+Math.random()*4
        const f=2600+Math.random()*310
        for(let i=0;i<4;i++)tone(f,.087,'sine',.005,i*.116,f*1.07)
      }
      if(t>nextBird&&g.pos.y>22&&!g.under&&g.daylight>.55){
        nextBird=t+5+Math.random()*9
        const f=1160+Math.random()*550
        tone(f,.19,'sine',.012,0,f*1.48)
        tone(f*1.42,.15,'sine',.012,.195,f*1.07)
        tone(f*1.12,.22,'sine',.008,.44,f*1.28)
      }
    },
    sound(on){enabled=on;if(on&&window.AudioContext){audio??=new AudioContext();audio.resume().catch(()=>{})}},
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

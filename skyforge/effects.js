import * as T from '../assets/three.module.min.js'
import {blocks} from './land.js'
import {map,tile} from './tiles.js'

export function effects(scene,camera){
  const cube=new T.BoxGeometry()
  const pieces=new T.InstancedMesh(cube,new T.MeshBasicMaterial(),80)
  pieces.frustumCulled=false;pieces.count=0;scene.add(pieces)
  const particles=[],pose=new T.Object3D()
  const held=new T.Group(),heldMat=new T.MeshBasicMaterial({map,alphaTest:.4})
  const geo=cube.clone(),heldCube=new T.Mesh(geo,heldMat)
  heldCube.scale.setScalar(.139);heldCube.rotation.set(.24,-.6,.08)
  held.add(heldCube);camera.add(held)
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
    if(name==='hurt')tone(160,.33,'triangle',.14,0,48)
    if(name==='craft'||name==='start')for(const [i,f] of [392,587,784,988].entries())tone(f,.42,'sine',.046,i*.055)
    if(!cell)return
    const mine=name==='mine'
    swing=.25
    tone(mine?130:235,.15,'triangle',.15,0,61)
    if(mine)for(let i=0;i<7;i++)tone(250+Math.random()*175,.05,'sawtooth',.016,i*.011,85)
    for(let i=0;i<(mine?16:7);i++){
      const a=Math.random()*6.28,s=mine?2.8:1.4
      particles.push({p:new T.Vector3(...cell).addScalar(.5),
        v:new T.Vector3(Math.sin(a)*s,Math.random()*4+1,Math.cos(a)*s),life:.4+Math.random()*.15,
        color:new T.Color(blocks[id][1]).multiplyScalar(.65+Math.random()*.6)})
    }
  }
  let lastStep=0,nextBird=4
  return {
    play,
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
      if(hand&&block!==hand){
        block=hand
        for(let f=0;f<6;f++){
          const i=tile(hand,f)
          for(let j=0;j<4;j++){
            const x=(i%8*16+((j%2)?15.8:.2))/128
            const y=1-((i>>3)*16+(j>=2?15.8:.2))/96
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

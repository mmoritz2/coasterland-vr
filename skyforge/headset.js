import * as T from '../assets/three.module.min.js'
import {eye} from './play.js'
import {panel,hitControl} from './menu.js'
import {heldGear} from './gear.js'
import {glove} from './gloves.js'
import {names,isTool,useLabel} from './land.js'
import {icon} from './tiles.js'

function face(canvas,width,order){
  const map=new T.CanvasTexture(canvas)
  map.colorSpace=T.SRGBColorSpace;map.minFilter=T.LinearFilter;map.generateMipmaps=false
  const m=new T.Mesh(new T.PlaneGeometry(width,width*canvas.height/canvas.width),
    new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,depthTest:false}))
  m.renderOrder=order
  return m
}
export function outline(color){
  const e=new T.EdgesGeometry(new T.BoxGeometry(1.009,1.009,1.009))
  const m=new T.LineSegments(e,new T.LineBasicMaterial({color}))
  m.visible=false;return m
}
export function point(box,p) {
  box.visible=!!p
  if(p)box.position.set(...p).addScalar(.5)
}
export function headset(renderer,rig,scene,app){
  const xr=renderer.xr,board=face(panel,1.62,20)
  const mini=document.createElement('canvas')
  mini.width=640;mini.height=210
  const wrist=face(mini,.301,18)
  wrist.position.set(-.185,.125,-.12)
  wrist.rotation.set(-.18,.26,0)
  board.visible=false;scene.add(board)
  const ray=new T.Raycaster(),origin=new T.Vector3(),dir=new T.Vector3()
  const right=new T.Vector3(),prev=new T.Vector3(),head=new T.Vector3()
  const hands=[0,1].map(i=>{
    const c=xr.getController(i)
    rig.add(c)
    const laser=new T.Mesh(new T.CylinderGeometry(.003,.003,1,5),new T.MeshBasicMaterial({transparent:true,opacity:.68,color:0xffffff,depthWrite:false}))
    laser.rotation.x=Math.PI/2
    const dot=new T.Mesh(new T.SphereGeometry(.011,8,6),new T.MeshBasicMaterial({color:0xffe483,depthTest:false,transparent:true}))
    dot.renderOrder=24
    c.add(laser,dot)
    const box=outline(0xffffff)
    scene.add(box)
    const hand={gear:heldGear(c),c,laser,dot,box,glove:glove(c),pressed:[],held:false,source:null,hit:null}
    c.addEventListener('connected',e=>{
      hand.source=e.data
      hand.left=e.data.handedness==='left'
      if(hand.left){c.add(wrist);lastText=''}
      else if(wrist.parent===c)c.remove(wrist)
    })
    c.addEventListener('disconnected',()=>{hand.source=null;hand.held=false;hand.box.visible=false})
    c.addEventListener('selectstart',()=>{hand.held=true;hand.tap=true})
    c.addEventListener('selectend',()=>{hand.held=false;hand.block=false})
    return hand
  })
  let lastFloor=0,lift=0
  let first=true,turnHeld=false,anchorY=0,lastText='',until=0,msg='',yaw=0
  function readWrist(g){
    const use=hands.find(h=>h.source&&h.left!==g.mineLeft)
    const action=use?.hit?.action||useLabel(use?.hit?.id)
    const note=performance.now()<until?msg:action?(g.mineLeft?'RT  ':'LT  ')+action:
      g.night.active?'Tap a creature to repel it':g.mineLeft?'LT Mine   RT Place   X Bag':'RT Mine   LT Place   X Bag'
    const stock=g.creative?'':isTool(g.hand)&&g.hasGear(g.hand)&&isFinite(g.remaining())?' · '+g.remaining()+' uses':(' × '+(g.pack[g.hand]||0))
    const label=names[g.hand]+stock+(g.batch?'   Line':'')
    const status=g.creative?(g.flight?'Flying • A up / Y down':'A Jump   B Fly   Grips cycle'):
      'HP '+Math.ceil(g.hp)+'   Food '+Math.ceil(g.hunger)+(g.under?'   Air '+Math.ceil(g.air):g.armor?'   Armor '+g.armor:'   Y '+Math.floor(g.pos.y))
    if(lastText===label+note+status)return
    lastText=label+note+status
    const c=mini.getContext('2d')
    c.clearRect(0,0,640,210);c.fillStyle='#122740ef'
    c.beginPath();c.roundRect(0,0,640,210,28);c.fill()
    icon(c,g.hand,82,100,125)
    c.fillStyle='#ffda62';c.font='900 48px Inter, sans-serif';c.fillText(label,166,63,456)
    c.fillStyle='white';c.font='700 35px Inter, sans-serif'
    c.fillText(note,166,122,451);c.fillText(status,166,174,451)
    wrist.material.map.needsUpdate=true
  }
  function recenter(){
    first=true;turnHeld=false;lift=0;lastFloor=0;lastText=''
    for(const h of hands){h.pressed=[];h.held=h.block=h.tap=h.repeating=false;h.holdTime=0;h.hit=null;h.box.visible=false}
    board.visible=false
  }
  function locate(g,dt=0) {
    const p=g.pos
    // Ease auto-steps without scaling or delaying the tracked head pose.
    const step=p.y-lastFloor
    if(step>.85&&step<1.1)lift=Math.min(1,lift+step)
    if(Math.abs(step)>1.1)lift=0
    lastFloor=p.y
    lift=Math.max(0,lift-dt*4.5)
    rig.rotation.y=g.yaw
    right.set(head.x,0,head.z).applyAxisAngle(T.Object3D.DEFAULT_UP,g.yaw)
    rig.position.set(p.x-right.x,p.y+eye-anchorY-lift,p.z-right.z)
    rig.updateMatrixWorld(true)
  }
  function redraw(open){
    if(open&&!board.visible){
      board.rotation.set(0,yaw,0)
      board.position.set(0,-.12,-1.5).applyQuaternion(board.quaternion)
      board.position.add(origin.set(head.x,head.y,head.z).applyMatrix4(rig.matrixWorld))
      board.updateMatrixWorld(true)
    }
    board.visible=open;board.material.map.needsUpdate=true
    for(const h of hands){
      h.block=h.held||!!h.pressed[0];h.holdTime=0;h.repeating=false
    }
  }
  function input(g,dt){
    wrist.visible=!board.visible
    const view=xr.getCamera()
    head.copy(view.position)
    if(first){prev.copy(head);anchorY=head.y;first=false}
    const localYaw=new T.Euler().setFromQuaternion(view.quaternion,'YXZ').y
    yaw=g.yaw+localYaw
    if(!board.visible){
      const shift=right.subVectors(head,prev).applyAxisAngle(T.Object3D.DEFAULT_UP,g.yaw)
      const p=g.pos
      if(shift.length()<.4&&!g.blocked(p.x+shift.x,p.y,p.z+shift.z)){
        p.x+=shift.x;p.z+=shift.z
      }
    }
    prev.copy(head)
    locate(g)
    readWrist(g)
    const cmd={jump:false,down:false,forward:0,side:0,yaw,sprint:false}
    let hovered='',active=false
    const browsing=board.visible
    for(const h of hands){
      const {source,c,laser,dot,left}=h
      h.box.visible=false
      if(!source||!c.visible)continue
      const mine=left===g.mineLeft
      if(h.mine!==mine){
        h.mine=mine;h.color=mine?0xffaa54:0x5dffff
        for(const m of [laser,dot,h.box])m.material.color.setHex(h.color)
      }
      const id=!browsing&&g.hasGear(g.hand)?g.hand:0
      h.gear(mine?id:0,true,g.cooldown>0?Math.sin(g.cooldown*9)*.55:0,left)
      const pad=source.gamepad,axes=pad?.axes||[],buttons=pad?.buttons||[]
      h.glove(left,mine,!mine&&!isTool(id)?id:0,buttons[0]?.value||0,buttons[1]?.value||0)
      const pressed=Array.from(buttons,b=>b.pressed)
      const edge=i=>pressed[i]&&!h.pressed[i]
      const x=axes[2]||axes[0]||0,y=axes[3]||axes[1]||0
      const trigger=pressed[0]||h.held||h.tap
      const click=edge(0)||h.tap
      if(!trigger)h.block=false
      h.tap=false
      c.getWorldPosition(origin);c.getWorldDirection(dir).negate()
      let len
      if(browsing){
        dot.material.color.setHex(h.color)
        ray.set(origin,dir)
        const cross=ray.intersectObject(board,false)[0]
        h.hover=cross?hitControl(cross.uv.x*980,(1-cross.uv.y)*700):''
        if(h.hover)hovered=h.hover
        if(!active&&click&&!h.block&&h.hover){active=true;app.choose(h.hover)}
        len=cross?.distance||1.7
      }else{
        h.hit=g.trace(origin,dir)
        const use=h.hit?.action||!mine&&useLabel(h.hit?.id)
        dot.material.color.setHex(h.hit?.mob?0xff4433:use?0xffec62:h.color)
        point(h.box,mine||isTool(g.hand)||use?h.hit?.p:h.hit?.near)
        len=h.hit?.d||2.8
        if(!trigger)h.holdTime=0
        if(trigger&&!h.block){
          if(!h.holdTime&&(!use||click)&&g.act(mine?'mine':isTool(g.hand)?'use':'place',h.hit,yaw)){
            if(board.visible){active=true;h.block=true}
            h.holdTime=h.repeating?.16:.4
            h.repeating=true
            pad?.hapticActuators?.[0]?.pulse?.(.32,42)?.catch?.(()=>{})
          }
          h.holdTime=Math.max(0,(h.holdTime??0)-dt)
        }else h.repeating=false
        if(edge(1))g.select(g.slotIndex+(left?-1:1))
        if(left){
          cmd.down=!!pressed[5]
          cmd.forward=Math.abs(y)>.16?-y:0
          cmd.side=Math.abs(x)>.16?x:0
          cmd.sprint=!!pressed[3]
        }else{
          cmd.jump=!!pressed[4]
          if(edge(5))g.fly()
          if(!turnHeld&&Math.abs(x)>.65){g.yaw-=Math.sign(x)*Math.PI/6;turnHeld=true}
          if(Math.abs(x)<.28)turnHeld=false
        }
      }
      if(left&&edge(4)&&!active){active=true;app.page(browsing?'':'bag')}
      h.pressed=pressed
      dot.position.z=-len+.012;laser.position.z=-len/2;laser.scale.y=len
      laser.material.depthTest=!browsing;laser.renderOrder=browsing?22:1
      dot.scale.setScalar(Math.max(1,len*.55))
      if(active)break
    }
    if(!active&&browsing)app.hover(hovered)
    return cmd
  }
  return {input,locate,redraw,recenter,
    note(text){msg=text;until=performance.now()+2000},
    state(){return hands.map(h=>({side:h.source?.handedness,action:h.mine?'mine':'place',visible:h.c.visible,target:h.hit,hover:h.hover}))}}
}

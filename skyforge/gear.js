import * as T from '../assets/three.module.min.js'

// Shape coordinates are in a 24 x 24 frame. Inventory icons and held models
// share the silhouette, so they stay legible on the small wrist display.
const wood=0xaf6937,wrap=0x5b3940,rim=0xfce3a6,iron=0x91adbe,light=0xe4f1ec
function model(id){
  const out=[]
  const part=(x,y,w,h,c,z=3,r=0)=>out.push({x,y,w,h,c,z,r})
  if(id<45||id===48||id>=129){
    part(0,-1,2.3,20,wood,2.5)
    part(0,-6,2.65,7,wrap)
    for(let i=-9;i<=-3;i+=3)part(0,i,2.8,.65,rim,3.2)
    part(0,4,3,2,wrap,3.2)
  }
  if(id<=42||id>=129){
    const metal=id===129?0xd5e8f4:id===130?0x4afcf1:[0xbc8244,iron,0xf17f45][id-40]
    part(0,8,10,3.4,metal,4)
    part(0,9.6,9,.6,rim,4.2)
    for(const s of [-1,1]){
      part(s*6,7,3.7,3,metal,3.4,-s*.3)
      part(s*8.3,5.1,2.3,3.5,metal,2.5,s*.62)
      part(s*9.5,3,1.4,2.8,id===40?wood:light,1.6,s*.45)
    }
    part(0,8,3.3,4.8,wrap,4.3)
    part(0,8,1.5,1.5,rim,4.9)
    if(id>=129)for(const s of [-1,1]){
      part(s*4,8.1,1.4,3.9,id===129?0x56647d:0xb057ef,4.5)
      part(s*7,9.2,1.62,2.7,metal,3.8,-.5*s)
    }
  }
  if(id===43){
    part(-1,7,7,4,iron,4);part(4,7,5,7,iron)
    part(7,7,2,9,light,2);part(0,7,2.8,5,wrap,4.6)
    part(0,7,1.1,1.1,rim,5)
  }
  if(id===44){
    part(0,7,8,6,iron);part(0,10,6,2,light)
    part(0,7,1,7,light,3.2)
  }
  if(id===45){
    for(const s of [-1,1]){
      part(3.6*s,-5,5,7,0xd05d32,3,s*.33)
      part(s*3.6,-5,2,4,wrap,3.3)
      part(1.6*s,4,1.7,14,light,1,s*-.36)
    }
    part(0,0,3,3,iron,3.5)
  }
  if(id===46){
    part(0,0,10,12,0xffbb39,9);part(0,0,7,10,0xfff5ab,9.5)
    for(const s of [-1,1]){
      part(0,s*6,13,2,wrap,12)
      part(s*5,0,1.2,12,wood,10)
      part(s*3,9,1,5,rim,1)
    }
    part(0,11,7,1,rim,1)
  }
  if(id===47||id===51){
    const gem=id===47?0x50fff1:0xc590ff
    part(0,0,10,10,0x48276f,4,.785)
    part(0,0,7.5,7.5,gem,5,.785)
    part(-1,2,2,4,light,5.5,.785)
    if(id===47)for(let i=0;i<8;i++)part(Math.cos(i*.785)*9,Math.sin(i*.785)*9,2.2,3.6,rim,2,i*.785)
  }
  if(id===49){part(0,0,18,7,0xc25935,6);part(0,3,15,3,0xffae71,6)}
  if(id===50){part(0,-1,11,13,0x71bb70,8);part(0,7,6,3,wrap);part(0,-1,7,2,light,9);part(0,-1,2,7,light,9)}
  return out
}
const shapes=Object.fromEntries([...Array.from({length:12},(_,i)=>40+i),129,130].map(i=>[i,model(i)]))
export function gearIcon(c,id,size){
  c.scale(size/26,-size/26)
  if(id<=45||id===48||id>=129)c.rotate(-.56)
  for(const {x,y,w,h,c:col,r} of shapes[id]){
    c.save();c.translate(x,y);c.rotate(r)
    c.fillStyle='#12233b';c.fillRect(-w/2-.34,-h/2-.34,w+.68,h+.68)
    c.fillStyle='#'+col.toString(16).padStart(6,'0');c.fillRect(-w/2,-h/2,w,h)
    c.restore()
  }
}
export function heldGear(parent){
  const geo=new T.BoxGeometry(),shade=[]
  for(const s of [.8,.57,1.05,.35,.94,.65])for(let n=0;n<4;n++)shade.push(s,s,s)
  geo.setAttribute('color',new T.Float32BufferAttribute(shade,3))
  const mesh=new T.InstancedMesh(geo,new T.MeshBasicMaterial({vertexColors:true}),32)
  mesh.visible=false;mesh.frustumCulled=false;parent.add(mesh)
  let last=0
  return (id,vr=false,arc=0,left=false)=>{
    mesh.visible=id>=40&&id<48||id>=129
    if(!mesh.visible)return
    if(last!==id){
      const temp=new T.Object3D()
      mesh.count=0
      for(const {x,y,w,h,c,z,r} of shapes[id]){
        temp.position.set(x,y,z*.018);temp.scale.set(w,h,z);temp.rotation.z=r;temp.updateMatrix()
        mesh.setMatrixAt(mesh.count,temp.matrix)
        mesh.setColorAt(mesh.count++,new T.Color(c))
      }
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true
      last=id
    }
    mesh.position.set(vr?(left?-.07:.07):-.035,vr?.074:.025,vr?-.062:0)
    mesh.rotation.set(-.32-arc*.85,vr?(left?-.75:.75):.51,vr?-.08:.36+arc*.32)
    mesh.scale.setScalar(vr?.015:.0108)
  }
}

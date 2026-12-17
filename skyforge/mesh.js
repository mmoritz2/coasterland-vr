import * as T from '../assets/three.module.min.js'
import {recordSurface,shadeLand,shadeWater,updateLight} from './light.js'
import {C,H,rand,key,covers,index,emits,plot,blocks} from './land.js'
import {tile,map} from './tiles.js'

const axes=[
  [[1,0,0],[0,0,-1],[0,1,0],.67],
  [[-1,0,0],[0,0,1],[0,1,0],.55],
  [[0,1,0],[1,0,0],[0,0,-1],1.0],
  [[0,-1,0],[1,0,0],[0,0,1],.38],
  [[0,0,1],[1,0,0],[0,1,0],.85],
  [[0,0,-1],[-1,0,0],[0,1,0],.74]
]
const verts=[[-1,-1],[1,-1],[1,1],[-1,1]]
const L=C+2
const stride=([x,y,z])=>x*H+y+z*L*H
const offsets=axes.map(([n,u,v])=>[stride(n),stride(u),stride(v)])
const halo=new Uint8Array(L*L*H),sky=new Uint8Array(L*L)
const mat=new T.MeshBasicMaterial({map,vertexColors:true,alphaTest:.48})
const waves=mat.clone()
waves.side=T.DoubleSide;waves.transparent=true;waves.opacity=.76;waves.depthWrite=false;waves.alphaTest=0
mat.onBeforeCompile=shadeLand
waves.onBeforeCompile=shadeWater
function batch(){
  return {xyz:[],rgb:[],uv:[],ix:[]}
}
function quad(b,t,flip=false,reverse=false){
  const i=b.xyz.length/3-4
  const x=t%8*16,y=256-(t>>3)*16-16
  for(const [a,h] of verts)b.uv.push((x+8+a*7.83)/128,(y+8+h*7.83)/256)
  if(flip)b.ix.push(i,i+1,i+3,i+1,i+2,i+3)
  else b.ix.push(i,i+1,i+2,i,i+2,i+3)
  if(reverse)b.ix.push(i+2,i+1,i,i+3,i+2,i)
}
function geometry(batch,material) {
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(batch.xyz,3))
  g.setAttribute('color',new T.Float32BufferAttribute(batch.rgb,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(batch.uv,2))
  if(batch.glow)g.setAttribute('glow',new T.BufferAttribute(batch.glow,3,true))
  g.setIndex(batch.ix)
  g.computeBoundingSphere()
  const m=new T.Mesh(g,material)
  m.matrixAutoUpdate=false
  return m
}

function meshChunk(w,chunk){
  const ox=chunk.cx*C,oz=chunk.cz*C
  const terrain=batch(),water=batch(),deep=[]
  // Copy a one-block halo so per-vertex occlusion doesn't need map lookups.
  for(let x=-1;x<=C;x++)for(let z=-1;z<=C;z++){
    const c=w.chunks.get(key(x+ox,z+oz))
    const i=index(x+ox,0,z+oz),j=(x+1)+(z+1)*L
    halo.set(c.data.subarray(i,i+H),j*H)
    sky[j]=c.top[i/H]
  }
  const ao=[0,0,0,0]
  for(let a=0;a<C;a++)for(let b=0;b<C;b++){
    const x=a+ox,z=b+oz,base=a+1+(b+1)*L
    const h=sky[base]
    for(let y=1;y<H-1;y++){
      const j=base*H+y,id=halo[j]
      if(!id)continue
      const random=.956+rand(x,z,y)*.088
      const liquid=id===12,buffer=liquid?water:terrain
      for(let f=0;f<6;f++){
        const [dn,du,dv]=offsets[f],adj=j+dn
        const next=halo[adj]
        if(covers(next)||next===id||liquid&&next!==0)continue
        const [n,u,v,shade]=axes[f]
        const bright=emits(id)||id===16&&y<20
        let sunlight=liquid?1:shade*random
        if(!liquid&&!bright){
          const ceiling=sky[base+n[0]+n[2]*L]
          if(ceiling>y+n[1])sunlight*=ceiling-y>7?.49:.65
          else if(sky[base+1+L]>y+1)sunlight*=.82
        }
        for(let vi=0;vi<4;vi++){
          const [p,q]=verts[vi],k1=du*p,k2=dv*q
          const a1=+covers(halo[adj+k1]),a2=+covers(halo[adj+k2])
          let occlusion=a1&&a2?3:a1+a2+Number(covers(halo[adj+k1+k2]))
          ao[vi]=occlusion
          const light=bright?1:liquid?1:sunlight*(1-occlusion*.18)
          const mx=(n[0]+p*u[0]+q*v[0]+1)*.5,my=(n[1]+p*u[1]+q*v[1]+1)*.5,mz=(n[2]+p*u[2]+q*v[2]+1)*.5
          buffer.xyz.push(x+mx,y+my-(liquid&&my&&halo[j+1]!==12?.14:0),z+mz)
          buffer.rgb.push(light,light,light*.98+.018)
        }
        quad(buffer,tile(id,f),ao[0]+ao[2]>ao[1]+ao[3])
        if(y<17&&!liquid)deep.push(...buffer.ix.splice(-6))
      }
      if((plot(id)||id===1&&y===h&&rand(x,z,5)<.39)&&!halo[j+1]){
        const flower=rand(x,z,6)<.23
        const t=plot(id)?51+id-53:flower?35+Math.floor(rand(x,z,7)*5):34
        const height=plot(id)?[.26,.63,1.06][id-53]:(flower?.77:.45)+rand(x,z,8)*.22
        for(const d of [-1,1]){
          for(const [p,q] of verts){
            terrain.xyz.push(x+.5+p*.43,y+1+(q+1)*.5*height,z+.5+d*p*.43)
            const l=q<0?.54:1.19
            terrain.rgb.push(l,l,l)
          }
          quad(terrain,t,false,true)
        }
      }
    }
  }
  // Bake lamp falloff into nearby vertices. Moving the camera costs no light passes.
  let warmth
  for(let i=-1;i<=1;i++)for(let k=-1;k<=1;k++){
    const other=w.chunks.get(key(ox+i*C,oz+k*C))
    for(const lamp of other.lamps){
      const x=ox+C*i+Math.floor(lamp/H)%C+.5
      const y=lamp%H+.5,z=oz+C*k+Math.floor(lamp/(C*H))+.5
      if(x<ox-5||z<oz-5||x>ox+C+5||z>oz+C+5)continue
      warmth??=new Uint8Array(3*(C+1)*(C+1)*H)
      const id=other.data[lamp]
      const tint=id>=97&&id!==121?new T.Color(blocks[id][1]):new T.Color(1,.58,.26)
      const color=[tint.r,tint.g,tint.b].map(n=>255*(.09+.91*n))
      for(let a=Math.max(ox,x-4.5);a<=Math.min(ox+C,x+4.5);a++)
        for(let b=Math.max(oz,z-4.5);b<=Math.min(oz+C,z+4.5);b++)
          for(let j=Math.max(0,y-4.5);j<=Math.min(H-1,y+4.5);j++){
            const d=(a-x)**2+(b-z)**2+(j-y)**2
            const idx=(a-ox+(C+1)*(b-oz))*H+j
            if(d<25){
              const power=(1-d/25)**2
              for(let k=0;k<3;k++)warmth[idx*3+k]=Math.max(warmth[idx*3+k],power*color[k])
            }
          }
    }
  }
  terrain.glow=new Uint8Array(terrain.xyz.length)
  if(warmth){
    const {xyz,rgb}=terrain
    for(let a=0;a<xyz.length;a+=3){
      const idx=(Math.round(xyz[a])-ox+(C+1)*(Math.round(xyz[a+2])-oz))*H+Math.round(xyz[a+1])
      for(let k=0;k<3;k++)terrain.glow[a+k]=warmth[idx*3+k]
    }
  }
  const visible=terrain.ix.length
  terrain.ix=terrain.ix.concat(deep)
  const meshes=[geometry(terrain,mat)]
  meshes[0].userData.surface=visible
  if(water.xyz.length)meshes.push(geometry(water,waves))
  return meshes
}

export class Landscape {
  constructor(w,scene) {
    this.w=w;this.scene=scene
    this.meshes=new Map()
  }
  drop(k) {
    for(const m of this.meshes.get(k)||[]){
      this.scene.remove(m);m.geometry.dispose()
    }
    this.meshes.delete(k)
  }
  dispose(){
    for(const k of this.meshes.keys())this.drop(k)
  }
  build(x,z){
    for(let i=x-1;i<=x+1;i++)for(let j=z-1;j<=z+1;j++)this.w.make(i,j)
    const k=x+','+z
    recordSurface(this.w.chunks.get(k))
    const meshes=meshChunk(this.w,this.w.chunks.get(k))
    this.drop(k)
    this.meshes.set(k,meshes)
    this.scene.add(...meshes)
  }
  rebuild(cells){
    const dirty=new Set()
    for(const [x,y,z,old] of cells){
      const extent=emits(old)||emits(this.w.at(x,y,z))?5:1
      for(const dx of [-extent,extent])for(const dz of [-extent,extent])dirty.add(key(x+dx,z+dz))
    }
    for(const k of dirty)if(this.meshes.has(k))this.build(...k.split(',').map(Number))
  }
  stream(pos,r,now=false){
    const x=Math.floor(pos.x/C),z=Math.floor(pos.z/C)
    if(x!==this.x||z!==this.z||r!==this.radius){
      this.x=x;this.z=z;this.radius=r
      this.queue=[]
      for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
        const d=Math.hypot(i,j)
        if(d<r+.65&&!this.meshes.has((x+i)+','+(z+j)))this.queue.push([x+i,z+j,d])
      }
      this.queue.sort((a,b)=>b[2]-a[2])
      for(const [k,c] of this.w.chunks) {
        const dist=Math.hypot(c.cx-x,c.cz-z)
        if(dist>r+1)this.drop(k)
        if(dist>r+2.5)this.w.chunks.delete(k)
      }
    }
    while(this.queue.length){
      const [a,b]=this.queue.pop()
      this.build(a,b)
      if(!now)break
    }
    for(const [m] of this.meshes.values()){
      const center=m.geometry.boundingSphere.center
      const near=Math.abs(center.x-pos.x)<25&&Math.abs(center.z-pos.z)<25
      m.geometry.setDrawRange(0,near||pos.y<22?Infinity:m.userData.surface)
    }
  }
  light(t,day,p,lit,phase) {
    updateLight(t,p,lit,phase)
  }
}

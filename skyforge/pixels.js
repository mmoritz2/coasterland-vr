import {rand,blocks} from './land.js'
import * as T from '../assets/three.module.min.js'

// A subtle two-tone weave for fur, clothing and painted wood. Map it by
// each part's own dimensions so a long limb keeps square pixels when moving.
const weave=new Uint8Array(16*16*4)
for(let y=0;y<16;y++)for(let x=0;x<16;x++){
  const n=rand(x>>1,y,603)+rand(x,y>>1,305)
  const value=n<.28?169:n<.79?201:n<1.35?226:255
  weave.set([value,value,value,255],4*(y*16+x))
}
const texture=new T.DataTexture(weave,16,16)
texture.wrapS=texture.wrapT=T.RepeatWrapping
texture.generateMipmaps=true
texture.minFilter=T.NearestMipmapLinearFilter
texture.needsUpdate=true
export function modelMaterial(){
  const mat=new T.MeshBasicMaterial({map:texture,vertexColors:true})
  mat.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
      #include <uv_vertex>
      vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),
                     length(instanceMatrix[2].xyz));
      vec2 face=abs(normal.x)>.5?size.zy:abs(normal.y)>.5?size.xz:size.xy;
      vMapUv=uv*max(vec2(1.),floor(face*16.+.5))/16.;
    `).replace('#include <color_vertex>',`
      #include <color_vertex>
      vColor.rgb*=1.14;
    `)
  }
  return mat
}

// Each swatch runs from its deepest recess to the sunlit edge.
const swatches={
  1:['#56943a','#68a83d','#78b947','#8ac850','#a0d961'],
  2:['#6a402d','#845035','#9c623e','#af7249','#c18b5d'],
  3:['#686875','#797a84','#878993','#94979e','#a3a6ab'],
  4:['#442922','#5b3526','#74472e','#8f5b35','#a97141'],
  5:['#70402b','#9e6239','#be8347','#d19954','#e9b86e'],
  6:['#d4ac6a','#e2bf7c','#eed18e','#f6df9f','#fff0bb'],
  7:['#235b32','#307435','#448e37','#5aa33e','#7abe4a'],
  8:['#743836','#984637','#b65740','#cc7051','#df8b65'],
  11:['#bfd5ed','#d0e3fb','#e6f4ff','#f1fbff','#ffffff'],
  13:['#c7a77a','#d8ba92','#e8cea8','#f2dcb6','#ffedcb'],
  14:['#343649','#43465c','#50546c','#5f647f','#747b94'],
  15:['#a33f65','#c85277','#ec7292','#ff98ac','#ffcbce'],
  17:['#4b4c5c','#646674','#858894','#959ba3','#acb0b6'],
  19:['#113e34','#175239','#226a46','#31824d','#4f995b'],
  21:['#262538','#302e43','#3d3b50','#4b475a','#5b566b'],
  22:['#68452c','#83562f','#a26c3d','#b8834d','#c69259'],
  23:['#976126','#b87725','#d69030','#efb741','#ffd667'],
  24:['#456039','#597741','#6b924c','#80aa57','#9cc460'],
  25:['#beb5b5','#d6cecb','#e9e2de','#f7f1e7','#fffcf2'],
  26:['#19365a','#215078','#2b6896','#4286b2','#64aacb']
}
function scatter(p,r,colors,count,w,h){
  for(let j=0;j<count;j++){
    const x=r(j,1)*16|0,y=r(j,2)*16|0
    const c=colors[r(j,3)*colors.length|0]
    const a=1+(r(j,4)*w|0),b=1+(r(j,5)*h|0)
    // Wrap the marks over the join between two blocks.
    for(let i=0;i<a;i++)for(let k=0;k<b;k++)p(c,(x+i)&15,(y+k)&15)
  }
}
export function material(id,p,ctx){
  const ore=[16,18,20].includes(id)
  const base=ore?3:id===32?2:id===33?4:id
  const r=(x,y)=>rand(x,y,base+379)
  const c=swatches[base]
  if(!c){
    p(blocks[id][1],0,0,16,16)
    scatter(p,r,['#18133418','#ffedb01c','#140b2911','#fffcee13'],80,2,2)
  }else{
    p(c[2],0,0,16,16)
    scatter(p,r,[c[1],c[2],c[3]],54,3,2)
    scatter(p,(a,b)=>r(a+81,b),[c[0],c[1],c[2],c[3],c[4]],51,2,1)
  }
  if(base===1||base===24){
    for(let j=0;j<13;j++){
      const x=r(j,8)*15|0,y=r(j,9)*14|0
      p(c[1],x,y+1,2);p(c[3],x,y);p(c[4],x+1,y+1)
    }
  }
  if(base===2){
    for(const [x,y] of [[10,3],[3,11],[13,14]]){
      p(c[0],x,y+1,2);p('#9f8875',x,y,2);p('#cab198',x,y)
    }
    if(id===32){
      const lawn=swatches[1]
      for(let x=0;x<16;x++){
        const h=[4,4,3,3,4,6,5,4,4,3,4,5,4,4,3,4][x]
        p(c[0],x,h,1,1+(x%3===2))
        for(let y=0;y<h;y++){
          const n=Math.floor(r(x,y+20)*3)
          p(lawn[n+(y===h-1?0:y===0?2:1)],x,y)
        }
      }
    }
  }
  if(id===4||id===22){
    for(let x=0;x<16;x++){
      const shade=[1,3,2,1,2,3,3,1,2,1,3,2,1,3,2,1][x]
      p(c[shade],x,0,1,16)
      for(let j=0;j<3;j++){
        const y=r(x,j)*16|0
        p(c[shade+(r(x,j+4)>.44?1:-1)],x,y,1,2+(r(x,j+8)*6|0))
      }
    }
    p(c[1],4,5,3,5);p(c[3],4,6,2,3);p(c[0],5,7,1,2);p(c[4],7,6,1,4)
  }
  if(id===33){
    const ring=['#79432a','#c89052','#edba72','#d7a15e','#b4763a','#e0ac64','#efbe73','#b77940']
    for(let k=1;k<=7;k++)p(ring[k],k,k,16-k*2,16-k*2)
    for(const [x,y] of [[1,1],[14,1],[1,14],[14,14]])p(c[2],x,y)
    p(ring[3],4,4,2);p(ring[3],11,10,1,2);p(c[2],8,1,1,3)
  }
  if(id===5||id===8||id===17||id===26){
    const span=id===5?16:8
    for(let y=0;y<16;y+=4){
      p(c[0],0,y+3,16);p(c[3],0,y,16)
      for(let x=(y%8?5:1);x<16;x+=span){
        p(c[0],x,y,1,3);p(c[4],x+1,y,2)
        p(c[1],x+2,y+2,4);p(c[1],(x+span-1)%16,y+1)
        if(id===5){p(c[0],x+1,y+1);p(c[4],x+6,y+1,4)}
      }
    }
  }
  if(id===23)for(let x=0;x<16;x++){
    for(let k=0;k<4;k++)p(c[r(x,10+k)*5|0],x,r(x,17+k)*16|0,1,5)
  }
  if([7,15,19].includes(id)){
    // Interlocking angular leaf clusters, with deeper gaps at their roots.
    p(c[0],0,0,16,16)
    for(let j=0;j<47;j++){
      const x=r(j,1)*16|0,y=r(j,2)*16|0,m=r(j,3)>.5?2:1
      for(const [u,v,q] of [[0,1,m],[1,1,m],[2,1,m+1],[1,0,m+1],[2,0,m+2],[3,0,m]]){
        p(c[q],(x+u)&15,(y+v)&15)
      }
    }
  }
  if(ore)for(const [x,y] of [[2,5],[10,2],[8,10],[13,8],[2,13]]){
    p('#474858',x-1,y,4,3);p(blocks[id][1],x,y-1,3,3)
    p('#fff9cd94',x,y-1,2);p('#fffde9',x,y-1)
  }
  if(id===10){
    p('#854828',0,0,16,16);p('#d88531',1,1,14,14)
    p('#ffcd52',2,2,12,12);p('#fff5b6',4,4,8,8)
    for(const a of [1,12])for(const b of [1,12]){p('#8e4829',a,b,3,3);p('#ffda65',a+1,b+1)}
    for(const a of [0,13]){p('#ffeb7e',a,7,3,2);p('#ffeb7e',7,a,2,3)}
  }
  if(id===9){
    ctx.clearRect(1,1,14,14)
    for(let j=1;j<15;j++){
      p('#e0ffff',j,0);p('#e0ffff',0,j)
      if(j<6||j>10)p('#c7fbff',j,15-j)
    }
  }
  if(id===12)for(let j=0;j<8;j++)p('#72dce6',r(j,1)*15|0,r(j,2)*15|0,3)
}

export function wheat(stage,p){
  const ripe=stage===2
  const c=ripe?['#9a5220','#c97d1f','#e8a72c','#ffd949','#fff191']:
    ['#345d20','#548729','#7ab83c','#95d545','#c3e65b']
  for(let j=0;j<9;j++){
    const x=j*7%15,y=1+Math.floor(rand(j,stage,71)*6)
    p(c[j%3],x,y+2,1,14-y)
    p(c[2],x+1,y+4,1,12-y)
    for(let k=0;k<4;k++)p(c[1+(j+k)%3],x+(j%2?1:-1)*k,13-k*2,1,3)
    if(ripe){
      p(c[2],x,y,2,6)
      for(let a=0;a<5;a++)p(c[a%2?3:4],x+a%2,y+a)
    }
  }
}

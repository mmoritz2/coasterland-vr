import {blocks,rand} from './land.js'
import * as T from '../assets/three.module.min.js'

// The same original 16-pixel tiles are used in-world and in the inventory.
export const atlas=document.createElement('canvas')
atlas.width=128;atlas.height=96
const ctx=atlas.getContext('2d')
const paint=(c,x,y,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
export const tile=(b,face)=>b===1?(face===2?1:face===3?2:32):b===4&&(face===2||face===3)?33:b
for(let i=1;i<=39;i++){
  ctx.save()
  ctx.translate(i%8*16,(i>>3)*16)
  ctx.beginPath();ctx.rect(0,0,16,16);ctx.clip()
  const r=(x,y)=>rand(x,y,i)
  const tone=(n)=>n>0?'rgba(255,254,203,'+n+')':'rgba(18,16,43,'+-n+')'
  if(i>=34){
    const flower=i>34
    for(let a=0;a<(flower?8:15);a++){
      const x=Math.floor(r(a,1)*16),h=Math.floor(r(a,2)*8+1)
      paint(a%2?'#8ec540':'#52982f',x,16-h,1,h)
      paint('#b5dd52',x+(a%2?-1:1),16-h)
    }
    if(flower){
      const petal=['#ffb629','#ff6150','#fffce4','#c992ff','#ff81bf'][i-35]
      for(const [x,y] of [[4,7],[10,3],[13,10]]){
        paint('#438735',x,y,1,16-y)
        paint('#7cba3b',x+1,y+3,2,1)
        paint(petal,x-1,y-2,3,5);paint(petal,x-2,y-1,5,3)
        paint(i===35?'#aa4e22':'#ffbc1a',x,y,2,2)
        paint(tone(.5),x-1,y-2,2)
      }
    }
  } else {
    let base=blocks[i]?.[1]||'#a5693c'
    if([16,18,20].includes(i))base='#596474'
    paint(base,0,0,16,16)
    if(i===32){
      for(let x=0;x<16;x++){
        let h=3+Math.floor(r(x>>1,5)*3)
        paint('#764630',x,0,1,h+1);paint('#76b638',x,0,1,h)
        paint('#9ed843',x,0,1,2)
      }
    }
    if(i===33)for(let d=1;d<8;d++)paint(d%2?'#e6b06b':'#bd824a',d,d,16-2*d,16-2*d)
    for(let j=0;j<110;j++){
      const x=Math.floor(r(j,10)*16),y=Math.floor(r(j,15)*16)
      const leaf=[7,15,19].includes(i)
      const log=i===4||i===22
      const size=leaf?3:log?1:j%2+1
      paint(tone((r(j,3)-.48)*(leaf?.56:log?.42:.23)),x,y,size,log?6:size)
    }
    if([5,8,17,26,23].includes(i)){
      for(let y=0;y<16;y+=4){
        paint(tone(.23),0,y,16);paint(tone(-.42),0,y+3,16)
        if(i!==23) for(let x=(y%8?4:0);x<16;x+=i===5?16:8)paint(tone(-.42),x,y,1,3)
        if(i===5)paint(tone(-.28),y%8?6:2,y+1)
      }
    }
    if([16,18,20].includes(i))for(let [x,y] of [[2,5],[10,2],[8,10],[13,8],[2,14]]){
      paint(tone(-.5),x-1,y,4,3);paint(blocks[i][1],x,y-1,3,3);paint(tone(.68),x,y-1,2)
    }
    if(i===10){
      paint('#ffe570',1,1,14,14);paint('#fff9bb',3,3,10,10)
      for(const x of [0,13])for(const y of [0,13])paint('#ae6233',x,y,3,3)
    }
    if(i===9){
      ctx.clearRect(1,1,14,14)
      for(let j=1;j<15;j++){
        paint('#e0ffff',j,0);paint('#e0ffff',0,j)
        if(j<6||j>10)paint('#c7fbff',j,15-j)
      }
    }
    if(i===12)for(let j=0;j<6;j++)paint('#72dce6',r(j,1)*15|0,r(j,2)*15|0,3)
  }
  ctx.restore()
}
export const map=new T.CanvasTexture(atlas)
map.magFilter=T.NearestFilter
map.minFilter=T.NearestMipmapLinearFilter
map.colorSpace=T.SRGBColorSpace

export function icon(c,id,x,y,size){
  c.save()
  c.translate(x,y)
  c.scale(size/32,size/32)
  c.imageSmoothingEnabled=false
  for(let [face,m,d] of [[2,[1,.5,-1,.5,0,-16],0],[4,[1,.5,0,1,-16,-8],.11],[0,[1,-.5,0,1,0,0],.32]]){
    const n=tile(id,face)
    c.save();c.transform(...m)
    c.drawImage(atlas,n%8*16,(n>>3)*16,16,16,0,0,16,16)
    if(d){c.fillStyle='rgba(21,20,50,'+d+')';c.fillRect(0,0,16,16)}
    c.restore()
  }
  c.restore()
}

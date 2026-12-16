import {blocks,rand} from './land.js'
import * as T from '../assets/three.module.min.js'

import {gearIcon} from './gear.js'
// Decode the terrain atlas into a shared GPU texture. Procedural tiles keep
// the game playable even when the high resolution image cannot load.
export const atlas=document.createElement('canvas')
atlas.width=atlas.height=128
const ctx=atlas.getContext('2d')
const paint=(c,x,y,w=1,h=1)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)}
export function tile(b,face){
  if(b===52)return face===2||face===3?49:48
  if(b>=53&&b<=55)return face===2?50:2
  if(b===61)return 54
  if(b===63)return 55
  if(b===64)return face===2||face===3?56:57
  if(b>=32)return b+8
  if(b===1)return face===2?1:face===3?2:32
  return b===4&&(face===2||face===3)?33:b
}
for(let i=1;i<=47;i++){
  ctx.save()
  ctx.translate(i%8*16,(i>>3)*16)
  ctx.beginPath();ctx.rect(0,0,16,16);ctx.clip()
  const r=(x,y)=>rand(x,y,i)
  const tone=(n)=>n>0?'rgba(255,254,203,'+n+')':'rgba(18,16,43,'+-n+')'
  if(i>=40){
    const base=[5,17,14,8,30,4,27,14][i-40]
    ctx.drawImage(atlas,base%8*16,(base>>3)*16,16,16,0,0,16,16)
    const ink='#392731',gold='#ffd674',hot='#ff8023',cyan='#72fff7'
    paint('#31263899',0,0,16,16)
    for(let k of [0,14]){
      paint(ink,k,0,2,16);paint(ink,0,k,16,2)
      paint(gold,k,k,2,2);paint(gold,14-k,k,2,2)
    }
    if(i===40){
      paint('#deb06f',2,2,12,12)
      for(let k=4;k<=12;k+=4){paint('#8e5429',k,2,1,12);paint('#8e5429',2,k,12)}
    }
    if(i===41||i===43){
      paint('#140f21',2,3,12,10);paint(hot,3,7,10,5)
      for(let j of [3,7,10]){paint(hot,j,5,2,6);paint(gold,j,8,2,3)}
      if(i===41)for(let k of [5,9])paint(ink,k,3,2,10)
    }
    if(i===42||i>=46){
      const lit=i===46?gold:cyan
      for(let j=0;j<6;j++){
        paint(lit,7-j,2+j,2,2);paint(lit,7+j,2+j,2,2)
        paint(lit,7-j,12-j,2,2);paint(lit,7+j,12-j,2,2)
      }
      paint(lit,6,6,4,4)
      if(i===42)paint('#fff',7,3,2,10)
    }
    if(i===44){paint('#b23d3b',1,6,14,8);paint('#ffe0b3',2,2,12,4);paint(gold,1,10,14)}
    if(i===45){paint('#a17853',2,2,12,12);for(let j of [3,9])for(let k of [3,9])ctx.clearRect(j,k,4,4)}
  }else if(i>=34){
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
// Small high-contrast silhouettes make food and equipment legible on a wrist.
function supply(i){
  const ink='#392531',light='#ffe6a4',brass='#ffbe45'
  ctx.save();ctx.translate(i%8*16,(i>>3)*16)
  ctx.beginPath();ctx.rect(0,0,16,16);ctx.clip()
  if(i===48||i===49){
    paint(ink,0,0,16,16)
    for(let y=1;y<15;y++){
      paint(y%3?'#be6221':'#9f4519',1,y,14)
      if(y%3===1)paint('#ee953b',1,y,14)
      paint('#844019',2+y*3%8,y,3)
    }
    for(const x of [2,12]){
      paint(ink,x,0,2,16);paint('#6c4642',x,0,1,16)
      for(const y of [1,13])paint(brass,x,y,1,2)
    }
    if(i===48){
      paint(ink,0,5,16,2);paint(ink,5,4,6,7)
      paint(brass,6,4,4,6);paint(light,6,4,4,1);paint(ink,7,6,2,2);paint(ink,7,8)
    }
  }
  if(i===50){
    paint('#552e1e',0,0,16,16)
    for(let x=0;x<16;x+=4){
      paint('#87532a',x,0,3,16);paint('#ac7647',x,0,1,16)
      for(let y=0;y<16;y+=4)paint('#90c447',x+1,y,2)
    }
  }
  if(i===54||i===55){
    paint(i===54?'#415070':'#163581',0,0,16,16)
    for(let n=0;n<80;n++)paint(n%2?'#9ec0ef33':'#020f3a44',rand(n,i)*16|0,rand(i,n)*16|0,3,2)
    if(i===54)for(const [x,y] of [[1,2],[6,5],[11,1],[1,10],[9,11],[13,7]]){
      paint('#11234f',x-1,y,5,5);paint('#2052eb',x,y,4,4)
      paint('#38bcff',x,y,3,2);paint('#d6ffff',x,y,2)
    }
    else for(let j=0;j<=7;j++)for(const s of [-1,1]){
      paint('#67edff',7+s*j,1+j,2);paint('#befaff',7+s*j,14-j,2)
      paint('#489cff',0,j*2,1,2);paint('#489cff',15,j*2,1,2)
    }
  }
  if(i===56||i===57){
    paint('#d49428',0,0,16,16)
    for(let n=0;n<130;n++)paint(['#f1bc34','#fff084','#b76f22'][n%3],rand(n,5)*16|0,rand(n,3)*16|0,1,4)
    if(i===57)for(const y of [3,12]){paint('#86402a',0,y,16,2);paint('#b5542a',0,y,16)}
  }
  if(i===58){
    for(let j=0;j<3;j++)for(let y=0;y<11;y++){
      const x=3+j*3+Math.floor((y-5)*(1-j)*.32)
      paint('#c17718',x,y+3,2,11-y)
      if(y<6)paint(y%2?light:brass,x+y%2,y+2,2)
    }
    paint('#af4b2d',4,11,7,2)
  }
  if(i===59||i===61){
    paint(ink,1,7,14,6);paint(ink,3,5,10,9)
    paint('#c4611e',2,7,12,5);paint(brass,3,6,10,4);paint(light,4,6,8,1)
    if(i===59)for(let x=4;x<13;x+=3)paint('#a94e1c',x,6,1,3)
    else{paint('#bc2e12',3,7,10,3);for(let j=0;j<3;j++)paint(light,4+j*3,6,1,4)}
  }
  if(i===60){
    paint('#774522',7,1,2,5);paint('#85c333',9,2,4,2);paint('#c5ec63',10,1,3)
    paint('#891f26',2,6,12,7);paint('#891f26',4,5,8,10);paint('#f03023',3,5,10,7)
    paint('#ff6546',4,6,5,4);paint('#fff9ce',4,6,2,2)
  }
  if(i===62||i===63){
    const bright=i===62?'#ff995f':'#4fe5fd',dark=i===62?'#92442c':'#1a51c6'
    paint(ink,2,4,12,11)
    for(let x of [1,10]){paint(ink,x,1,5,6);paint(bright,x+1,2,3,4)}
    paint(dark,3,5,10,9);paint(bright,3,6,10,4);paint(bright,4,11,8,2)
    paint('#ecfcff',4,6,2,3);paint(ink,7,5,2,9);paint(light,7,7,2,2)
  }
  ctx.restore()
}
for(let i=48;i<=63;i++)supply(i)
const detail=document.createElement('canvas'),size=256
detail.width=detail.height=size*8
const art=detail.getContext('2d')
art.imageSmoothingEnabled=false
art.drawImage(atlas,0,0,detail.width,detail.height)
art.imageSmoothingEnabled=true
export const map=new T.CanvasTexture(detail)
map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter
map.anisotropy=4;map.colorSpace=T.SRGBColorSpace

// Tufts are cut out at alpha-test time. The blade tips move in the vertex shader.
for(let i=34;i<=39;i++){
  art.save()
  art.translate(i%8*size,(i>>3)*size);art.clearRect(0,0,size,size)
  art.beginPath();art.rect(0,0,size,size);art.clip()
  for(let j=0;j<176;j++){
    const x=rand(i,j,44)*220+18,h=24+rand(j,i,11)*(i===34?192:84),s=rand(j,i,5)*86-43
    const grad=art.createLinearGradient(x,256,x,256-h)
    grad.addColorStop(0,'#274613')
    grad.addColorStop(.72,['#649e29','#729c22','#a6b635','#42751f'][j%4])
    grad.addColorStop(1,j%3?'#a5cf56':'#dbdf71')
    art.fillStyle=grad;art.beginPath();art.moveTo(x-2,256)
    art.quadraticCurveTo(x+s*.12,256-h*.7,x+s,256-h)
    art.quadraticCurveTo(x+s*.12+5,256-h*.69,x+4,256);art.fill()
  }
  if(i>34)for(let j=0;j<6;j++){
    const x=32+rand(i,j,63)*180,y=47+rand(i,j,80)*105
    art.strokeStyle='#55862b';art.lineWidth=4
    art.beginPath();art.moveTo(x+7,256);art.lineTo(x,y);art.stroke()
    art.save();art.translate(x,y);art.rotate(rand(i,j))
    const petal=art.createRadialGradient(0,0,3,0,0,25)
    petal.addColorStop(0,['#d3680e','#9f1c06','#f4c695','#6933a7','#b51c6c'][i-35])
    petal.addColorStop(.73,['#ffbc13','#ff4737','#fff9d6','#b285ff','#fa75b9'][i-35])
    petal.addColorStop(1,['#ffe49e','#ff9a77','#ffffff','#dfc9ff','#ffb4d7'][i-35])
    for(let k=0;k<8;k++){
      art.rotate(Math.PI/4);art.beginPath()
      art.ellipse(12,0,13,6,0,0,Math.PI*2)
      art.fillStyle=petal;art.fill()
    }
    art.fillStyle=i===35?'#8b4823':'#ffb80f'
    art.beginPath();art.arc(0,0,8,0,Math.PI*2);art.fill();art.restore()
  }
  art.restore()
}
for(let stage=0;stage<3;stage++){
  art.save();art.translate((3+stage)*size,6*size)
  art.beginPath();art.rect(0,0,size,size);art.clip()
  for(let j=0;j<40;j++){
    const x=10+rand(j,76)*232,y=22+rand(j,19)*132,s=rand(j,41)*36-18
    const color=stage===2?['#cb7622','#ffbb31','#f4a919'][j%3]:['#63a83d','#93c441','#377733'][j%3]
    art.fillStyle=color;art.strokeStyle=color;art.lineWidth=6
    art.beginPath();art.moveTo(x,256);art.lineTo(x+s,y);art.stroke()
    for(const sign of [-1,1]){
      art.beginPath();art.moveTo(x,256);art.lineTo(x+s+sign*33,y+41)
      art.lineTo(x+s,221);art.fill()
    }
    if(stage===2)for(let a=0;a<5;a++){
      art.fillStyle=a%2?'#fff4ac':'#ffdb58'
      art.fillRect(x+s+(a%2?-7:0),y-20+a*9,8,13)
    }
  }
  art.restore()
}
const source=new Image()

source.onload=()=>{
  const w=source.width/4,h=source.height/4
  for(const [i,id] of [1,2,3,4,5,6,7,8,15,19,17,23,14,13,33,32].entries()){
    art.drawImage(source,i%4*w+4,(i>>2)*h+4,w-8,h-8,id%8*size,(id>>3)*size,size,size)
  }
  map.needsUpdate=true
}
source.src=new URL('materials.png',import.meta.url).href

export function icon(c,id,x,y,size){
  c.save()
  c.translate(x,y)
  if(id>=40&&id<=51){gearIcon(c,id,size);c.restore();return}
  if([56,57,58,59,60,62].includes(id)){
    const i=id===62?63:id+2
    c.imageSmoothingEnabled=false
    c.drawImage(atlas,i%8*16,(i>>3)*16,16,16,-size/2,-size/2,size,size)
    c.restore();return
  }
  c.scale(size/32,size/32)
  c.imageSmoothingEnabled=false
  for(let [face,m,d] of [[2,[1,.5,-1,.5,0,-16],0],[4,[1,.5,0,1,-16,-8],.11],[0,[1,-.5,0,1,0,0],.32]]){
    const n=tile(id,face)
    c.save();c.transform(...m)
    c.imageSmoothingEnabled=true
    c.drawImage(detail,n%8*256,(n>>3)*256,256,256,0,0,16,16)
    if(d){c.fillStyle='rgba(21,20,50,'+d+')';c.fillRect(0,0,16,16)}
    c.restore()
  }
  if(id===53)c.drawImage(detail,3*256,6*256,256,256,-11,-20,22,15)
  c.restore()
}

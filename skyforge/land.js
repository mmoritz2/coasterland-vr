// Each column is stored bottom first. All world data, including trees that
// straddle a chunk boundary, is a function of the seed and world coordinates.
import {localTree,regionAt,shapeLand,townAt,village} from './regions.js'
import {homestead} from './mill.js'
import {additions,cutout,deviceActions,extendedRecipes,newLight,stationBlock} from './workshop.js'
import {digColumn,oreAt} from './caverns.js'
export const C = 16, H = 80, SEA = 22
export const blocks = [
  ['Air'], ['Meadow','#80bd42'], ['Earth','#a06640'], ['Granite','#8793a0'],
  ['Cedar','#845334'], ['Boards','#d49655'], ['Sand','#f5d78e'], ['Leaves','#499338'],
  ['Brick','#bb5646'], ['Window','#8ddae7'], ['Sun lamp','#ffbf38'], ['Snow','#f5fdff'],
  ['Water','#2caace'], ['Clay','#efe0be'], ['Slate','#465474'], ['Rose','#f68099'],
  ['Quartz','#70efde'], ['Masonry','#929aa4'], ['Amber','#e9a634'], ['Pine','#287461'],
  ['Copper','#e48b58'], ['Basalt','#34364c'], ['Timber','#9b693d'], ['Thatch','#dfa934'],
  ['Moss','#73ad6b'], ['Marble','#f9eee3'], ['Blue tile','#3972a3'], ['Saffron','#f7be30'],
  ['Clover','#55ac66'], ['Lavender','#a481d4'], ['Carmine','#c83e42'], ['Charcoal','#313446'],
  ['Workbench','#a36935'], ['Kiln','#594a42'], ['Moonwell','#2cdcd9'], ['Hearth','#ff9944'],
  ['Bedroll','#aa4654'], ['Lattice','#845331'], ['Sun tile','#e6ac44'], ['Moonstone','#438fbb'],
  ['Wood pick','#d8924e'], ['Stone pick','#9da9bb'], ['Copper pick','#eb8e59'], ['Wood axe','#abc5ce'],
  ['Spade','#bccdd8'], ['Shears','#b7cdd5'], ['Lantern','#ffcc51'], ['Sun charm','#68ffe0'],
  ['Handle','#cf8746'], ['Ingot','#fa994e'], ['Balm','#96db82'], ['Night shard','#b485ff'],
  ['Chest','#b7662c'], ['Wheat bed','#98b745'], ['Shoots','#77bc42'], ['Ripe wheat','#ffbd37'],
  ['Grain','#efba44'], ['Bread','#f6a938'], ['Apple','#fa3d36'], ['Apple pie','#ea802d'],
  ['Copper vest','#da774b'], ['Sapphire','#346aff'], ['Azure vest','#3fb5ec'], ['Star glass','#4b9fff'],
  ['Hay bale','#e2ae2d'],...additions
]
export const names = blocks.map(b=>b[0])
export const isTool=id=>id>=40&&id<=47||id===129||id===130
export const equippable=id=>id<48||[52,53,61,63,64].includes(id)||id>=65&&id<=130
export const plot=id=>id>=53&&id<=55
const actions={32:'Workbench',33:'Kiln',36:'Sleep',52:'Open chest',53:'Growing',54:'Growing',55:'Harvest wheat'}
export const useLabel=id=>actions[id]||deviceActions[id]
export const uses=[36,84,180,90,96,120,Infinity,60]
export const hints=[
  'Break stone with one tap. Best for getting started.',
  'Break hard ore with one tap. Mines faster than wood.',
  'Mines up to three matching rock blocks in a row.',
  'Cuts up to six connected trunk blocks above the cut.',
  'Digs a three-block row through soil, sand or snow.',
  'Trims a cluster of leaves in one snip.',
  'Lights your path while held. Never runs out.',
  'Aim at a monster and tap to banish it in one flash.',
]
export const emits=id=>id===10||id===33||id===34||id===35||id===39||id===63||newLight(id)
export const solid = id => !!id && id !== 12
export const covers = id => solid(id) && id !== 9 && id !== 37 && !cutout(id)
export const recipes = [
  [5,4,{4:1}], [8,4,{2:2,3:1}], [9,4,{6:2}], [10,4,{16:1,4:1}],
  [17,4,{3:3}], [26,4,{3:2,16:1}], [25,4,{3:2,6:1}], [23,4,{1:2}],
  // Field supplies. Fourth column is the nearby station required in Survival.
  [48,4,{5:1}], [32,1,{5:4}], [33,1,{3:5,5:1}], [49,2,{20:1,31:1},33],
  [31,3,{4:1},33], [50,2,{7:2,1:1}], [35,1,{4:1,3:2}], [36,1,{23:2,5:2},32],
  // Equipment
  [40,1,{5:2,48:1}], [41,1,{3:3,48:1},32], [42,1,{49:3,48:1},32], [43,1,{3:2,48:1}],
  [44,1,{3:1,48:1}], [45,1,{49:1,5:1},32], [46,1,{10:1,9:1}], [47,1,{51:2,16:1},32],
  // Architecture and wards
  [34,1,{51:1,3:3}], [39,4,{51:1,9:1}], [37,4,{48:4}], [38,4,{18:1,6:2},33],
  [22,4,{4:2,5:1}], [24,4,{7:2,3:1}], [13,4,{2:2,6:1}], [14,4,{3:2,31:1},33],
  // Homestead
  [52,1,{5:6}],[53,2,{1:1,2:1}],[57,2,{56:3},33],[59,1,{56:2,58:1},33],
  [60,1,{49:4},32],[62,1,{60:1,61:3},32],[63,4,{61:1,9:2}],[64,2,{56:3}],
  ...extendedRecipes
]
export const key = (x,z)=>Math.floor(x/C)+','+Math.floor(z/C)
const mod = a=> a & (C-1)
export const index = (x,y,z)=>(mod(x)+mod(z)*C)*H+y
export function rand(x,z,y=0) {
  let v = Math.imul(x,104729)^Math.imul(z,153713)^Math.imul(y,846943)
  v = Math.imul(v ^ (v>>>16),0x7feb352d)
  v = Math.imul(v ^ (v>>>15),0x846ca68b)
  return ((v ^ (v>>>16))>>>0)/4294967296
}
export const mix = (a,b,t)=>a+(b-a)*t
export const cut = t=>Math.max(0,Math.min(1,t))
const s = t=>t*t*(3-2*t)
export function noise(x,z,k=0) {
  const a=Math.floor(x),b=Math.floor(z), tx=s(x-a),tz=s(z-b)
  return mix(mix(rand(a,b,k),rand(a+1,b,k),tx),mix(rand(a,b+1,k),rand(a+1,b+1,k),tx),tz)
}
export const river = z=>-12-5*Math.cos((z-4)*.12)-10*Math.sin(z*.054)+3*Math.sin(z*.21)
export function terrain(x,z,seed=51) {
  const bank=Math.abs(x-river(z)), belt=6+3*Math.cos(z*.09)
  const h=noise(x/31,z/31,seed), far=cut(Math.hypot(x,z)/50)
  let base=26+4*(noise(x/11,z/11,seed+2)-.5)+
    3*(noise(x/5,z/5,seed+1)-.5)+far*(17*h-4+19*Math.max(0,noise(x/22,z/22,seed+10)-.48)*2)
  let y=mix(17+bank*.65,base,s(cut((bank-belt+2)/(8+far*6))))
  // A grassy clearing, with a low ridge beyond the river and an open cave.
  y=mix(y,26,cut((8-Math.hypot(x,z-6))/4))
  y=mix(y,27,cut((10-Math.hypot(x-13,z+15))/4))
  y+=Math.max(0,8-Math.hypot(x-16,z-7)*.92)
  return shapeLand(x,z,regionAt(x,z),Math.floor(y+.25),h)
}
function cave(x,y,z,level) {
  if(x>9 && x<23 && (z-7-1.4*Math.sin(x*.6))**2+((y-27+(x-11)*.46)*1.25)**2<10) return true
  if(y>level-4 && y>17 || y<3) return false
  const a=5*Math.sin(x*.12+z*.083)+3*Math.cos(z*.12-x*.03)+13
  return (y-a)**2+Math.pow(6*Math.sin(z*.22)+5*Math.cos(x*.18)+3*Math.cos(y*.33),2)<9.8 ||
    (y-8-3*Math.cos(z*.25))**2+Math.pow(7*Math.sin(x*.19+z*.095),2)<7.8
}

export function tree(place,x,y,z,type=7,h=5) {
  if(type>=100)return localTree(place,x,y,z,type,h)
  if(type===19) {
    for(let j=1;j<=h+2;j++){
      let w=j>h?0:j>h-2?1:j%2?2:1
      for(let a=-w;a<=w;a++) for(let b=-w;b<=w;b++)
        if(Math.abs(a)+Math.abs(b)<=w+1)place(x+a,y+j,z+b,19)
    }
  } else {
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++)for(let j=-2;j<=2;j++) {
      const r=a*a+b*b+(j+.3)**2*1.7
      if(r<7+rand(x+a,z+b,j)*4)place(x+a,y+h+j,z+b,type)
    }
  }
  for(let i=0;i<h;i++)place(x,y+i,z,4)
}

function cottage(put) {
  for(let u=-4;u<=4;u++)for(let v=-3;v<=3;v++){
    const x=u+13,z=v-15
    put(x,27,z,17)
    if(Math.abs(u)<4&&Math.abs(v)<3)continue
    for(let j=1;j<=4;j++){
      let id=Math.abs(u)===4&&Math.abs(v)===3?4:j===4?5:13
      if((Math.abs(u)===2||Math.abs(u)===4&&v===0)&&(j===2||j===3))id=9
      if(u===0&&v===3&&j<=2)id=0
      put(x,27+j,z,id)
    }
  }
  for(let u=-5;u<=5;u++){
    let top=35-Math.abs(u)
    for(let v=-4;v<=4;v++) {
      put(13+u,top,-15+v,8)
      put(13+u,top+1,-15+v,Math.abs(v)===4?4:8)
      if(Math.abs(v)===3)for(let y=32;y<top;y++)put(13+u,y,-15+v,u===0?10:5)
    }
  }
  for(let y=32;y<=37;y++)put(16,y,-16,17)
  for(let u of [-1,1]){put(13+u,28,-11,4);put(13+u,29,-11,10)}
  put(13,27,-11,5)
}

export class World {
  constructor(seed,edits={}) {
    this.seed=seed
    this.chunks=new Map()
    this.edits=edits
  }
  make(cx,cz) {
    const k=cx+','+cz
    if(this.chunks.has(k))return this.chunks.get(k)
    const data=new Uint8Array(C*C*H), ox=cx*C,oz=cz*C
    const top=new Uint8Array(C*C)
    function put(x,y,z,b){
      if(x>=ox&&z>=oz&&x<ox+C&&z<oz+C&&y>=0&&y<H)data[index(x,y,z)]=b
    }
    const forest=[]
    for(let z=oz-3;z<oz+C+3;z++) for(let x=ox-3;x<ox+C+3;x++){
      let h=terrain(x,z,this.seed)
      const biome=noise(x/24,z/24,this.seed+54)
      const zone=regionAt(x,z),sand=h<=SEA+1, snow=zone===1||!zone&&h>=42
      const dry=zone===2||!zone&&biome>.76&&Math.hypot(x,z)>36
      if(zone){
        const chance=[0,.032,.011,.058,.012,.036][zone]
        if(h>=SEA+1&&!townAt(x,z,24)&&rand(x,z,this.seed+4)<chance){
          const type=[0,19,100,15,102,101][zone]
          forest.push([x,h+1,z,type,(type===100?3:5)+Math.floor(rand(x,z,4)*3)])
        }
      }else if(!sand&&!dry&&!snow&&Math.hypot(x+8,z+22)>10&&Math.hypot(x,z-6)>7&&Math.hypot(x-13,z+15)>12&&
        !(x>8&&x<23&&Math.abs(z-7)<6)&&
        rand(x,z,this.seed+4)<(h>34?.057:.022)&& !(Math.abs(x)<5&&z> -12))
        forest.push([x,h+1,z,biome<.32||h>32?19:biome>.58?15:7,4+Math.floor(rand(x,z,4)*3)])
      if(x<ox||z<oz||x>=ox+C||z>=oz+C)continue
      const start=index(x,0,z)
      for(let y=0;y<=Math.max(h,SEA);y++){
        if(y===0){data[start]=21;continue}
        if(y>h){data[start+y]=12;continue}
        if(cave(x,y,z,h))continue
        let b=3
        if(y===h)b=zone===4?(biome>.55?21:14):sand||dry?6:snow?11:1
        else if(y>h-3)b=zone===4?21:sand||dry?6:2
        else {
          const n=rand(x,z,y)
          if(n<.022)b=16
          else if(n<.055)b=20
          else if(n<.067&&y<17)b=18
          // Shared two-block cells form small veins, even across negative coordinates.
          else if(y<15&&n<.85&&rand(x>>1,z>>1,(y>>1)+231)<.016)b=61
          else b=oreAt(x,y,z,this.seed,n,rand)
        }
        data[start+y]=b
      }
      digColumn(data,start,x,z,h,this.seed,rand)
    }
    for(const params of forest)tree(put,...params)
    if(cx>=-1&&cx<=1&&cz>=-2&&cz<=0){
      cottage(put)
      for(const [x,z,t] of [[7,3,7],[18,-6,15],[-6,11,7],[21,-8,19]])tree(put,x,terrain(x,z,this.seed)+1,z,t)
    }
    if(cx>=-1&&cx<=1&&cz>=-2&&cz<=0)homestead(put)
    const town=townAt(ox+8,oz+8,43)
    if(town)village(put,town)
    for(const [i,b] of Object.entries(this.edits[k]||{}))data[i]=b
    const lamps=new Set(),stations=new Set()
    for(let i=0;i<data.length;i++){
      if(emits(data[i]))lamps.add(i)
      if(stationBlock(data[i]))stations.add(i)
    }
    const chunk={cx,cz,data,top,lamps,stations}
    this.chunks.set(k,chunk)
    for(let n=0;n<C*C;n++)this.updateHeight(chunk,n)
    return chunk
  }
  updateHeight(chunk,n) {
    let i=H-1
    while(i>0&&!covers(chunk.data[n*H+i]))i--
    chunk.top[n]=i
  }
  at(x,y,z) {
    if(y<0)return 21
    if(y>=H)return 0
    return this.chunks.get(key(x,z))?.data[index(x,y,z)]||0
  }
  height(x,z) {
    return this.chunks.get(key(x,z))?.top[mod(x)+mod(z)*C]??-1
  }
  set(x,y,z,id) {
    const k=key(x,z),chunk=this.chunks.get(k),i=index(x,y,z)
    if(!chunk||y<1||y>=H)return false
    if(emits(chunk.data[i]))chunk.lamps.delete(i)
    if(emits(id))chunk.lamps.add(i)
    if(stationBlock(id))chunk.stations.add(i)
    else chunk.stations.delete(i)
    chunk.data[i]=id
    this.updateHeight(chunk,Math.floor(i/H))
    ;(this.edits[k]??={})[i]=id
    return true
  }
  // Exact grid traversal returns the hit and the empty cell on its near face.
  trace(origin,direction,reach=7,harvest=false) {
    const a=['x','y','z'], p=a.map(k=>Math.floor(origin[k]))
    const step=a.map(k=>direction[k]<0?-1:1)
    const delta=a.map(k=>1/Math.abs(direction[k]))
    const t=a.map((k,i)=>direction[k]?(p[i]+(step[i]>0?1:0)-origin[k])/direction[k]:Infinity)
    let d=0, near=null
    while(d<=reach) {
      const id=this.at(...p)
      if(solid(id))return {p,near,id,d}
      if(harvest&&id===0&&d>0&&this.at(p[0],p[1]-1,p[2])===55){
        return {p:[p[0],p[1]-1,p[2]],near:p,id:55,d}
      }
      const i=t[0]<t[1]?t[0]<t[2]?0:2:t[1]<t[2]?1:2
      near=p.slice()
      d=t[i];t[i]+=delta[i];p[i]+=step[i]
    }
    return null
  }
}

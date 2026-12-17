import {oreDepth} from './workshop.js'

// Floor coordinates are the solid cell immediately under the player.
export const mineChest=[31,11,9]
export const mineStart={x:28.5,y:11,z:7.5}
export function oreAt(x,y,z,seed,n,rand){
  if(y<26&&n<.90){
    // Shared cells and a chipped outer edge give small continuous seams.
    const vein=rand(x>>1,z>>1,seed+413+(y>>1))
    const k=vein<.048?0:vein<.091?1:vein<.117?2:vein<.137?3:
      vein<.156?4:vein<.171?5:vein<.184?6:vein<.195?7:-1
    if(k>=0&&y<oreDepth[k])return 65+k
  }
  return y<5?128:y<10&&n>.74?14:3
}

// Each 80 m cell contains a vaulted hall. Coordinates for the winding
// connecting galleries are global so chunk and room boundaries stay open.
export function digColumn(data,start,x,z,h,seed,rand){
  const cx=Math.round((x-41)/80),cz=Math.round((z-7)/80)
  const dx=x-41-cx*80,dz=z-7-cz*80
  const first=cx===0&&cz===0
  const ramp=x>=7&&x<=31&&Math.abs(z-7)<=3
  const driftX=3.4*Math.sin(z*.104)+1.6*Math.sin(z*.24)
  const driftZ=first&&x<41?0:3.7*Math.sin(x*.084)+1.3*Math.sin(x*.18)
  const path=Math.min(Math.abs(dx-driftX),Math.abs(dz-driftZ))
  const r=first?20:16+Math.floor(rand(cx,cz,seed+72)*8)
  const wobble=Math.sin(x*.39+z*.11)+.8*Math.cos(z*.51-x*.16)
  const d=Math.hypot(dx,dz*1.12)+wobble
  if(!ramp&&d>r&&path>3.8+wobble*.36)return
  const center=first?7:5+Math.floor(rand(cx,cz,seed+49)*4)
  const theme=first?0:Math.floor(rand(cx,cz,seed+9)*3)
  const n=rand(x,z,seed+2263)
  const edge=Math.max(0,Math.min(1,(r-d)/7))
  const lane=path<1.8||first&&Math.abs(dz)<=2
  let floor=lane?7:Math.round(7+(center-7)*edge+Math.max(0,Math.min(1,(path-2)/3))*wobble)
  const vault=(10+3*Math.sin(x*.18)*Math.sin(z*.24))*Math.sqrt(Math.max(0,1-d*d/(r*r)))
  let roof=Math.min(h-3,Math.round(11+vault+1.4*wobble+n))
  if(lane)roof=Math.min(h-3,Math.max(roof,11))
  if(ramp){
    floor=26-Math.floor(Math.max(0,x-8)*19/23)
    roof=Math.max(floor+5,roof)
    if(x<=12)roof=Math.max(roof,h)
  }
  if(first&&dx>=-10&&dx<=-5&&Math.abs(dz)<=4&&!ramp)floor=7
  if(roof-floor<3)return
  const set=(y,b)=>{data[start+y]=b}
  // Patch any older tunnel crossing the floor, leaving existing ore exposed.
  for(let y=floor-1;y<=floor;y++)if(!data[start+y])set(y,y<=6?128:14)
  data.fill(0,start+floor+1,start+roof+1)
  if(!ramp&&!lane){
    if(n<.18)set(floor,theme===1?24:128)
    if((theme===1||first)&&Math.hypot(dx+1,dz-7)<4.6+wobble*.5){
      set(5,128);set(6,12);set(7,12)
      if(floor>7)data.fill(0,start+8,start+floor+1)
      floor=7
    }
    if(d<r-2&&d>4&&n>.965){
      const stone=theme===1?126:theme===2?103:127
      const length=1+Math.floor(rand(x,z,45)*3)
      for(let i=0;i<length;i++)set(roof-i,i===length-1?stone:128)
    }
    if(path>3.5&&d<r-2&&n<.013)set(floor+1,theme===2?101:theme===1?126:97)
  }
  // Staggered mineral spires flank the main passage. Their tips are actual
  // light blocks, and all of the rock can be mined or built over.
  if(!lane&&!ramp&&edge>.15){
    const spires=theme===0?[[0,-8,69,98],[9,6,70,99],[-7,-6,16,97]]:
      theme===1?[[1,-7,70,99],[10,4,16,97],[-8,5,126,99]]:
        [[-4,-7,71,100],[10,6,68,101],[-9,6,18,103]]
    for(const [a,b,ore,lamp] of spires){
      const dist=Math.hypot(dx-a,dz-b)
      if(dist>3.3)continue
      const height=Math.min(roof-floor-1,Math.max(1,Math.floor(7-dist*2+n*2.8)))
      for(let k=1;k<=height;k++){
        const cap=k===height||k===height-1&&n>.58
        set(floor+k,cap?lamp:k===height-1||n>.82?ore:128)
      }
    }
  }
  if(ramp){
    const side=Math.abs(dz)
    if(side<=1)set(floor,x%4===0?5:14)
    if(side===3){
      for(let k=1;k<=4;k++)set(floor+k,128)
      if(x>12&&x<29)set(floor+2,[65,66,65,67,66,69,68,66][x%8])
    }
    if([11,19,26].includes(x)){
      if(side===2)for(let i=1;i<=4;i++)set(floor+i,96)
      if(side<=2)set(floor+5,96)
      if(side===1)set(floor+4,103)
    }
  }
  if(first){
    // A raised supply shelf is visible from the stairs and reachable from
    // the lower floor. Keep its lid and stations clear of the rock wall.
    if(x>=30&&x<=34&&dz===2){
      for(let i=floor+1;i<=10;i++)set(i,i===10?5:96)
      if(x===30)set(10,103)
      set(11,[0,52,32,33,103][x-30])
      set(12,0);set(13,0)
    }
    // The prospectors' trestle marks the next gallery.
    if(x===51&&Math.abs(dz)<=4){
      if(Math.abs(dz)===4)for(let y=7;y<=14;y++)set(y,96)
      set(14,96)
      if(Math.abs(dz)===2){set(13,80);set(12,103)}
    }
    if(x>=34&&x<=36&&dz===-2)set(floor,x===34?65:66)
  }
}

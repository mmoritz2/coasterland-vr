// A warped grid keeps the borders organic and guarantees a large interior
// around each town. The six travel destinations are within walking distance.
export const regions=[
  {name:'Millbrook',biome:'River meadows',x:0,z:0,y:26,animals:['cow','sheep'],sky:0xb9d8ec,icon:1,color:0x55944c},
  {name:'Frostpine',biome:'Snowy highlands',x:0,z:-144,y:32,animals:['yak','goat'],sky:0xcbe0fa,icon:11,color:0x4976ac},
  {name:'Sunspire',biome:'Amber dunes',x:-144,z:0,y:26,animals:['camel','goat'],sky:0xffd998,icon:6,color:0xdb7c20},
  {name:'Petalwick',biome:'Blossom forest',x:144,z:0,y:27,animals:['fox','sheep'],sky:0xffd3e6,icon:15,color:0xcb4777},
  {name:'Coalheart',biome:'Volcanic ridges',x:0,z:144,y:30,animals:['boar','yak'],sky:0xe0a59b,icon:21,color:0xaf3c29},
  {name:'Bluehaven',biome:'Tropical lagoon',x:-144,z:-144,y:23,animals:['otter','cow'],sky:0x91ebed,icon:26,color:0x168888}
]
const types=[[5,1,2],[2,0,3],[1,4,5]]
export function regionAt(x,z){
  const a=Math.round((x+11*Math.sin(z*.046)+5*Math.sin(z*.139))/144)
  const b=Math.round((z+10*Math.sin(x*.045)+4*Math.cos(x*.121))/144)
  return types[((b+1)%3+3)%3][((a+1)%3+3)%3]
}
export function townAt(x,z,r=29){
  for(let i=1;i<regions.length;i++){
    const town=regions[i]
    if((town.x-x)**2+(town.z-z)**2<r*r)return town
  }
  return null
}
export function shapeLand(x,z,b,base,n){
  if(!b)return base
  const t=regions[b],d=Math.hypot(x-t.x,z-t.z)
  if(d<=24)return t.y
  let terrain=base
  const roll=Math.sin(x*.092+z*.071)+Math.cos(z*.125+x*.055)
  if(b===1)terrain=31+Math.abs(roll)*7+n*8
  if(b===2)terrain=26+roll*2+2*Math.cos(.27*x+.12*z)+n*2
  if(b===3)terrain=base*.48+14+roll*2
  if(b===4)terrain=26+Math.floor(Math.max(0,roll+.34)*3)*3+3*n
  if(b===5)terrain=20+roll*2.5+4*n
  // Blend to a shared elevation over the last few metres at a cell boundary.
  const u=x+11*Math.sin(z*.046)+5*Math.sin(z*.139)
  const v=z+10*Math.sin(x*.045)+4*Math.cos(x*.121)
  const edge=Math.max(Math.abs(u-144*Math.round(u/144)),Math.abs(v-144*Math.round(v/144)))
  terrain=base+(terrain-base)*Math.min(1,(72-edge)/14)
  const fade=Math.min(1,(d-24)/13)
  return Math.round(t.y+(terrain-t.y)*fade*fade*(3-2*fade))
}
export function localTree(put,x,y,z,type,height){
  if(type===100){
    for(let j=0;j<height;j++)put(x,y+j,z,28)
    for(const s of [-1,1]){
      put(x+s,y+1,z,28);put(x+s,y+2,z,28)
    }
  }else if(type===101){
    for(let j=0;j<height;j++)put(x,y+j,z,4)
    for(let a=-3;a<=3;a++)for(let b=-3;b<=3;b++){
      if(Math.abs(a*b)>3&&Math.abs(a)!==Math.abs(b)||Math.abs(a*b)>5)continue
      const d=Math.max(Math.abs(a),Math.abs(b))
      put(x+a,y+height-(d===3?1:0),z+b,7)
      if(d<2)put(x+a,y+height+1,z+b,7)
    }
  }else{
    for(let j=0;j<height;j++)put(x,y+j,z,j===height-1?38:21)
  }
}

// Buildings, roads, market stalls and field plots use ordinary editable blocks.
export function village(put,town){
  const {x,y,z}=town,b=regions.indexOf(town)
  const [wall,frame,roof,path,flag,trim]=[
    [],[22,4,11,17,26,14],[13,8,27,25,27,30],[25,4,26,5,30,29],
    [17,21,14,3,30,38],[5,4,23,5,28,26]
  ][b]
  const set=(a,h,c,id)=>put(x+a,y+h,z+c,id)
  for(let a=-20;a<=20;a++)for(let c=-20;c<=20;c++){
    if(Math.abs(a)<=1||Math.abs(c)<=1||Math.hypot(a,c)<6)
      set(a,0,c,b===5&&Math.abs(a)>12?6:path)
  }
  function house(ox,oz,turn,tall,job){
    const p=(a,h,c,id)=>set(ox+(turn===0?a:turn===1?c:turn===2?-a:-c),h,
      oz+(turn===0?c:turn===1?-a:turn===2?-c:a),id)
    const top=tall?7:4
    for(let a=-3;a<=3;a++)for(let c=-3;c<=3;c++){
      p(a,0,c,5)
      if(tall)p(a,4,c,5)
      if(Math.max(Math.abs(a),Math.abs(c))!==3)continue
      for(let h=1;h<=top;h++){
        let id=wall
        if(Math.abs(a)===3&&Math.abs(c)===3||h===top||h===4)id=frame
        else if(h===1)id=b===2?8:17
        else if((h===2||h===3||h===5||h===6)&&(Math.abs(a)===2||Math.abs(a)===3&&c===0))id=9
        if(!a&&c===3&&h<=2)id=0
        p(a,h,c,id)
      }
    }
    for(let a=-4;a<=4;a++)for(let c=-4;c<=4;c++){
      const rim=Math.max(Math.abs(a),Math.abs(c))
      if(b===2){
        p(a,top+1,c,rim===4?trim:13)
        if(rim===3&&(a+c)%2===0)p(a,top+2,c,8)
      }else if(b===3||b===5){
        const h=top+1+Math.floor((4-rim)*.8)
        p(a,h,c,rim===4?frame:roof)
        if(b===3&&Math.abs(a)===4&&Math.abs(c)===4)p(a,h+1,c,roof)
      }else{
        const h=top+1+4-Math.abs(a)
        p(a,h,c,Math.abs(c)===4?trim:roof)
        if(Math.abs(c)===3)for(let j=top+1;j<h;j++)p(a,j,c,!a&&j===top+2?10:frame)
      }
    }
    p(0,3,3,10)
    p(0,3,0,10)
    p(-2,1,-2,job)
    p(2,1,-2,36)
    if(tall){
      p(0,6,0,10)
      for(let j=top+1;j<=top+6;j++)p(2,j,-2,17)
      p(2,top+7,-2,flag);p(3,top+7,-2,trim)
    }
    for(let j=4;j<=7;j++)p(0,0,j,path)
    for(const s of [-1,1]){p(s*2,1,4,frame);p(s*2,2,4,7)}
  }
  house(-10,-9,0,true,32);house(10,-9,0,b===2||b===4,33)
  house(-12,6,1,false,33);house(12,6,3,b===3,32)
  house(0,-15,0,true,52)
  house(7,16,2,false,35)
  // The central arch and a pair of striped canopies flank the main street.
  for(const side of [-1,1]){
    for(const a of [3,7])for(const c of [-2,2])for(let j=1;j<=3;j++)set(side*a,j,c,frame)
    for(let a=3;a<=7;a++)for(let c=-2;c<=2;c++)
      set(a*side,4+(Math.abs(c)<2?1:0),c,a%2?flag:25)
    for(let a=3;a<=7;a++)set(side*a,1,2,a===5?side<0?32:33:5)
    set(side*5,3,2,10)
    for(let j=1;j<=6;j++)set(side*3,j,-6,frame)
    set(side*2,4,-6,10)
    for(const c of [8,15,-4]){
      const a=c===8?6:3
      set(side*a,1,c,frame);set(side*a,2,c,frame);set(side*a,3,c,10)
    }
  }
  for(let a=-4;a<=4;a++){
    set(a,6,-6,roof);set(a,5,-6,frame)
    if(Math.abs(a)<3)set(a,7,-6,trim)
  }
  set(0,5,-6,flag)
  // Well, gardens and local tree specimens.
  for(let a=-1;a<=1;a++)for(let c=-1;c<=1;c++){
    set(a+5,0,c-5,17);set(a+5,1,c-5,a||c?17:12)
  }
  for(let a=-12;a<=-5;a++)for(let c=12;c<=16;c++)
    set(a,0,c,a===-8?12:c===12||c===16?4:55)
  for(const [a,c] of [[-6,12],[6,-15],[-5,-15],[16,1],[-16,1],[-16,-15],[15,12],[-17,11]]){
    if(b===2||b===4||b===5)localTree(put,x+a,y+1,z+c,b===2?100:b===5?101:102,5)
    else{
      for(let j=1;j<=6;j++)set(a,j,c,4)
      for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)for(let j=4;j<=8;j++){
        if(b===1?Math.abs(u)+Math.abs(v)<(j===8?1:j===7?2:3):u*u+v*v+(j-6)**2<7)
          set(a+u,j,c+v,j===8&&b===1?11:b===1?19:15)
      }
    }
  }
}

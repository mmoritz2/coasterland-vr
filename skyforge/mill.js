// The mill and fields are built in the same editable cells as the rest of the world.
// The chunk's saved edits always take precedence over these blueprints.
export const pantry=[-2,27,2],loft=[-9,27,-23]
export const gearHub=[-8,35,-19]
export function homestead(put){
  function grade(x,z,h,cover){
    for(let y=18;y<h;y++)put(x,y,z,y<h-2?3:2)
    put(x,h,z,cover)
    for(let y=h+1;y<46;y++)put(x,y,z,0)
  }
  // A small kitchen garden and a visible chest a few steps from camp.
  for(let z=-4;z<=1;z++)for(let x=-6;x<=-2;x++){
    const edge=x===-6||z===-4
    grade(x,z,27,edge||x===-4&&z===1?5:x===-4?12:55)
    if(edge&&(x===-6&&z===1||x===-2||x===-6&&z===-4)){
      put(x,28,z,4);put(x,29,z,10)
    }
  }
  // A continuous step keeps the raised field accessible on low riverbanks.
  for(let x=-5;x<=-2;x++)grade(x,2,26,5)
  put(...pantry,52)
  for(let z=-5;z>=-16;z--){
    const center=-4+Math.ceil((z+5)*.4)
    for(let a=-1;a<=1;a++){
      const x=center+a
      put(x,26,z,5)
      for(let y=27;y<42;y++)put(x,y,z,0)
      if(a&&z%4===0){
        for(let y=19;y<28;y++)put(x,y,z,4)
        put(x,28,z,10)
      }
    }
  }
  // Rounded stone foundation, timber-framed plaster tower and a slate cap.
  for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++){
    const x=-8+a,z=-22+b,r=Math.hypot(a,b)
    if(r>6.8)continue
    grade(x,z,26,r<4?17:Math.abs(a)<2&&b>2?5:1)
    for(let j=1;j<=10;j++){
      const wide=j<=4?3:2
      const edge=Math.max(Math.abs(a),Math.abs(b))
      if(edge!==wide||Math.abs(a)+Math.abs(b)>wide*2-1)continue
      const frame=j===4||j===10||Math.abs(a)+Math.abs(b)===wide*2-1
      let id=frame?4:j===1?17:13
      if(a===0&&b===3&&j<=2)id=0
      if((j===2||j===3||j===7||j===8)&&(!b||!a&&b<0))id=9
      put(x,26+j,z,id)
    }
    if(r<3.65)put(x,30,z,5)
    if(r<4.1)for(let y=0;y<=3&&r<4.1-y;y++)put(x,37+y,z,y===3?8:14)
    if(r>4.85&&(b<0||a<=-3))put(x,26,z,55)
  }
  for(let a=-6;a<=-2;a++)for(let b=5;b<=8;b++)grade(-8+a,-22+b,26,55)
  grade(-10,-13,26,1);grade(-11,-13,26,1)
  for(const offset of [-2,2]){
    put(-8+offset,27,-18,4);put(-8+offset,28,-18,10)
  }
  put(-8,40,-22,10)
  put(-8,36,-20,10)
  put(...gearHub,22)
  put(...loft,52)
  put(-7,27,-23,33)
  put(-8,27,-23,32)
  put(-8,29,-22,10)
  put(-11,27,-17,64);put(-12,27,-17,64);put(-12,28,-17,64)
  // Equip the existing cottage, keeping its door and windows open.
  put(10,28,-17,36);put(16,28,-17,32);put(15,28,-17,33)
}

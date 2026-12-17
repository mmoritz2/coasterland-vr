import {blocks,rand} from './land.js'
import {material} from './pixels.js'

// New tiles live in the lower half of the shared atlas. Transparent panes
// use an alpha cutout so caves and villages need no extra rendering pass.
export function mineralTile(id,p,ctx){
  const color=blocks[id][1],ink='#242339',shine='#fffde1',low='#120b364d',high='#ffffe94c'
  const noise=(n,s=1)=>rand(n,id,s)
  function frame(x,y,w,h){
    p(high,x,y,w);p(high,x,y+1,1,h-1)
    p(low,x+1,y+h-1,w-1);p(low,x+w-1,y,1,h-1)
  }
  function diamond(c,r){
    for(let y=0;y<2*r;y++){
      const w=Math.min(y+1,2*r-y)
      p(c,8-w,8-r+y,w*2)
    }
  }
  p(color,0,0,16,16)
  for(let i=0;i<62;i++)p(i%2?'#fafaff22':'#18062d21',noise(i)*16|0,noise(i,3)*16|0,2)
  if(id<=72){
    material(id===72?21:3,p,ctx)
    const offsets=[[2,4],[7,2],[12,5],[6,8],[2,12],[11,12]]
    for(let [x,y] of offsets){
      const h=id>=69?4:3
      p('#2f263e',x-1,y,5,h-1);p('#3f3548',x,y-1,3,h+1)
      p(color,x,y-1,3,h-1);p(low,x+2,y,1,h-1)
      p(high,x,y-1,2);p(id===65?'#777981':shine,x,y-1)
      if(id>=69){p(color,x+1,y-2);p(high,x,y,1,2)}
    }
  }else if(id<=79){
    frame(0,0,16,16);frame(2,2,12,12)
    for(let i=4;i<=10;i++){p(high,i,13-i,2);p(low,i,15-i)}
    if(id===79)for(const x of [1,12])for(const y of [1,12]){
      p(ink,x,y,3,3);p('#bdbbc3',x,y,2,2)
    }
  }else if(id===80){
    for(let i=0;i<16;i+=5)for(let j=0;j<16;j+=5){
      ctx.clearRect(i+1,j+1,3,3);p(high,i,j,5);p(high,i,j,1,5)
    }
  }else if(id<=84||id===87){
    const h=id===81?4:8
    for(let y=0;y<16;y+=h){
      const width=id===81?4:8
      for(let x=(y/h)%2?-width/2:0;x<16;x+=width){
        p(color,x,y,width,h);frame(x,y,width,h)
        p(low,x,y+h-1,width);p(high,x+2,y+1,width-3)
        p(noise(x,y)>.5?high:low,x+1,y+2,2)
      }
    }
  }else if(id===86){
    for(let x=1;x<16;x+=4){p(low,x,0,2,16);p(high,x+2,0,1,16)}
    for(const y of [0,14]){p(color,0,y,16,2);frame(0,y,16,2)}
  }else if(id>=89&&id<=96){
    for(let i=0;i<16;i+=4){p(low,0,i+3,16);p(high,0,i,16);p(low,i%7,i+1,4)}
    if(id===93||id===96)for(let j=0;j<16;j++){
      p('#502d26',j,j,2,1);p('#e6ac67',j,15-j,2,1)
    }
    if(id===94)for(const y of [1,9]){
      p(ink,0,y,16,6)
      for(let j=0;j<6;j++){
        const x=1+Math.floor(j*2.5),k=5-j%2
        p(['#e53d53','#4476bf','#ffbc3b','#32976b'][j%4],x,y+6-k,2,k)
        p('#ffecb5',x,y+3,2)
      }
    }
    if(id>=93){frame(0,0,16,16);frame(1,1,14,14)}
    if(id===95)frame(3,3,10,10)
  }else if(id>=97&&id<=101){
    // Crystal faces continue down the outcrop in bands of shifting width.
    for(let y=0;y<16;y++){
      const a=2+Math.floor(y*.28),b=11-Math.floor(y*.19)
      p('#160d4459',0,y,a);p('#fcffffa3',a,y,2)
      p('#fbffff46',a+2,y,b-a-1);p('#16134560',b+1,y,2)
      if(y<6)p('#fffaff66',y,y,16-2*y)
      if(y>11)p('#120f373c',15-y,y,2*y-14)
    }
    p(shine,4,2,3);p(shine,5,1,1,3);p(shine,13,8)
  }else if(id>=102&&id<=104){
    p(ink,0,0,16,16);p(color,1,1,14,14)
    if(id%2===0){
      diamond(low,8);diamond(color,7);diamond(high,6);diamond(shine,3)
    }else{
      p(high,3,3,10,10);p(shine,5,5,6,6)
      for(const x of [3,12])p(ink,x,0,1,16)
    }
    for(const x of [0,13])for(const y of [0,13]){p(ink,x,y,3,3);p(color,x+1,y+1)}
  }else if(id>=105&&id<=112){
    ctx.clearRect(2,2,12,12)
    frame(0,0,16,16)
    for(let i=2;i<14;i++){p(color,i,15-i);if(i<7)p(color,i,9-i)}
    p(shine,4,4,2)
  }else if(id===121||id===122){
    p(ink,1,2,14,12);p('#61627b',2,3,12,9);frame(2,3,12,9)
    if(id===121){
      p(ink,3,5,10,7)
      for(let x=3;x<13;x++){const h=2+(noise(x)*5|0);p('#ff6616',x,12-h,1,h);p('#ffdc52',x,10,1,2)}
    }else{
      for(let i=0;i<4;i++)p('#c6dbe8',2+i*3,4+i%2,2,6)
      p(ink,1,9,14,2);p('#efb74a',2,9,12)
    }
    p(high,0,0,16);p(low,0,14,16,2)
  }else if(id===123){
    for(const y of [5,10])for(let i=0;i<6;i++){
      p(ink,i+2,y+4-i,2,2);p(ink,12-i,y+4-i,2,2)
    }
    frame(0,0,16,16)
  }else if(id===124){
    frame(0,0,16,16);diamond(low,7)
    p(shine,6,3,4,10);p(shine,3,6,10,4)
  }else if(id===125){
    p(ink,2,2,12,12);p(color,4,5,8,8);p(shine,7,8,2,5)
    for(let j=0;j<6;j++){p(shine,2+j,7-j,2);p(shine,12-j,7-j,2)}
  }else if(id===126){
    material(24,p,ctx)
    for(let j=0;j<17;j++)p(j%4===0?shine:'#bcff64',noise(j)*16|0,noise(j,2)*16|0,2,2)
  }else if(id===127||id===128||id===88){
    for(let j=0;j<16;j++){
      const x=Math.round(4+2*Math.sin(j*.73))
      p(id===127?'#dc8cff':low,x,j,2)
      p(id===127?'#9c60ff':high,x+7,j,1)
    }
  }else{
    frame(0,0,16,16);diamond(low,8);diamond(color,6);diamond(high,4)
    p(shine,5,5,3);p(shine,5,6,1,2)
    if(id===85)for(const x of [2,12])p(ink,x,7,2,2)
  }
}

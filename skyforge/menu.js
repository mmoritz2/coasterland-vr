import {names,recipes} from './land.js'
import {places,storage} from './play.js'
import {icon} from './tiles.js'

const cols=['#182d46','#25435f','#315574','#ffcf4a','#c3dbee','#fff']
const [navy,base,over,gold,pale,white]=cols
const items=[1,2,3,6,4,5,7,19,15,11,8,17,9,10,13,14,16,18,20,21,22,23,24,25,26,27,28,29,30,31]
export const panel=document.createElement('canvas')
panel.width=980;panel.height=700
panel.setAttribute('aria-label','World and crafting menu')
const c=panel.getContext('2d')
export const controls=[]
export function hitControl(x,y){
  return controls.find(b=>b.x<=x&&x<=b.x+b.w&&b.y<=y&&y<=b.y+b.h)?.id||''
}
function box(x,y,w,h,col,r=16){
  c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function text(t,x,y,size=24,color=white,align='left',weight=750,max=930){
  c.fillStyle=color;c.font=weight+' '+size+'px Inter, sans-serif'
  c.textAlign=align;c.textBaseline='middle';c.fillText(t,x,y,max)
}
let focus=''
function button(id,title,x,y,w,h,selected=false,size=25){
  const hover=focus===id
  if(hover)box(x-3,y-3,w+6,h+6,white)
  box(x,y,w,h,selected?gold:hover?over:base,14)
  controls.push({id,x,y,w,h})
  text(title,x+w/2,y+h/2,size,selected?navy:white,'center',800,w-12)
}
export function drawPanel(g,page,hover,vr,message,sound){
  focus=hover;controls.length=0
  c.clearRect(0,0,980,700)
  box(0,0,980,700,'#0c2137',34)
  box(4,4,972,688,navy,32)
  button('close','×',882,30,62,60,false,42)
  const heading=page==='worlds'?'Choose your world':page==='help'?'How to play':page==='pause'?g.name:page==='craft'?'Crafting':'Block bag'
  text(heading,44,62,40,white,'left',900)
  if(page==='worlds'){
    text('Each world and mode has its own save on this device.',46,127,24,pale)
    for(const [i,name] of places.entries()){
      const y=175+i*125
      box(38,y,904,110,'#112740')
      icon(c,[1,15,19][i],102,y+55,72)
      text(name,166,y+55,30)
      for(let j=0;j<2;j++){
        const mode=j?'Survival':'Creative'
        const has=!!storage.get('world.'+i+'.'+mode)
        button('world-'+i+'-'+j,mode+(has?'  •':' '),466+j*232,y+19,216,72,i===g.slot&&g.creative===!j)
      }
    }
    text('Creative gives you flight and unlimited materials.',50,584,24,gold)
    text('In Survival, collect blocks, craft supplies and watch your health.',50,629,24,pale)
  }else if(page==='help'){
    for(const [i,label] of ['Action','Quest controllers','Desktop'].entries())text(label,[54,332,666][i],137,24,gold)
    const rows=[
      ['Move / turn','Left / right stick','WASD / mouse'],
      ['Mine / place','Left / right trigger','Left / right click'],
      ['Next / previous','Right / left grip','Wheel or 1–8'],
      ['Jump / swim up','A','Space'],
      ['Flight • Creative','B, then A / Y up / down','G, Space / Shift'],
      ['Open bag / menu','X','E / Esc'],
      ['Undo last edit','In the bag','Z'],
      ['Return to camp','Bag → Menu → Home','H'],
    ]
    for(const [i,row] of rows.entries()){
      const y=193+i*52
      if(i%2===0)box(38,y-24,904,48,base,9)
      row.forEach((s,j)=>text(s,[54,332,666][j],y,23,j===0?white:pale,'left',650,j===1?316:260))
    }
    text(vr?'Aim at a button with either controller and squeeze its trigger.':
      'Touch • Drag to look, use the stick to move and tap the bag for tools.',50,626,23,gold)
  }else if(page==='pause'){
    text(g.mode+'    /    '+g.broken+' mined    /    '+g.built+' placed    /    '+g.crafted+' crafted',46,130,24,pale)
    for(const [i,[id,label]] of [
      ['close','Resume'],['bag','Block bag'],['help','Controls'],['home','Home'],
      ['audio',sound?'Sound on':'Sound off'],['cycle',g.cycle?'Day cycle on':'Day cycle off'],
      g.creative?['light',g.daylight>.5?'Set night':'Set day']:['craft','Crafting'],
      ['title',vr?'Save & exit VR':'Save & quit']
    ].entries())button(id,label,42+i%2*460,184+Math.floor(i/2)*108,436,87,!i,29)
    text(storage.ok?'Saved automatically on this device':'Storage unavailable • edits are temporary',46,642,24,pale)
  }else{
    button('bag','Blocks',410,30,146,60,page==='bag')
    if(!g.creative)button('craft','Craft',566,30,140,60,page==='craft')
    button('pause','Menu',716,30,150,60)
    if(page==='bag'){
      const id=hover?.startsWith('item-')?+hover.slice(5):g.hand
      text(names[id]+(g.creative?'    /    Unlimited':'    /    '+(g.pack[id]||0)+' in bag'),46,130,25,gold)
      text('Select a block for slot '+(g.slotIndex+1),930,130,23,pale,'right')
      for(const [i,b] of items.entries()){
        let x=42+(i%10)*90,y=170+Math.floor(i/10)*100
        button('item-'+b,'',x,y,83,92,g.hand===b)
        if(!g.creative&&!g.pack[b])c.globalAlpha=.42
        icon(c,b,x+42,y+41,64)
        c.globalAlpha=1
        if(!g.creative)text(g.pack[b]||0,x+73,y+77,21,g.hand===b?navy:white,'right',850)
      }
      button('undo','Undo',42,490,196,76)
      button('batch',g.batch?'Line ×5':'Single block',248,490,246,76,g.batch)
      if(g.creative)button('fly',g.flight?'Flight on':'Flight off',504,490,206,76,g.flight)
      else text('Health '+Math.ceil(g.hp)+'/10',606,528,23,pale,'center')
      button('close-play','Resume',720,490,214,76,true)
      text(g.batch?'Build a line of up to five blocks in the direction you face.':
        g.creative?'Switch Single block to Line to build paths and walls faster.':'Mine trees for cedar, then craft boards. Each edit uses a block.',46,622,23,pale)
    }else{
      for(const [i,r] of recipes.entries()){
        const [out,n,needs]=r,x=42+i%2*458,y=124+Math.floor(i/2)*122
        button('make-'+i,'',x,y,436,108)
        icon(c,out,x+54,y+53,66)
        text(n+' × '+names[out],x+103,y+33,25)
        const list=Object.entries(needs).map(([b,v])=>names[b]+' '+(g.pack[b]||0)+'/'+v).join(' + ')
        text(list,x+103,y+76,21,g.afford(r)?'#a7ef74':'#fed6b4','left',650,319)
      }
      text(message||'Select a recipe to craft it and equip the result.',44,646,23,message?gold:pale)
    }
  }
}

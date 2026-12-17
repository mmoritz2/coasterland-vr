import {names,recipes,hints,isTool} from './land.js'
import {offers} from './locals.js'
import {regions} from './regions.js'
import {chapters,miningHint} from './workshop.js'
import {places,storage} from './play.js'
import {icon} from './tiles.js'
import {food,chestContents,inventoryIds} from './farm.js'

const cols=['#182d46','#25435f','#315574','#ffcf4a','#c3dbee','#fff']
const [navy,base,over,gold,pale,white]=cols
const items=[1,2,3,6,4,5,7,19,15,11,8,17,9,10,13,14,16,18,20,21,22,23,24,25,26,27,28,29,30,31]
const series=(first,last)=>Array.from({length:last-first+1},(_,i)=>i+first)
const shelves=[items,[...series(65,88),129,130,61,63,52,64],series(89,112),series(113,128)]
export const panel=document.createElement('canvas')
panel.width=980;panel.height=700
panel.setAttribute('aria-label','World and crafting menu')
const c=panel.getContext('2d')
export const controls=[]
export function hitControl(x,y){
  return controls.find(b=>b.x<=x&&x<=b.x+b.w&&b.y<=y&&y<=b.y+b.h)?.id||''
}
function box(x,y,w,h,col,r=16){
  c.fillStyle=col;c.beginPath();c.roundRect(x,y,w,h,Math.min(5,r*.25));c.fill()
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
  c.fillStyle='#ffffff24';c.fillRect(x+2,y+1,w-4,3);c.fillRect(x+1,y+4,3,h-7)
  c.fillStyle='#020b2340';c.fillRect(x+2,y+h-5,w-4,4);c.fillRect(x+w-4,y+3,3,h-8)
  controls.push({id,x,y,w,h})
  text(title,x+w/2,y+h/2,size,selected?navy:white,'center',800,w-12)
}
export function drawPanel(g,page,hover,vr,message,sound,mix){
  focus=hover;controls.length=0
  c.clearRect(0,0,980,700)
  box(0,0,980,700,'#0c2137',34)
  box(4,4,972,688,navy,32)
  button('close','×',882,30,62,60,false,42)
  const heading=page==='atlas'?'Villages':page==='trade'?'Trade with '+g.vendor.name:page==='mixer'?'Sound settings':page==='chest'?'Chest':page==='food'?'Supplies':page==='worlds'?'Choose your world':page==='help'?'How to play':page==='pause'?g.name:page==='craft'?'Crafting':page==='kit'?'Gear':'Block bag'
  text(heading,44,62,40,white,'left',900)
  if(page==='atlas'){
    text('Choose a destination',853,63,24,gold,'right')
    for(const [i,town] of regions.entries()){
      const x=42+i%2*457,y=114+Math.floor(i/2)*162
      button('go-'+i,'',x,y,440,148)
      box(x+15,y+18,8,112,'#'+town.color.toString(16).padStart(6,'0'),4)
      icon(c,town.icon,x+77,y+75,78)
      text(town.name,x+138,y+39,30)
      if(g.visited[i])text('✓',x+404,y+40,25,gold,'center')
      text(town.biome,x+138,y+79,23,pale)
      text(town.animals.join('  /  '),x+138,y+112,21,gold)
    }
    button('go-6','',42,601,897,70)
    icon(c,69,85,636,54)
    text('Prism Hollow',132,636,26,gold)
    text('Crystal caverns   /   Mine camp',900,636,22,pale,'right')
  }else if(page==='trade'){
    text(regions[g.vendor.region].name,841,62,26,gold,'right')
    for(const [i,[cost,n,id,amount]] of offers(g.vendor.region).entries()){
      const x=42+i%2*457,y=114+Math.floor(i/2)*162
      button('trade-'+i,'',x,y,440,148)
      icon(c,id,x+70,y+74,88)
      text(amount+' × '+names[id],x+135,y+42,27)
      const ok=g.creative||(g.pack[cost]||0)>=n
      text('Give '+n+' × '+names[cost],x+135,y+82,23,ok?gold:pale)
      text(g.creative?'Free in Creative':(g.pack[cost]||0)+' in bag',x+135,y+114,21,ok?pale:'#ffb9ab')
    }
    text(message||'Choose an offer to trade. Find your new items in your bag.',46,638,23,message?gold:pale)
  }else if(page==='mixer'){
    button('audio',sound?'Sound on':'Sound off',580,30,275,60,sound,24)
    for(const [i,key] of ['effects','voices','nature'].entries()){
      const y=144+152*i
      text(['Building, movement and menus','Creatures and villagers','Weather and surroundings'][i],48,y,27)
      for(let n=0;n<=4;n++)button('volume-'+key+'-'+n*25,n?n*25+'%':'Off',44+n*181,y+30,168,76,mix[key]===n/4)
    }
    text('Turn toward a sound to find its source. Headphones help.',46,632,24,pale)
  }else if(page==='chest'){
    const contents=chestContents(g,g.openChest)
    const bag=inventoryIds(g.pack),stored=inventoryIds(contents)
    const pages=Math.max(1,Math.ceil(bag.length/16))
    const current=Math.min(g.chestPage,pages-1)
    const target=hover?.match(/^(put|take)-(\d+)$/)
    text(target?names[+target[2]]:'Select a stack to move it',263,63,24,gold,'left',780,320)
    button('amount',g.one?'Move one':'Move stack',615,30,248,60,true,24)
    for(const [j,items] of [stored,bag.slice(current*16,current*16+16)].entries()){
      const y=139+j*261
      text(j?'Bag   /   '+(current+1)+' of '+pages:'Stored   /   '+items.length+' of 16',46,y-17,23,pale)
      if(j&&pages>1){
        button('prev','‹  Previous',550,y-47,182,48,false,21)
        button('next','Next  ›',744,y-47,182,48,false,21)
      }
      for(let i=0;i<16;i++){
        const id=items[i],x=46+i%8*112,h=y+12+Math.floor(i/8)*98
        if(!id){box(x,h,105,90,'#0e2135',12);continue}
        button((j?'put-':'take-')+id,'',x,h,105,90)
        icon(c,id,x+48,h+43,72)
        const count=(j?g.pack:contents)[id]
        box(x+53,h+58,48,29,'#11213ade',8)
        text(count,x+78,h+73,19,white,'center',800,44)
      }
    }
    text(message||'Store blocks, food and supplies here. Tools and armor stay with you.',46,644,23,message?gold:pale)
  }else if(page==='worlds'){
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
    text('In Survival, build shelter and repel night creatures for shards.',50,629,24,pale)
  }else if(page==='help'){
    button('triggers',g.mineLeft?'Mine left  •  Place right':'Mine right  •  Place left',454,30,406,60,true,24)
    for(const [i,label] of ['Action','Quest controllers','Desktop'].entries())text(label,[54,332,666][i],137,24,gold)
    const rows=[
      ['Move / turn','Left / right stick','WASD / mouse or drag'],
      ['Mine / place or use',g.mineLeft?'Left / right trigger':'Right / left trigger','Left / right click'],
      ['Next / previous','Right / left grip','Wheel or 1–8'],
      ['Jump / swim up','A','Space'],
      ['Flight • Creative','B, then A / Y up / down','G, Space / Shift'],
      ['Open bag / menu','X','E / Esc  •  C Craft, T Gear'],
      ['Undo last edit','In the bag','Z'],
      ['Villages / camp','Bag → Villages','V / H'],
    ]
    for(const [i,row] of rows.entries()){
      const y=193+i*52
      if(i%2===0)box(38,y-24,904,48,base,9)
      row.forEach((s,j)=>text(s,[54,332,666][j],y,23,j===0?white:pale,'left',650,j===1?316:260))
    }
    text('Tap the gold button to swap triggers. Either one repels monsters.',50,614,23,gold)
    text('Use Place on a chest, wheat bed, workbench, kiln or bedroll.',50,651,22,pale)
  }else if(page==='pause'){
    button('atlas','Villages & caves',584,30,270,60)
    text(g.mode+'    /    '+g.broken+' mined    /    '+g.built+' placed    /    '+g.crafted+' crafted',46,130,24,pale)
    for(const [i,[id,label]] of [
      ['close','Resume'],['bag','Block bag'],['help','Controls'],['home','Home'],
      ['mixer',sound?'Sound settings':'Sound off • Settings'],['cycle',g.cycle?'Day cycle on':'Day cycle off'],
      ['light',g.daylight>.21?'Wait for night':g.creative?'Set day':'Rest at bedroll'],
      ['title',vr?'Save & exit VR':'Save & quit']
    ].entries())button(id,label,42+i%2*460,184+Math.floor(i/2)*108,436,87,!i,29)
    text(message||(storage.ok?'Saved automatically on this device':'Storage unavailable • edits are temporary'),46,642,24,message?gold:pale)
  }else{
    for(const [i,[key,label]] of [['bag','Blocks'],['kit','Gear'],['food','Food'],['craft','Craft'],['pause','Menu']].entries())
      button(key,label,268+i*121,30,114,60,page===key,23)
    if(page==='food'){
      const vest=g.armor===2?62:60
      box(40,116,900,105,'#10263b')
      text('Health   '+Math.ceil(g.hp)+' / 10',66,147,24,white)
      text('Food   '+Math.ceil(g.hunger)+' / 10',324,147,24,white)
      for(let i=0;i<10;i++){
        box(66+22*i,175,18,16,i<Math.ceil(g.hp)?'#ff7467':base,4)
        box(324+22*i,175,18,16,i<Math.ceil(g.hunger)?gold:base,4)
      }
      icon(c,vest,638,167,73)
      text(g.armor?names[vest]:'No armor',695,148,24,white)
      text(g.armor?g.armor*25+'% less monster damage':'Craft a vest at a bench',695,185,18,pale)
      for(const [i,id] of [58,57,59].entries()){
        const x=40+i*303
        button('eat-'+id,'',x,238,293,96)
        icon(c,id,x+51,286,76)
        text(names[id]+'   × '+(g.creative?'∞':g.pack[id]||0),x+101,268,23)
        text('Eat   +'+food[id]+' food',x+101,306,21,gold)
      }
      for(const [i,id] of [52,53,61,63,64].entries()){
        const x=40+i*182
        button('item-'+id,'',x,352,171,143,g.hand===id)
        icon(c,id,x+84,398,75)
        text(names[id],x+85,452,21,id===g.hand?navy:white,'center')
        text(g.creative?'Unlimited':(g.pack[id]||0)+' in bag',x+85,478,17,id===g.hand?navy:pale,'center')
      }
      icon(c,56,71,552,56)
      text('Grain   '+(g.pack[56]||0),110,552,24,pale)
      button('homestead','Farm recipes',317,519,295,65)
      button('close-play','Resume',633,519,303,65,true)
      text(message||'Use Place on golden wheat to harvest. Find apples by mining leaves.',44,635,22,message?gold:pale)
    }else if(page==='bag'){
      const id=hover?.startsWith('item-')?+hover.slice(5):g.hand
      const shelf=g.shelf||0
      for(const [i,label] of ['Terrain','Mines & picks','Wood & glass','Gems & devices'].entries())
        button('shelf-'+i,label,42+i*226,108,218,52,shelf===i,22)
      for(const [i,b] of shelves[shelf].entries()){
        let x=42+(i%10)*90,y=173+Math.floor(i/10)*90
        button('item-'+b,'',x,y,83,83,g.hand===b)
        if(!g.creative&&!g.pack[b])c.globalAlpha=.42
        icon(c,b,x+42,y+39,59)
        c.globalAlpha=1
        if(!g.creative)text(g.pack[b]||0,x+73,y+69,20,g.hand===b?navy:white,'right',850)
      }
      text(message||miningHint(id)||names[id]+(g.creative?'    /    Unlimited':'    /    '+(g.pack[id]||0)+' in bag'),46,461,22,gold,'left',730,885)
      button('undo','Undo',42,490,196,76)
      button('batch',g.batch?'Line ×5':'Single block',248,490,246,76,g.batch)
      if(g.creative)button('fly',g.flight?'Flight on':'Flight off',504,490,206,76,g.flight)
      else text('Health '+Math.ceil(g.hp)+'/10',606,528,23,pale,'center')
      button('close-play','Resume',720,490,214,76,true)
      button('atlas','Villages',42,590,196,64)
      button('go-6','Caverns',248,590,246,64)
      text(g.underground?'Use Menu → Home to leave':'Select a block for slot '+(g.slotIndex+1),522,622,22,pale)
    }else if(page==='kit'){
      const item=hover?.startsWith('item-')?+hover.slice(5):g.hand
      text(miningHint(item)||(isTool(item)?hints[item-40]:'Find iron and prism picks in Blocks → Mines & picks.'),44,127,24,gold)
      for(let i=0;i<16;i++){
        const id=(i+8)%16+32,x=40+(i%4)*227,y=161+Math.floor(i/4)*89
        const owned=g.hasGear(id)
        button('item-'+id,'',x,y,217,81,id===g.hand)
        if(!owned)c.globalAlpha=.51
        icon(c,id,x+39,y+41,60)
        text(names[id],x+78,y+29,21,id===g.hand?navy:white,'left',800,131)
        const uses=g.remaining(id)
        const info=g.creative?'Unlimited':!owned?'Craft first':isTool(id)&&isFinite(uses)?uses+' uses':'× '+g.pack[id]
        text(info,x+78,y+56,18,id===g.hand?navy:pale)
        c.globalAlpha=1
      }
      for(let i=0;i<4;i++){
        icon(c,i+48,64+i*225,554,43)
        text(names[i+48]+'  '+(g.pack[i+48]||0),96+i*225,554,21,pale)
      }
      if(!g.creative)button('heal','Use balm',42,594,244,62)
      button('rest','Sleep at bedroll',302,594,300,62)
      button('close-play','Resume',624,594,310,62,true)
      if(message){box(35,102,909,49,navy);text(message,44,127,24,gold)}
    }else{
      const tab=g.recipeTab||0
      for(const [i,name] of chapters.entries())
        button('tab-'+i,name,42+i%7*129,103+Math.floor(i/7)*55,122,48,tab===i,20)
      for(let j=0;j<8;j++){
        const i=tab*8+j,r=recipes[i]
        const [out,n,needs,station]=r,x=42+j%2*458,y=220+Math.floor(j/2)*99
        const can=g.afford(r)
        button('make-'+i,'',x,y,436,91)
        icon(c,out,x+46,y+45,61)
        text(n+' × '+names[out],x+87,y+28,23,white,'left',750,station?193:320)
        if(station)text(names[station],x+419,y+28,18,g.creative||g.nearby(station)?'#9df18d':'#ffbd75','right')
        const list=Object.entries(needs).map(([b,v])=>names[b]+' '+(g.creative?v:(g.pack[b]||0)+'/'+v)).join(' + ')
        text(list,x+87,y+63,21,can?'#a7ef74':'#fed6b4','left',650,332)
      }
      const tip=tab===4?'Harvest golden wheat for grain. Mine sapphire below 15 with a stone pick.':g.creative?'Creative • Select a recipe to preview its result. Materials are free.':
        'Green means ready. Stand within five blocks of the station shown.'
      const selected=hover?.startsWith('make-')?recipes[+hover.slice(5)]?.[0]:null
      const help=tab===13?'Recover all four gems from a cut block.':tab===12?'Iron cuts five in a row. Prism clears a 3 × 3 face of matching rock.':
        tab>=5?'Craft a forge and stonecutter in Devices. Use them within five blocks.':tip
      text(message||miningHint(selected)||help,44,646,22,message?gold:pale,'left',730,890)
    }
  }
}

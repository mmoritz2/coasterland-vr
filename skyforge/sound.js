// A small Web Audio foley instrument. Impact resonances, calls and wind all
// run on the audio clock, independent of display refresh or stereo rendering.
const rnd=(a,b)=>a+Math.random()*(b-a)
const clamp=x=>Math.max(0,Math.min(1,x))
export const surfaces={
  wood:[4,5,22,32,36,37,52,89,90,91,92,93,94,95,96],
  glass:[9,10,16,34,39,61,63,69,70,71,72,...Array.from({length:24},(_,i)=>97+i),124,125,127],
  metal:[18,20,38,66,67,68,73,74,75,76,77,78,79,80,121,122,123],grass:[1,7,15,19,23,24,53,54,55,64,126],
  loose:[2,6,13],snow:[11],water:[12]
}
export const surface=id=>Object.keys(surfaces).find(k=>surfaces[k].includes(id))||'rock'
const calls={
  cow:[119,178,102,.98,2.9],yak:[92,126,68,1.2,5],sheep:[325,465,311,.61,12],
  goat:[380,580,343,.43,14],camel:[168,91,137,.92,7],fox:[650,970,436,.22,8],
  boar:[165,123,86,.38,9],otter:[702,1150,879,.29,6],
  briar:[122,76,56,.57,13],stag:[101,219,95,1.6,4],growl:[148,87,53,.59,19],
  frost:[271,535,304,1.4,5],scarab:[315,112,76,.42,21],cinder:[71,100,40,1.25,8]
}

export const mixDefaults={effects:1,nature:.75,voices:1}

export function soundscape(){
  let ctx,master,out,air,water,rumble,room,filter,noise,enabled=false,playing=false
  let settings={...mixDefaults},world,voices=0,events=0,last=''
  let nextStep=0,nextCall=0,nextLocal=0,lastBed=0,lastWet=false,lastGround=false,nextChime=0
  const groups={},sources=new Map()
  let nextPan=0
  const set=(p,v,t=.06)=>p.setTargetAtTime(v,ctx.currentTime,t)
  function gain(target,level=1){
    const g=ctx.createGain()
    g.gain.value=level;g.connect(target);return g
  }
  function band(target,type,hz,q){
    const f=ctx.createBiquadFilter()
    f.type=type;f.frequency.value=hz;f.Q.value=q;f.connect(target)
    return f
  }
  function bed(freq,q,rate,pan){
    const p=ctx.createStereoPanner();p.pan.value=pan;p.connect(groups.nature)
    const volume=gain(p,0),shape=band(volume,'bandpass',freq,q)
    const src=ctx.createBufferSource()
    src.loop=true;src.buffer=noise;src.playbackRate.value=rate
    src.connect(shape);src.start(0,rnd(0,2))
    return {volume:volume.gain,freq:shape.frequency}
  }
  function build(){
    ctx=new AudioContext({latencyHint:'interactive'})
    const limit=ctx.createDynamicsCompressor()
    limit.threshold.value=-15;limit.knee.value=12;limit.ratio.value=6
    limit.attack.value=.004;limit.release.value=.19
    limit.connect(ctx.destination)
    master=gain(limit,0)
    filter=band(master,'lowpass',17000,.65)
    out=gain(filter,.88)
    // Short, staggered room reflections keep the dry positional cue intact.
    room=gain(filter,0)
    for(const [seconds,pan,level] of [[.049,-.64,.38],[.081,.62,.28],[.156,-.33,.21],[.263,.28,.12]]){
      const delay=ctx.createDelay(.4),p=ctx.createStereoPanner()
      p.pan.value=pan;delay.delayTime.value=seconds
      out.connect(delay);delay.connect(band(p,'lowpass',2600,.6));p.connect(gain(room,level))
    }
    for(const k of Object.keys(mixDefaults))groups[k]=gain(out,settings[k])
    noise=ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const data=noise.getChannelData(0)
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1
    air=bed(485,.75,.71,-.35);water=bed(2300,.75,.96,.41);rumble=bed(139,1.1,.48,.2)
  }
  function reset(){
    const a=ctx?.currentTime||0
    nextStep=lastBed=nextPan=0
    nextCall=a+rnd(.48,1.1);nextLocal=a+rnd(1.7,3.1);nextChime=a+rnd(4,8)
    lastGround=false;lastWet=false;lastJump=false;stepsAt=null
  }
  function mix(values){
    for(const k of Object.keys(mixDefaults))if(Number.isFinite(values?.[k])){
      settings[k]=clamp(values[k])
      if(ctx)set(groups[k].gain,settings[k])
    }
  }
  function sound(on){
    enabled=on
    if(!ctx&&on&&window.AudioContext)build()
    if(!ctx)return
    if(on){ctx.resume().catch(()=>{});reset()}
    set(master.gain,on?.84:0,.012)
  }
  function activity(on){
    playing=on
    if(!ctx)return
    if(!on){
      for(const b of [air,water,rumble])set(b.volume,0,.09)
      set(filter.frequency,17000)
    }else reset()
  }
  // Several partials share one spatial position. Ranges are in world metres.
  function position(s,now){
    const {p,where,volume,bus,filter}=s
    const a=world.pos,x=(where.x??where[0]+.5)-a.x,z=(where.z??where[2]+.5)-a.z
    const y=(where.y??where[1]+.5)-a.y
    const d=Math.hypot(x,z),yaw=world.facing??world.yaw
    const pan=(Math.cos(yaw)*x-Math.sin(yaw)*z)/Math.max(.72,d)*.80
    const rear=Math.max(0,Math.sin(yaw)*x+Math.cos(yaw)*z)/Math.max(.72,d)
    const level=volume/(1+.016*(d*d+y*y))
    const cutoff=17000/(1+rear*2.7+d*.042)
    if(now){
      p.pan.value=pan;bus.gain.value=level;filter.frequency.value=cutoff
    }else{
      set(p.pan,pan,.021);set(bus.gain,level,.03);set(filter.frequency,cutoff,.03)
    }
  }
  function source(group,where,volume){
    if(!where||!world)return gain(groups[group],volume)
    const p=ctx.createStereoPanner()
    p.connect(groups[group])
    const filter=band(p,'lowpass',16500,.56),bus=gain(filter)
    const s={p,filter,bus,where,volume}
    position(s,true)
    sources.set(bus,s)
    return bus
  }
  function release(bus){
    bus.disconnect()
    const s=sources.get(bus)
    if(s){s.filter.disconnect();s.p.disconnect();sources.delete(bus)}
  }
  function play(name,where,id,level=1){
    if(!ctx||!enabled||voices>76)return
    const animal=calls[name]||where?.kind!==undefined||['wing','wisp','merchant','greet','rattle'].includes(name)
    const ambient=['bird','cricket','gust','embers','bells','surf','drip','mill','flute'].includes(name)
    if((animal?settings.voices:ambient?settings.nature:settings.effects)===0)return
    const bus=source(animal?'voices':ambient?'nature':'effects',where,level)
    const clock=ctx.currentTime+.003
    const jitter=rnd(.93,1.07)
    let pending=0
    last=name;events++
    function voice(node,output,amp,len,delay,attack){
      const start=clock+delay,env=gain(bus,0)
      const peak=start+Math.min(len*.45,attack)
      env.gain.setValueAtTime(0,start);env.gain.linearRampToValueAtTime(amp,peak)
      if(calls[name]){
        const flutter=['sheep','goat','growl','boar','camel','scarab'].includes(name)
        // Sustain the vowel over the falling pitch. Short pulses give bleats a quaver.
        for(let i=1;i<=12;i++){
          const t=.34+i*.044
          const depth=flutter?.42:.1
          const gain=1-depth*(.5+.5*Math.cos(t*6.28*calls[name][4]*len))
          env.gain.linearRampToValueAtTime(amp*gain*(1.16-.82*t),start+t*len)
        }
      }else if(['gust','surf','dusk'].includes(name)){
        env.gain.linearRampToValueAtTime(amp*.4,start+len*.72)
      }
      env.gain.exponentialRampToValueAtTime(.00003,start+len)
      output.connect(env);voices++;pending++
      node.onended=()=>{
        node.disconnect();env.disconnect();voices--
        if(!--pending)release(bus)
      }
      node.start(start);node.stop(start+len+.007)
    }
    function tone(f,end,len,amp,delay=0,type='sine',attack=.004){
      const o=ctx.createOscillator(),start=clock+delay
      o.type=type;o.frequency.setValueAtTime(f,start)
      o.frequency.exponentialRampToValueAtTime(end,start+len*.85)
      voice(o,o,amp,len,delay,attack)
    }
    function dust(hz,end,len,amp,delay=0,q=.85,attack=.004){
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),start=clock+delay
      f.type='bandpass';f.Q.value=q
      f.frequency.setValueAtTime(hz*jitter,start)
      f.frequency.exponentialRampToValueAtTime(end,start+len)
      src.buffer=noise;src.loop=true;src.playbackRate.value=rnd(.84,1.16)
      src.loopStart=rnd(0,.7);src.loopEnd=2.7
      src.connect(f);voice(src,f,amp,len,delay,attack)
    }
    function bell(f,amp,len,delay=0){
      for(const [ratio,level,decay] of [[1,1,1],[2.01,.46,.61],[2.98,.18,.34],[4.19,.095,.31]])
        tone(f*ratio,f*ratio*.998,len*decay,amp*level,delay,'sine',.009)
    }
    function impact(material,weight){
      const a=weight*jitter,step=name==='step',breaks=name==='mine'
      const root={wood:176,rock:118,glass:335,metal:255,grass:105,loose:88,snow:132,water:73}[material]*jitter
      tone(root*1.52,root*.43,step?.13:.21,.21*a,0,'sine',.003)
      if(material==='glass'||material==='metal'){
        bell((material==='glass'?1060:673)*jitter,.118*a,.68)
        dust(5500,780,.17,.32*a)
        if(breaks)for(let i=0;i<5;i++)tone(rnd(1450,3190),rnd(960,2010),.18,.05*a,rnd(.03,.22))
      }else if(material==='wood'){
        dust(940,240,.19,.49*a)
        tone(507*jitter,336*jitter,.12,.116*a,.009,'triangle')
        tone(246*jitter,169,.15,.094*a,.041)
        dust(2300,580,.11,.24*a,.057)
      }else if(material==='water'){
        dust(3450,230,.58,.63*a,.008,.6,.039)
        for(let i=0;i<7;i++)tone(rnd(180,550),rnd(555,1130),.111,.047*a,rnd(.02,.26))
      }else if(material==='rock'){
        dust(1250,207,.23,.72*a);dust(4900,990,.11,.41*a)
        tone(876*jitter,701,.084,.065*a)
        tone(416*jitter,294,.11,.069*a,.024)
      }else{
        const hz=material==='snow'?3300:material==='grass'?2080:1210
        dust(560,127,.2,.66*a)
        dust(hz*.56,hz*1.79,.24,.32*a,.016,.68,.047)
        for(let i=0;i<5;i++)dust(hz*rnd(.76,1.75),hz*.64,rnd(.027,.088),.22*a,rnd(.02,.123))
      }
      if(breaks)for(let i=0;i<5;i++){
        const d=.035+i*.043+rnd(0,.027)
        dust(root*rnd(5,19),root*2,.093,.31*a*(1-i*.15),d)
        tone(root*(2+i*.4),root,.059,.055*a,d)
      }
    }
    if(['step','place','chip','mine','land','splash'].includes(name)){
      impact(surface(id),{step:.41,place:.89,chip:.66,mine:1.16,land:.72,splash:.98}[name])
    }else if(calls[name]){
      const [start,high,end,len,wobble]=calls[name]
      const pitch=jitter*rnd(.91,1.06)
      const voiceTime=clock+.003
      const contour=Array.from({length:27},(_,k)=>{
        const t=k/26,f=t<.4?start+(high-start)*t/.4:high+(end-high)*(t-.4)/.6
        return pitch*f*(1+.042*Math.sin(wobble*t*len*6.28)+rnd(-.009,.009))
      })
      const vowels={
        cow:[.98,.88,.46,.07,.12],yak:[1,.76,.42,.38,.11],
        sheep:[.67,1,.48,.35,.17],goat:[.75,.63,.47,.28,.27],
        frost:[1,.32,.135,.066,.025],fox:[.66,.35,.16,.071,.025],
        otter:[.63,.13,.06,.03,.01]
      }
      // A voiced call with linked harmonics, pitch bends and breath.
      for(let j=1;j<=5;j++){
        const o=ctx.createOscillator()
        contour.forEach((hz,k)=>o.frequency.linearRampToValueAtTime(hz*j,voiceTime+len*k/26))
        voice(o,o,.112*(vowels[name]?.[j-1]??1/j**.98),len,.003,len*.25)
      }
      dust(380,990,len,.153,0,1.9,len*.21)
      if(name==='frost')dust(1880,462,len,.138,0,3,.16)
      if(name==='scarab')for(let j=0;j<5;j++)dust(5400,1031,.077,.46,j*.051)
      if(name==='cinder')tone(69,31,1.33,.17,.14,'triangle',.07)
      if(['briar','growl','cinder','boar'].includes(name))dust(220,83,len,.92,0,1,len*.18)
    }else if(name==='tick'){
      tone(678,470,.069,.066);dust(2500,840,.047,.12)
    }else if(name==='craft'||name==='trade'||name==='arrival'||name==='start'){
      const notes={craft:[440,659,880],trade:[588,740,1175],start:[294,440,587,740],arrival:[392,494,659,784]}[name]
      notes.forEach((f,i)=>bell(f,.077,1.07,.087*i))
      dust(1000,4000,.61,.077,0,1,.16)
    }else if(name==='chest'||name==='open'){
      dust(560,155,.34,.5);tone(179,425,.4,.092,.013,'triangle',.053)
      for(let j=0;j<6;j++)dust(460+j*100,340,.066,.26,.03+j*.031,2.2)
      bell(1120,.045,.32,.204)
    }else if(name==='eat'){
      for(let i=0;i<3;i++){dust(2800,350,.14,.54,i*.137);tone(182,95,.135,.11,i*.137)}
    }else if(name==='hurt'||name==='jump'){
      const hurt=name==='hurt'
      dust(hurt?986:402,hurt?143:1300,.32,hurt?.48:.18)
      tone(hurt?168:104,hurt?45:197,.23,hurt?.23:.055,0,'triangle')
    }else if(name==='pulse'||name==='banish'){
      tone(675,103,.29,.134);tone(1320,411,.22,.053,.019)
      dust(745,4610,.31,.21,0,.7,.09)
      if(name==='banish')for(let i=0;i<4;i++)bell(587*Math.pow(1.26,i),.056,.9,.058*i)
    }else if(name==='dusk'){
      for(const f of [82,123,165,249])tone(f*1.34,f,2.9,.067,0,'triangle',.46)
      dust(470,95,2.4,.43,0,1,.5)
    }else if(name==='wing'||name==='rattle'){
      for(let i=0;i<7;i++){
        dust(name==='wing'?804:5500,310,.173,.39,i*.094)
        tone(217,89,.12,.039,i*.094)
      }
    }else if(name==='merchant'||name==='greet'){
      for(const j of [0,1]){
        tone(313+j*64,542-j*203,.19,.079,j*.155,'triangle',.027)
        tone(626+j*128,1084-j*406,.19,.03,j*.155,'sine',.03)
      }
    }else if(name==='bird'||name==='cricket'){
      const insect=name==='cricket',f=(insect?3030:1690)*jitter
      for(let i=0;i<(insect?5:3);i++){
        const start=f*(insect?1:1+i*.16)
        tone(start,start*(insect?1.056:i===1?.8:1.42),insect?.083:.22,insect?.014:.039,i*(insect?.108:.178),'sine',.022)
      }
    }else if(name==='bells'||name==='flute'||name==='wisp'){
      const f=name==='bells'?392:name==='wisp'?784:523
      bell(f,.062,2.7);bell(f*1.5,.043,2.25,.46);bell(f*1.26,.04,1.9,1.1)
    }else if(name==='drip'){
      tone(744*jitter,1478,.138,.071);dust(1467,300,.17,.217)
    }else if(name==='embers'){
      for(let i=0;i<6;i++)dust(rnd(430,2900),212,.19,.29,rnd(0,1.75))
    }else if(name==='gust'||name==='surf'){
      dust(name==='gust'?460:1530,235,3.8,.2,0,1.6,1.35)
      dust(237,837,3.1,.09,.7,.8,1.02)
    }else if(name==='mill'){
      tone(131*jitter,209,.56,.045,0,'triangle',.19);dust(490,134,.55,.27,0,1,.14)
    }
    if(!pending)release(bus)
  }
  let stepsAt=null,alt=1,lastJump=false
  function ambience(t,walking,g){
    world=g
    if(!enabled||!ctx||!playing)return
    const a=ctx.currentTime,p=g.pos,w=g.land,wet=g.water
    if(a>=nextPan){
      for(const source of sources.values())position(source,false)
      nextPan=a+.032
    }
    const moving=walking&&!g.flight&&(g.grounded||wet)
    if(!stepsAt||Math.hypot(stepsAt.x-p.x,stepsAt.z-p.z)>5)stepsAt={...p}
    if(moving&&a>=nextStep&&Math.hypot(stepsAt.x-p.x,stepsAt.z-p.z)>.78){
      nextStep=a+(wet?.54:.19);alt=-alt
      const ground=wet?12:g.sample(-.08)
      const yaw=g.facing??g.yaw
      play('step',{x:p.x+Math.cos(yaw)*alt*.17,z:p.z-Math.sin(yaw)*alt*.17,y:p.y},ground)
      stepsAt={...p}
    }
    if(wet!==lastWet)play('splash',null,12)
    if(!wet&&!g.flight&&!lastGround&&g.grounded&&lastJump)play('land',null,g.sample(-.08))
    if(!g.flight&&!wet&&g.vy>3&&lastGround)play('jump')
    lastWet=wet;lastGround=g.grounded;lastJump=g.vy<-4.2
    for(const m of g.night.mobs||[]){
      if(Math.hypot(m.x-p.x,m.z-p.z)>10)continue
      if(m.stride>=(m.nextSound||2.2)){
        m.nextSound=m.stride+([3,6,5,3,4,6,5][m.kind])
        if(m.kind===1||m.kind===5)continue
        if(m.kind===4)play('rattle',m,0,.22)
        else play(m.kind===6?'land':'step',m,w.at(Math.floor(m.x),Math.floor(m.y-.06),Math.floor(m.z)),m.kind===6?.93:.54)
      }
    }
    if(a<lastBed)return
    lastBed=a+.15
    const region=g.region||0,under=g.under
    const ceiling=w.height(Math.floor(p.x),Math.floor(p.z))-p.y
    const cave=ceiling>3&&p.y<23
    const wind=(.86+.2*Math.cos(a*.65)+.1*Math.sin(a*1.27))
    const mix=[.047,.081,.086,.047,.074,.06][region]*wind
    const near=g.village
    let splash=wet?1:0
    if(!cave&&p.y<33)for(const i of [-6,-3,0,3,6])for(const k of [-6,-3,0,3,6]){
      const x=Math.floor(p.x)+i,z=Math.floor(p.z)+k,h=w.height(x,z)
      if(h>=0&&h<22&&w.at(x,22,z)===12)splash=Math.max(splash,1-Math.hypot(i,k,22-p.y)/12)
    }
    set(room.gain,cave?.76:ceiling>1?.31:.089,.28)
    set(filter.frequency,under?510:cave?6100:17500,.11)
    set(air.freq,[795,587,381,1140,360,1280][region]*wind,.47)
    set(air.volume,cave?.008:mix,.52)
    set(rumble.volume,under?.184:cave?.136:region===4?.114:.032,.41)
    set(water.volume,splash*.113+(region===5&&!cave?.032:0),.35)
    const side=()=>({x:p.x+rnd(-6,6),y:p.y+1,z:p.z+rnd(-5,5)})
    if(!under&&a>=nextCall){
      nextCall=a+rnd(4.8,10)
      play(cave?'drip':g.night.active?'cricket':['bird','gust','gust','bird','embers','surf'][region],side())
    }
    if(!under&&!cave&&a>=nextLocal){
      nextLocal=a+rnd(5,9)
      const living=g.people?.filter(m=>m.animal&&Math.hypot(m.x-p.x,m.z-p.z)<12)||[]
      if(living.length){
        const animal=living[Math.floor(Math.random()*living.length)]
        play(animal.animal,animal,0,.68)
      }else if(Math.hypot(p.x+8,p.z+18)<14)play('mill',[-8,32,-18])
      else if(region===3||region===1)play('flute',side(),0,.51)
    }
    if(near&&!under&&!cave&&a>=nextChime){
      nextChime=a+rnd(28,47)
      play('bells',[near.x,near.y+3,near.z])
    }
  }
  return {ambience,sound,play,activity,mix,reset,
    stats:()=>({enabled,playing,state:ctx?.state,events,last,voices,levels:{...settings}})}
}

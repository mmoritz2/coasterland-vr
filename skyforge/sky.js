import {regionAt,regions} from './regions.js'
import * as T from '../assets/three.module.min.js'

// World-space sky shared by both eyes. Project the sun and moon onto their
// own tangent planes so the squares keep their shape as the player turns.
export const skies={
  light:{value:1},horizon:{value:new T.Color(0xb6dbfe)},twilight:{value:0},
  sun:{value:new T.Vector3()},moon:{value:new T.Vector3()}
}
const skyCode=`
uniform float light,twilight;
uniform vec3 horizon,sun,moon;
float noiseCell(vec2 p){
  vec3 a=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));
  a+=dot(a,a.yzx+33.33);
  return fract((a.x+a.y)*a.z);
}
vec3 skyColor(vec3 d){
  vec3 noon=vec3(.046,.223,.828);
  vec3 top=mix(vec3(.004,.008,.044),noon,light);
  float height=smoothstep(-.05,.72,d.y);
  vec3 sky=mix(horizon,top,sqrt(height));
  if(light<.98 && d.y>.025){
    vec2 grid=165.*d.xz/(1.+d.y);
    float h=noiseCell(floor(grid));
    vec2 offset=abs(fract(grid)-.5);
    float star=step(.974,h)*(1.-smoothstep(.05,.17,max(offset.x,offset.y)));
    sky+=vec3(.76,.88,1.)*star*smoothstep(.025,.26,d.y)*(1.-light);
  }
  bool day=light>.5;
  vec3 body=day?sun:moon;
  float facing=dot(body,d);
  float warmth=twilight*pow(max(0.,dot(sun,d)),4.);
  sky=mix(sky,vec3(1.,.33,.092),warmth*.65*(1.-height));
  if(facing>.82){
    vec3 right=normalize(cross(body,vec3(0.,1.,0.)));
    vec2 q=vec2(dot(d,right),dot(d,cross(right,body)))/facing;
    float edge=max(abs(q.x),abs(q.y));
    vec3 glow=day?vec3(1.,.77,.31):vec3(.17,.31,.68);
    sky+=glow*(day?1.:.48)*(.095*exp(-10.*dot(q,q))+.23*exp(-73.*dot(q,q)));
    sky+=glow*(step(edge,.097)*.12+step(edge,.076)*.22);
    if(edge<.061){
      vec2 block=floor((q/.061+1.)*6.);
      float rock=noiseCell(floor(block*.57));
      vec3 ice=mix(vec3(.48,.68,.92),vec3(.85,.97,1.),step(.21,rock));
      sky=day?mix(vec3(1.,1.,.87),vec3(1.,.78,.29),twilight):ice;
    }
  }
  return mix(horizon,sky,smoothstep(.005,.117,d.y));
}`

// Shallow rows of cloud blocks share a single draw call. Wrap them well
// outside the visible range so each bank moves continuously while flying.
function cloudBanks(scene){
  const uniforms={...skies,drift:{value:0},origin:{value:new T.Vector3()}}
  const material=new T.ShaderMaterial({
    uniforms,
    vertexShader:`
      uniform float drift,light,twilight;
      uniform vec3 origin,horizon;
      varying vec3 cloudColor;
      void main(){
        vec3 center=instanceMatrix[3].xyz;
        vec3 offset=mat3(instanceMatrix)*position;
        center.xz=mod(center.xz+vec2(drift,0.)-origin.xz+256.,512.)-256.;
        vec3 v=center+offset;
        v.y+=max(22.,78.-origin.y);
        float shade=.90+.07*normal.x+.105*normal.y+.085*normal.z;
        vec3 base=mix(vec3(.035,.063,.14),vec3(1.,1.,1.),light);
        base=mix(base,vec3(.98,.48,.38),twilight*.7);
        cloudColor=mix(base*shade,horizon,smoothstep(110.,233.,length(v.xz)));
        gl_Position=projectionMatrix*viewMatrix*vec4(origin+v,1.);
      }`,
    fragmentShader:`
      varying vec3 cloudColor;
      void main(){
        gl_FragColor=vec4(cloudColor,1.);
        #include <colorspace_fragment>
      }`
  })
  const pieces=new T.InstancedMesh(new T.BoxGeometry(),material,256)
  const m=new T.Object3D()
  let n=0
  for(let i=0;i<52;i++){
    const x=(i*139%512)-256,z=(i*83%512)-256
    const scale=1+i%3*.4
    for(let j=-1;j<=1;j++){
      const w=(j===0?25:10+((i+3)*(j+4))%11)*scale
      m.scale.set(w,3.6,7*scale)
      m.position.set(x+j*(i%9-4)*scale,(i%3)*4,z+j*7*scale)
      m.updateMatrix();pieces.setMatrixAt(n++,m.matrix)
    }
  }
  pieces.count=n;pieces.frustumCulled=false;pieces.renderOrder=2
  scene.add(pieces)
  return (p,t)=>{
    uniforms.origin.value.copy(p)
    uniforms.drift.value=76+t*.86
  }
}
export function atmosphere(scene){
  const fog=scene.fog=new T.Fog(0xb2cede,25,75)
  const day=new T.Color(0xb6dfff),night=new T.Color(0x2c3864),dusk=new T.Color(0xffac78)
  const dome=new T.Mesh(new T.SphereGeometry(298,32,16),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:skies,
    vertexShader:`varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
    ${skyCode}
    void main(){
      gl_FragColor=vec4(skyColor(normalize(v)),1.);
      #include <colorspace_fragment>
    }`
  }))
  dome.renderOrder=1;dome.frustumCulled=false
  scene.add(dome)
  const clouds=cloudBanks(scene)
  const regionColor=new T.Color(),skyColor=new T.Color()
  return (p,t,light,vr,under,phase,preview,underground)=>{
    dome.position.copy(p)
    const twilight=4*light*(1-light)
    fog.color.copy(night).lerp(day,light*light).lerp(dusk,.72*twilight)
    regionColor.lerp(skyColor.setHex(regions[regionAt(p.x,p.z)].sky),.05)
    fog.color.lerp(regionColor,.38*light*light)
    if(underground)fog.color.set(0x211937)
    if(under)fog.color.set(0x105590)
    const a=(phase-120)*Math.PI/240
    const altitude=preview?(light>.5?.335:-.335):.76*Math.cos(a)+.10
    const path=preview?0:Math.sin(a)
    skies.sun.value.set(-.17+path*1.4,altitude,-1).normalize()
    skies.moon.value.set(-.17-path*1.2,-altitude,-1).normalize()
    skies.horizon.value.copy(fog.color)
    skies.light.value=light
    skies.twilight.value=twilight
    fog.near=under?.45:underground?9:vr?18:28
    fog.far=under?10:underground?39:vr?46:74
    clouds(p,t)
  }
}

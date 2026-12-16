import {regionAt,regions} from './regions.js'
import * as T from '../assets/three.module.min.js'

// Panorama directions are world-space, independent of either eye's position.
const load=name=>{
  const map=new T.TextureLoader().load(new URL('../assets/'+name,import.meta.url).href)
  map.colorSpace=T.SRGBColorSpace
  map.wrapS=T.RepeatWrapping
  return map
}
export const skies={
  noon:{value:load('alps.jpg')},midnight:{value:load('moonsky.webp')},
  light:{value:1},horizon:{value:new T.Color(0xa9cfe4)},twilight:{value:0},
}
export const atmosphereCode=`
uniform sampler2D noon,midnight;
uniform float light,twilight;
uniform vec3 horizon;
vec3 skyColor(vec3 d){
  float u=atan(d.x,-d.z)*.159155;
  float v=asin(clamp(d.y,-1.,1.))*.31831+.5;
  vec3 a=texture2D(noon,vec2(.495+u,v+.046*(1.-abs(d.y)))).rgb;
  vec3 b=texture2D(midnight,vec2(.696+u,v+.083*(1.-abs(d.y)))).rgb;
  vec3 c=mix(b*.91,a*vec3(1.02,1.06,1.1),light);
  float sun=pow(max(0.,dot(d,normalize(vec3(.35,.2,-1.)))),9.);
  c=mix(c,vec3(.91,.255,.09)*(.38+sun)+c*.52,twilight*(1.-smoothstep(.03,.58,d.y)));
  return mix(horizon,c,smoothstep(.005,.24,d.y));
}`
export function atmosphere(scene){
  const fog=scene.fog=new T.Fog(0xb2cede,25,75)
  const day=new T.Color(0xb9d8ec),night=new T.Color(0x283054),dusk=new T.Color(0xf9a275)
  const dome=new T.Mesh(new T.SphereGeometry(220,36,20),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,uniforms:skies,
    vertexShader:`varying vec3 v;
    void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec3 v;
    ${atmosphereCode}
    void main(){
      gl_FragColor=vec4(skyColor(normalize(v)),1.);
      #include <colorspace_fragment>
    }`
  }))
  dome.renderOrder=1;dome.frustumCulled=false
  scene.add(dome)
  const regionColor=new T.Color(),skyColor=new T.Color()
  return (p,t,light,vr,under)=>{
    dome.position.copy(p)
    const twilight=4*light*(1-light)
    fog.color.copy(night).lerp(day,light*light).lerp(dusk,.53*twilight)
    regionColor.lerp(skyColor.setHex(regions[regionAt(p.x,p.z)].sky),.05)
    fog.color.lerp(regionColor,.52*light*light)
    if(under)fog.color.set(0x16697c)
    skies.horizon.value.copy(fog.color)
    skies.light.value=light
    skies.twilight.value=twilight
    fog.near=under?.45:vr?16:24
    fog.far=under?10:vr?46:74
  }
}

import * as T from '../assets/three.module.min.js'
import {skies,atmosphereCode} from './sky.js'
import {blocks,C,H} from './land.js'

// A rolling terrain map serves both sun occlusion and water reflections.
// Updating one chunk costs 256 texels. No second scene render per eye.
const data=new Uint8Array(256*256*4)
const heights=new T.DataTexture(data,256,256)
heights.wrapS=heights.wrapT=T.RepeatWrapping
heights.magFilter=heights.minFilter=T.NearestFilter
const palette=blocks.map(([name,hex])=>new T.Color(hex).multiplyScalar(255))
export function recordSurface(chunk){
  for(let i=0;i<C*C;i++){
    const x=(chunk.cx*C+i%C)&255,z=(chunk.cz*C+(i>>4))&255
    const h=chunk.top[i],b=chunk.data[i*H+h],j=(x+256*z)*4
    const c=palette[b]
    data[j]=c.r;data[j+1]=c.g;data[j+2]=c.b;data[j+3]=h+1
  }
  heights.needsUpdate=true
}
const uniforms={...skies,terrainHeights:{value:heights},elapsed:{value:0},
  lamp:{value:new T.Vector4()},sunPath:{value:0}}
export function updateLight(t,p,lit,day){
  uniforms.elapsed.value=t
  uniforms.lamp.value.set(p.x,p.y+1.47,p.z,lit?1:0)
  uniforms.sunPath.value=Math.min(1,Math.max(-1,(day-120)/145))
}
export function shadeLand(shader){
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader=`
    uniform float elapsed,light,twilight,sunPath;
    uniform vec4 lamp;
    uniform sampler2D terrainHeights;
    attribute float glow;
    float wall(vec2 p){return texture2D(terrainHeights,p/256.).a*255.;}
  `+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 coord=vec2(uv.x*8.,(1.-uv.y)*8.);
    float texel=floor(coord.x)+8.*floor(coord.y);
    if((texel>=34.&&texel<40.)||(texel>=51.&&texel<=53.)){
      float breeze=sin(position.x*1.2+elapsed*2.)*.034+sin(position.z*1.8+elapsed*3.4)*.023;
      transformed.x+=(1.-fract(coord.y))*breeze;
    }
    vec3 v=position;
    vec2 tilt=vec2(-.87+sunPath*1.7,.56);
    float shade=0.;
    if(light>.02){
      for(int i=0;i<7;i++){
        float dist=1.+float(i)*1.67;
        float blockY=wall(v.xz+tilt*dist);
        shade=max(shade,smoothstep(.05,1.65,blockY-v.y-dist*(.91-.43*abs(sunPath))));
      }
    }
    vec3 direct=mix(vec3(.112,.159,.32),vec3(1.22,1.1,.93),light);
    direct*=mix(vec3(1.),vec3(1.24,.69,.52),twilight);
    direct*=mix(vec3(1.),vec3(.32,.41,.58),shade*light);
    vec3 delta=v-lamp.xyz;
    float carried=lamp.w*max(0.,1.-dot(delta,delta)*.019);
    float emission=float(texel==10.||texel==41.||texel==42.||texel==43.||texel==47.||texel==55.);
    vec3 fire=vec3(1.58,.82,.29)*glow*(.96+.04*sin(elapsed*7.));
    vec3 guide=vec3(1.64,.99,.45)*carried*carried;
    vColor.rgb=vColor.rgb*(direct+guide)+fire+vec3(1.05,.78,.5)*emission;
  `)
}

export function shadeWater(shader){
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec3 riverPos; uniform float elapsed;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    riverPos=position;
    transformed.y+=.02*sin(elapsed*1.6+position.z*1.5+position.x*.5);
  `)
  shader.fragmentShader=`
    ${atmosphereCode}
    varying vec3 riverPos;
    uniform sampler2D terrainHeights;
    uniform float elapsed;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=riverPos.xz;
    float time=elapsed;
    float a=sin(p.x*3.+p.y*1.13+time);
    float b=cos(p.y*5.27-p.x*2.98-time*1.23+a);
    float r=sin(p.x*8.25+p.y*11.-time*2.1+b*1.8);
    vec3 normal=normalize(vec3(a*.025+r*.021,1.,b*.043+r*.028));
    vec3 viewDir=normalize(riverPos-cameraPosition);
    vec3 reflected=reflect(viewDir,normal);
    vec3 sky=skyColor(reflected);
    float depth=max(.0,riverPos.y-texture2D(terrainHeights,p/256.).a*255.);
    for(int i=1;i<=11;i++){
      float d=float(i)*(1.+.14*float(i));
      vec4 bank=texture2D(terrainHeights,(p+reflected.xz*d)/256.);
      if(bank.a*255.>riverPos.y+reflected.y*d){
        sky=mix(bank.rgb*(.23+light*.48),sky,.08+d*.015);
        break;
      }
    }
    float fresnel=.15+.67*pow(1.-abs(dot(viewDir,normal)),3.);
    vec3 base=mix(vec3(.031,.42,.38),vec3(.007,.223,.28),smoothstep(.1,4.,depth));
    float glint=pow(max(0.,dot(normalize(vec3(.37,.52,-1.)),reflected)),200.);
    float froth=1.-smoothstep(.0,.15,abs(sin(17.*p.y+4.*a+2.*b+r)));
    diffuseColor.rgb=mix(base*(.16+.84*light),sky,fresnel)
      +glint*vec3(1.25,1.13,.98)*(.12+light)
      +vec3(.48,.58,.55)*froth*(1.-smoothstep(.67,1.3,depth))*(light+.22);
    diffuseColor.a=.67+.28*fresnel;
  `)
}

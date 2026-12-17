import * as T from '../assets/three.module.min.js'
import {skies} from './sky.js'
import {C,H} from './land.js'

// One terrain-height texel per column drives sunlight and shallows.
const data=new Uint8Array(256*256)
const heights=new T.DataTexture(data,256,256,T.RedFormat)
heights.wrapS=heights.wrapT=T.RepeatWrapping
heights.magFilter=heights.minFilter=T.NearestFilter
export function recordSurface(chunk){
  for(let i=0;i<C*C;i++){
    const x=(chunk.cx*C+i%C)&255,z=(chunk.cz*C+(i>>4))&255
    data[x+256*z]=chunk.top[i]+1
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
    attribute vec3 glow;
    float wall(vec2 p){return texture2D(terrainHeights,p/256.).r*255.;}
  `+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    vec2 coord=vec2(uv.x*8.,(1.-uv.y)*16.);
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
    vec3 direct=mix(vec3(.132,.188,.37),vec3(1.04,1.035,1.02),light);
    direct*=mix(vec3(1.),vec3(1.24,.69,.52),twilight);
    direct*=mix(vec3(1.),vec3(.51,.61,.78),shade*light);
    vec3 delta=v-lamp.xyz;
    float carried=lamp.w*max(0.,1.-dot(delta,delta)*.019);
    float emission=float(texel==10.||texel==41.||texel==42.||texel==43.||texel==47.||texel==55.);
    float depth=1.-smoothstep(14.,23.,v.y);
    direct=mix(direct,vec3(.45,.53,.79),depth);
    emission=max(emission,float((texel>=96.&&texel<=103.)||texel==120.||(texel>=123.&&texel<=126.)));
    vec3 fire=glow*(1.19-.98*light*(1.-depth)+.021*sin(elapsed*7.));
    vec3 guide=vec3(1.64,.99,.45)*carried*carried;
    vec3 lit=mix(vec3(1.18,1.09,1.02),vec3(1.2),step(96.,texel));
    vColor.rgb=mix(vColor.rgb*(direct+guide)+fire,lit,emission);
  `)
}

export function shadeWater(shader){
  Object.assign(shader.uniforms,uniforms)
  shader.vertexShader='varying vec3 riverPos;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    riverPos=position;
  `)
  shader.fragmentShader=`
    varying vec3 riverPos;
    uniform sampler2D terrainHeights;
    uniform float elapsed,light,twilight;
    uniform vec3 horizon;
  `+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec2 p=riverPos.xz;
    vec2 pixel=(floor(p*16.)+.5)/16.;
    float depth=max(.0,riverPos.y-texture2D(terrainHeights,p/256.).r*255.);
    float frame=floor(elapsed*7.)/7.;
    float a=sin(4.*pixel.x+1.3*pixel.y+frame*.82);
    float b=sin(10.*pixel.y+2.7*a-frame);
    float c=cos(21.*pixel.y+3.9*pixel.x+a+frame*.83);
    float edge=1.-smoothstep(.4,2.4,depth);
    float gleam=step(1.59,b+c)*step(-.42,a);
    vec3 aqua=mix(vec3(.025,.162,.581),vec3(.035,.501,.697),edge);
    float face=abs(normalize(riverPos-cameraPosition).y);
    float fresnel=.09+.38*pow(1.-face,3.);
    vec3 base=aqua*(.875+.095*floor(a+b+1.))*(.21+.79*light);
    base+=vec3(.18,.29,.31)*gleam*(.31+.69*light);
    diffuseColor.rgb=mix(base,horizon,fresnel);
    diffuseColor.a=.68+.13*gleam+.12*fresnel;
  `)
}

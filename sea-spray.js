import * as T from './assets/three.module.min.js'
import { mesh } from './models.js'

// Each emitter is fixed to the sea. Billboards share a single indexed
// quad. The GPU integrates the launch velocity and gravity per droplet.
export function seaSpray(root, key, tracks) {
  const outlets = []
  function bank(x, z, span, spread = 12) {
    for (let i = 0; i < span; i++)
      for (const side of [-1, 1]) {
        outlets.push([x + side * spread, z - i * 18, side])
      }
  }
  if (key === 'kraken') bank(0, 65, 8, 17)
  else if (key === 'blackout') bank(0, 6, 3, 10)
  else
    for (const track of tracks) {
      const start = track.frame(track.valley).p
      if (track.first) bank(start.x, start.z + 50, 39)
      else bank(start.x, start.z + 66, 6)
      const next = track.frame(track.apexExit).p
      bank(next.x, next.z - 4, 6)
      if (track.exit > track.second) {
        const final = track.frame(track.exit).p
        bank(final.x, final.z + 4, 5)
      }
    }
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  const nozzles = [],
    seeds = []
  let seed = 1039
  function rand() {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
  for (const [x, z, side] of outlets) {
    for (let j = 0; j < 116; j++) {
      nozzles.push(x, z, side)
      seeds.push(rand(), rand(), rand(), rand())
    }
  }
  geo.setAttribute('outlet', new T.InstancedBufferAttribute(new Float32Array(nozzles), 3))
  geo.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 4))
  geo.instanceCount = nozzles.length / 3
  const time = { value: 0 },
    opacity = { value: 1 }
  const drops = mesh(
    root,
    geo,
    new T.ShaderMaterial({
      uniforms: { time, opacity },
      transparent: true,
      depthWrite: false,
      vertexShader: `attribute vec3 outlet;
      attribute vec4 seed;
      varying vec2 local;
      varying float lightness,alpha;
      uniform float time,opacity;
      void main(){
        float lift=17.+6.8*seed.y+1.4*sin(outlet.y*.03);
        float period=lift/4.905;
        float phase=fract(time/period+seed.x);
        float t=phase*period;
        vec3 p=vec3(outlet.x,0.,outlet.y);
        float mist=step(.59,seed.w);
        p.y+=t*(lift-4.905*t);
        p.x+=outlet.z*t*(.28+seed.z*2.4)+.6*t*sin(seed.x*32.);
        p.z+=t*(3.+seed.w*1.83+1.3*sin(seed.z*53.));
        vec4 view=modelViewMatrix*vec4(p,1.);
        float d=length(view.xyz);
        float fade=1.-smoothstep(100.,275.,d);
        float size=mix(.074+seed.y*.19,1.34+seed.y*2.32,mist);
        size*=.45+1.1*sin(phase*3.14159);
        local=uv*2.-1.;
        lightness=.45+.45*seed.y+.1*phase;
        alpha=opacity*fade*mix(.9,.235,mist);
        view.xy+=position.xy*size*vec2(1.,1.+(1.-mist)*abs(.5-phase)*6.);
        gl_Position=projectionMatrix*view;
      }`,
      fragmentShader: `varying vec2 local;
      varying float lightness,alpha;
      void main(){
        float s=1.-smoothstep(.02,1.,dot(local,local));
        gl_FragColor=vec4(vec3(.54,.85,1.)*lightness,alpha*s);
        #include <colorspace_fragment>
      }`,
    }),
  )
  drops.frustumCulled = false
  return (p, t, comfort) => {
    drops.visible = p.y < 310 && outlets.some(([x, z]) => Math.abs(z - p.z) < 320 && Math.abs(x - p.x) < 305)
    if (!drops.visible) return
    time.value = t
    opacity.value = comfort ? 0.5 : 1
  }
}

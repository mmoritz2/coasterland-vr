import * as T from './assets/three.module.min.js'
import { group, box, rod, weld, iron } from './models.js'

// Small depth-tested pools of light around actual lamps. Drawing them in
// world space avoids a second full-size bloom buffer for each eye.
function lamps(parent, points) {
  const geo = new T.BufferGeometry()
  const pos = [],
    data = []
  for (const [x, y, z, width, intensity = 1] of points) {
    pos.push(x, y, z)
    data.push(width, intensity)
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('lamp', new T.Float32BufferAttribute(data, 2))
  const uniforms = { ink: { value: new T.Color(0xffae57) }, gain: { value: 1 } }
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec2 lamp;
      varying float energy;
      uniform float gain;
      void main(){
        vec4 v=modelViewMatrix*vec4(position,1.);
        float d=-v.z;
        v.z+=lamp.x*.125;
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(lamp.x*580./max(1.,d),1.,172.);
        energy=gain*lamp.y*smoothstep(.3,1.4,d)*(1.-smoothstep(45.,160.,d));
      }`,
    fragmentShader: `
      varying float energy;
      uniform vec3 ink;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=dot(q,q);
        float halo=.23*exp(-4.9*r)+.31*exp(-24.*r)+.33*exp(-104.*r);
        gl_FragColor=vec4(ink,energy*halo);
        #include <colorspace_fragment>
      }`,
  })
  const lights = new T.Points(geo, mat)
  parent.add(lights)
  lights.renderOrder = 2
  return uniforms
}
export function midwayLights(park, spots) {
  const points = spots.map(([x, z]) => [x, 5.2, z, 3.2, 0.89])
  for (const z of [-56, -49, -42, -35]) {
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.48
      points.push([42 + x, 4.148 + 0.032 * x * x, z, 0.81, 0.88])
    }
  }
  for (const z of [-78, -27]) {
    for (let i = -19; i <= 19; i += 2)
      for (const y of [4.61, 6.81]) {
        for (const s of [-1, 1]) points.push([42 + i * 0.245, y, z + 0.39 * s, 0.72, 0.65])
      }
  }
  const uniforms = lamps(park, points)
  return (night) => (uniforms.gain.value = night ? 1 : 0.15)
}

function fountains(root) {
  // Every pair has a fixed world origin. The train runs between them.
  const geo = new T.BufferGeometry()
  const pos = [],
    p = []
  let seed = 943
  const noise = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const s of [-1, 1])
    for (let i = 0; i < 130; i++) {
      const vx = s * (0.17 + noise() * 2.6),
        vy = 5.6 + noise() * 5.9,
        vz = noise() * 1.25 - 0.6,
        start = noise()
      for (let j = 0; j < 7; j++) {
        pos.push(vx, vy, vz)
        p.push(start, j / 6)
      }
    }
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('spark', new T.Float32BufferAttribute(p, 2))
  const uniforms = { clock: { value: 0 }, power: { value: 0 } }
  const sparks = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
    attribute vec2 spark;
    uniform float clock,power;
    varying float glow;
    void main(){
      float t=fract(spark.x+clock*.95)-spark.y*.065;
      vec3 f=vec3(sign(position.x)*2.07,-.13,0.)+position*t;
      f.y-=5.8*t*t;
      vec4 view=modelViewMatrix*vec4(f,1.);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(34./max(1.,-view.z),1.,8.);
      glow=power*(1.-spark.y*.96)*(1.-smoothstep(.35,1.,t))*step(0.,t)*smoothstep(.15,2.,-view.z);
    }`,
      fragmentShader: `
    varying float glow;
    void main(){
      float a=1.-smoothstep(.08,.52,length(gl_PointCoord-.5));
      gl_FragColor=vec4(1.,.38+.56*glow,.08+.68*glow,glow*a);
      #include <colorspace_fragment>
    }`,
    }),
  )
  root.add(sparks)
  sparks.frustumCulled = false
  return (t, e) => {
    sparks.visible = e > 0.01
    uniforms.clock.value = t
    uniforms.power.value = e
  }
}

export function dispatch(scene) {
  const root = group(scene),
    line = group(root),
    staticTrim = group(root)
  const marker = new T.MeshBasicMaterial()
  const row = []
  for (const s of [-1, 1]) {
    for (let j = -3; j <= 7; j++) {
      const z = j * 3
      row.push([s * 2.8, 0.914, -z, 1.24, 0.94])
      box(staticTrim, iron, s * 2.73, 0.57, -z - 0.72, 0.06, 0.088, 1.4)
      box(line, marker, s * 2.695, 0.56, -z - 0.72, 0.024, 0.043, 1.18)
    }
    for (let j = 0; j < 6; j++) {
      const z = -j * 3.9
      box(staticTrim, iron, s * 3.98, 2.14, z, 0.22, 5.25, 0.24)
      box(line, marker, s * 3.98, 2.87, z + 0.132, 0.075, 3.02, 0.032)
      rod(staticTrim, iron, [s * 3.98, 2.98, z], [s * 2.42, 4.63, z], 0.113)
      rod(line, marker, [s * 3.98, 2.98, z + 0.122], [s * 2.42, 4.63, z + 0.122], 0.048)
      row.push([s * 3.98, 2.98, z + 0.12, 2.43, 0.66])
    }
  }
  weld(staticTrim)
  weld(line)
  const glow = lamps(root, row)
  const jets = [24, 34, 44].map((d) => {
    const base = group(root)
    return { d, base, run: fountains(base) }
  })
  let last
  return (c, time, night, enabled, comfort) => {
    root.visible = !!c && !c.backwards && Math.abs(c.s - c.sStop) < 65
    if (!root.visible) return
    if (last !== c) {
      last = c
      c.sampleAt(c.sStop, root.position, root.quaternion)
      const inv = root.quaternion.clone().invert()
      for (const { base, d } of jets) {
        c.sampleAt(c.sStop + d, base.position, base.quaternion)
        base.position.sub(root.position).applyQuaternion(inv)
        base.quaternion.premultiply(inv)
        if (!base.userData.mount) {
          const support = group(base)
          for (const s of [-1, 1]) {
            box(support, iron, s * 2.07, -0.45, 0, 0.51, 0.64, 0.54)
            box(support, iron, s * 1.28, -0.58, 0, 1.71, 0.24, 0.21)
            box(support, marker, s * 2.07, -0.27, 0.28, 0.35, 0.062, 0.032)
          }
          weld(support)
          base.userData.mount = support
        }
      }
    }
    marker.color.setHex(c.hold > 0 ? 0xff9d19 : 0x54ffbf)
    glow.ink.value.copy(marker.color)
    glow.gain.value = night ? 1.15 : 0.5
    for (const { d, run } of jets) {
      const gap = d - (c.s - c.sStop)
      const show = T.MathUtils.smoothstep(gap, -6, 4) * (1 - T.MathUtils.smoothstep(gap, 19, 27))
      run(time, enabled && c.hold <= 0 && c.s >= c.sStop ? show * (comfort ? 0.57 : 1) : 0)
    }
  }
}

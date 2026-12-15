import * as T from './assets/three.module.min.js'
import { V, group, mesh, box, rod, weld, iron, chrome, label } from './models.js'

// Tile the same noise field continuously across several depths. The wind
// moves each bank independently and gaps around the tower reveal the sea.
let noise
export function vapour() {
  if (noise) return noise
  const pixels = new Uint8Array(256 * 256)
  let seed = 906
  for (let i = 0; i < pixels.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    pixels[i] = seed >>> 24
  }
  noise = new T.DataTexture(pixels, 256, 256, T.RedFormat)
  noise.magFilter = noise.minFilter = T.LinearFilter
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.needsUpdate = true
  return noise
}
function cloudShelf(root, card, time) {
  const cold = card.theme === 'night'
  const layers =
    card.key === 'dreadfall'
      ? [3050, 1750, 625]
      : card.key === 'rift'
        ? [1550, 575]
        : card.key === 'kraken'
          ? [248]
          : [535]
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: { noiseMap: { value: vapour() }, time, cold: { value: cold ? 1 : 0 } },
    vertexShader: `varying vec3 w;
      void main(){
        w = (modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 w;
      uniform sampler2D noiseMap; uniform float time,cold;
      void main() {
        vec3 delta = w-cameraPosition;
        float d = length(delta);
        float a=smoothstep(8.,115.,abs(delta.y))*(1.-smoothstep(1600.,3400.,d));
        if (a<0.01) discard;
        vec2 p = (w.xz+vec2(4.3*time+w.y*1.71,time))*0.000039;
        float n=0.0;
        float amp=.56;
        for(int i=0;i<5;i++){
          n+=amp*texture2D(noiseMap,p).r;
          amp*=.49;
          p=mat2(1.63,1.42,-1.42,1.63)*p;
        }
        float thickness=smoothstep(.415,.81,n);
        vec3 edge=mix(vec3(1.,.55,.39),vec3(.46,.73,.93),cold);
        vec3 mist=mix(vec3(.109,.094,.16),vec3(.038,.103,.17),cold);
        vec3 color=mix(edge,mist,.19+.72*thickness+.075*sign(delta.y));
        gl_FragColor=vec4(color,a*thickness*.80);
        #include <colorspace_fragment>
      }`,
  })
  const plane = new T.PlaneGeometry(12200, 12200)
  for (const h of layers) {
    const sheet = mesh(root, plane, material, 0, h, -1650)
    sheet.rotation.x = -Math.PI / 2
  }
}

// Streak endpoints live in world space, so the drops have parallax and
// pass the rider in the opposite direction during the rollback.
function rain(root, time) {
  const seeds = [],
    end = []
  let n = 211
  for (let i = 0; i < 1080; i++) {
    const p = []
    for (let j = 0; j < 3; j++) {
      n = (Math.imul(n, 1664525) + 1013904223) >>> 0
      p.push((n / 4294967296 - 0.5) * 42)
    }
    seeds.push(...p, ...p)
    end.push(0, 1)
  }
  const buffer = new T.BufferGeometry()
  buffer.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  buffer.setAttribute('tip', new T.Float32BufferAttribute(end, 1))
  const material = new T.ShaderMaterial({
    uniforms: { time, travel: { value: V() }, wet: { value: 1 } },
    transparent: true,
    depthWrite: false,
    vertexShader: `attribute float tip;uniform float time,wet; uniform vec3 travel; varying float alpha;
      void main(){
        vec3 drift=vec3(2.5,-13.,-1.7);
        vec3 p=mod(position+time*drift-modelMatrix[3].xyz+21.,42.)-21.;
        float d=length(p);
        alpha=wet*.28*smoothstep(1.6,4.,d)*(1.-smoothstep(11.,21.,d))*(1.-.86*tip);
        p+=tip*(travel-drift)*.012;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `varying float alpha;
      void main(){gl_FragColor=vec4(.76,.89,1.,alpha);}`,
  })
  const streaks = new T.LineSegments(buffer, material)
  streaks.frustumCulled = false
  root.add(streaks)
  const last = V()
  let prev = -1
  return (p, t, comfort, covered) => {
    const dt = t - prev
    const travel = material.uniforms.travel.value
    if (dt > 0 && dt < 0.15)
      travel
        .subVectors(p, last)
        .multiplyScalar(1 / dt)
        .clampLength(0, 95)
    else if (dt !== 0) travel.setScalar(0)
    last.copy(p)
    prev = t
    streaks.position.copy(p)
    streaks.visible = !comfort && !covered
    material.uniforms.wet.value = 0.54 + 0.46 * T.MathUtils.smoothstep(p.y, 15, 410)
  }
}

export function squall(root, card) {
  const time = { value: 0 }
  cloudShelf(root, card, time)
  const shower = rain(root, time)
  return (p, t, comfort, covered) => {
    time.value = t
    shower(p, t, comfort, covered)
  }
}

// Paired hydraulic rams retract the brake blocks at the release point.
export function brakeHouse(root, track, card) {
  const gate = group(root)
  const edge = track.frame(track.lip)
  gate.position.copy(edge.p)
  gate.quaternion.copy(edge.q)
  const red = new T.MeshBasicMaterial({ color: 0xff3323 })
  const black = new T.MeshStandardMaterial({ color: 0x101822, roughness: 0.46 })
  const yellow = new T.MeshStandardMaterial({ color: 0xff9d11, roughness: 0.46, emissive: 0x472309 })
  const arms = []
  const fixed = group(gate)
  for (const s of [-1, 1]) {
    const arm = group(gate)
    for (const z of [-1, 0, 1]) {
      rod(arm, chrome, [s * 1.45, -0.91, z], [s * 3, -0.91, z], 0.093)
      rod(fixed, iron, [s * 2.33, -0.91, z], [s * 4.8, -0.91, z], 0.19)
    }
    box(arm, black, s * 1.38, -0.91, 0, 0.23, 1.14, 3.06)
    box(arm, yellow, s * 1.38, -0.39, 0, 0.245, 0.11, 3.07)
    for (let j = 0; j < 14; j++)
      box(arm, black, s * 1.38, -0.323, j * 0.212 - 1.37, 0.27, 0.03, 0.095).rotation.y = s * 0.48
    box(arm, red, s * 1.38, -0.48, -1.56, 0.26, 0.12, 0.05)
    box(fixed, iron, s * 3.21, 0, -4.7, 0.37, 6, 0.38)
    box(fixed, red, s * 3.2, 0, -4.48, 0.09, 5.76, 0.04)
    rod(fixed, chrome, [s * 3.2, 1, -4.7], [s * 1.8, 3.34, -4.7], 0.069)
    arms.push(weld(arm))
  }
  box(fixed, iron, 0, 3.2, -4.7, 6.8, 0.41, 0.5)
  const sign = label(840, 144, (g, w, h) => {
    g.fillStyle = '#0b121c'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#eff9ff'
    g.font = '900 90px Arial'
    g.textAlign = 'center'
    g.fillText(
      card.name.toUpperCase() + '   /   ' + card.drop.toLocaleString('en-US') + ' M',
      w / 2,
      107,
      w - 40,
    )
  })
  for (const s of [-1, 1]) box(fixed, iron, s * 1.05, 2.78, -4.52, 0.083, 0.76, 0.074)
  mesh(fixed, new T.PlaneGeometry(2.86, 0.49), sign, 0, 2.34, -4.43)
  weld(fixed)
  return (d, t) => {
    gate.visible = d < track.lip + 155
    if (!gate.visible) return
    const open = T.MathUtils.smootherstep(t, 11.97, 12.24)
    const slip =
      card.key === 'dreadfall'
        ? T.MathUtils.smootherstep(t, 7.36, 7.58) - T.MathUtils.smootherstep(t, 8, 8.31)
        : 0
    arms.forEach((arm, i) => (arm.position.x = (i ? 1 : -1) * (open + slip) * 0.91))
    red.color.setHex(open > 0.1 ? 0x31ff9a : 0xff3323).multiplyScalar(0.82 + 0.18 * Math.sin(t * 6))
  }
}

// Shipyard gantries follow the track's actual frame. The return route
// brakes between the same rows of fins seen rushing past on the way out.
export function structure(root, track, card, first) {
  const paint = new T.MeshStandardMaterial({
    color: 0xd43923,
    emissive: 0x42110a,
    metalness: 0.3,
    roughness: 0.27,
  })
  const warning = new T.MeshBasicMaterial({ color: 0xffac33 })
  const lamp = new T.MeshBasicMaterial({ color: 0xc0efff })
  const steel = new T.MeshStandardMaterial({
    color: 0x7894ab,
    emissive: 0x101724,
    metalness: 0.35,
    roughness: 0.48,
  })
  const deck = new T.MeshStandardMaterial({ color: 0x1a2b39, roughness: 0.57 })
  const signal = new T.MeshBasicMaterial({ color: card.tint })
  const lit = []
  const hanging = card.key === 'howl'
  const onTrack = (parent, d) => {
    const { p, q } = track.frame(d)
    const g = group(parent)
    g.position.copy(p)
    g.quaternion.copy(q)
    return g
  }
  function serviceDeck(start, len, station) {
    const g = group(root)
    const center = track.frame(start + len / 2).p
    const n = Math.ceil(len / 6),
      step = len / n
    for (let j = 0; j < n; j++) {
      const bay = onTrack(g, start + (j + 0.5) * step)
      const arch = j % 3 === 0
      for (const s of [-1, 1]) {
        const edge = s * 2.6
        box(bay, deck, edge, -1.1, 0, 2.56, 0.25, step + 0.04)
        box(bay, warning, s * 1.4, -0.96, 0, 0.112, 0.04, step)
        for (let i = 0; i < 5; i++) box(bay, steel, s * 2.8, -0.96, (i - 2) * (step / 5), 1.95, 0.035, 0.081)
        box(bay, steel, s * 3.6, -0.28, 0, 0.105, 1.5, 0.105)
        for (const y of [0.43, -0.06]) box(bay, steel, s * 3.6, y, 0, 0.065, 0.063, step + 0.01)
        box(bay, chrome, s * 1.03, -1.24, 0, 0.06, 0.49, step - 0.6)
        if (!arch) continue
        box(bay, steel, s * 3.94, 1.13, 0, 0.44, 5.91, 0.62)
        box(bay, signal, s * 3.68, 1.8, 0, 0.079, 3.58, 0.2)
        rod(bay, paint, [s * 3.8, 1.98, 0], [s * 1.62, 3.86, 0], 0.138, 0.192)
        box(bay, deck, edge, 2.86, 0, 1.36, 0.375, 0.5)
        for (let k = -1; k <= 1; k++) box(bay, lamp, edge + k * 0.4, 2.86, 0, 0.296, 0.253, 0.51)
        if (!station) {
          rod(bay, steel, [s * 5, -18, 0], [s * 3.94, -1.3, 0], 0.64, 1.16)
          box(bay, paint, s * 4.82, -14.8, 0, 3.1, 2.1, 3.2)
        }
      }
      if (arch) {
        box(bay, steel, 0, 3.96, 0, 8.4, 0.37, 0.67)
        box(bay, steel, 0, -2.33, 0, 8.4, 0.46, 0.62)
        for (let i = -4; i <= 4; i++)
          box(bay, i % 2 ? warning : deck, i * 0.5, 3.94, 0, 0.48, 0.33, 0.685).rotation.z = 0.22
      }
    }
    weld(g)
    lit.push([g, center, len / 2 + 570])
  }
  if (!hanging && first) serviceDeck(0, card.key === 'rift' ? 40 : 38, true)
  if (track.first) serviceDeck(track.valley + 186, 365, false)
  // Tapered A-frame legs support the outside of the vertical loops.
  const braces = group(root)
  function support(lo, hi) {
    for (const u of [0.15, 0.33, 0.5, 0.67, 0.85]) {
      const { p, q } = track.frame(T.MathUtils.lerp(lo, hi, u))
      const anchor = V(0, hanging ? 2.23 : -2.23, 0)
        .applyQuaternion(q)
        .add(p)
      const extension = V(0, hanging ? 7 : -7, 0)
        .applyQuaternion(q)
        .add(p)
      rod(braces, steel, anchor.toArray(), extension.toArray(), 1.09, 0.54)
      for (const s of [-1, 1]) {
        const joint = [p.x + s * 12, extension.y, extension.z]
        const base = [p.x + s * (20 + p.y * 0.103), -2, extension.z + (u - 0.5) * 68]
        rod(braces, steel, extension.toArray(), joint, 0.81, 1.1)
        rod(braces, steel, joint, base, 2.12, 1.18, 10)
        box(braces, paint, ...joint, 3.39, 3.42, 3.39)
        box(braces, warning, joint[0], joint[1] + 1.98, joint[2], 1.06, 1.01, 1.06)
        box(braces, deck, base[0], 0, base[2], 8, 11, 8)
        box(braces, paint, base[0], 5, base[2], 8.33, 0.86, 8.33)
      }
    }
  }
  support(track.first ?? track.valley, track.apexExit)
  if (track.exit > track.second) support(track.second, track.exit)
  weld(braces)
  return (p, t) => {
    for (const [g, c, r] of lit) g.visible = c.distanceToSquared(p) < r * r
    signal.color.setHex(t < 2.4 ? 0xff3015 : t < 5 ? 0x21ffa9 : card.tint)
  }
}

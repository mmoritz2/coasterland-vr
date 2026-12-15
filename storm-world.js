import * as T from './assets/three.module.min.js'
import {
  V,
  group,
  mesh,
  box,
  label,
  rod,
  drum,
  oval,
  photo,
  weld,
  chrome,
  iron,
  leather,
  tau,
} from './models.js'
export const lit = (color) => new T.MeshBasicMaterial({ color })
const steel = lit(0x434557),
  shadow = lit(0x161828),
  warn = lit(0xffb22e),
  ice = lit(0xb2f9ff)
const { clamp, smootherstep: ease } = T.MathUtils

let sky, basalt
function ocean(root, key) {
  const night = key === 'howl' || key === 'kraken'
  sky ??= photo('tempest')
  sky.depthWrite = sky.fog = false
  sky.side = T.BackSide
  const dome = mesh(root, new T.SphereGeometry(5100, 70, 40), sky)
  dome.rotation.y = night ? 0.02 : 3.04
  dome.renderOrder = -110
  const time = { value: 0 }
  const sea = new T.ShaderMaterial({
    uniforms: {
      clouds: { value: sky.map },
      time,
      spin: { value: dome.rotation.y },
      cold: { value: night ? 1 : 0 },
    },
    vertexShader: `varying vec3 w;void main(){
    w=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);
    }`,
    fragmentShader: `
    varying vec3 w; uniform sampler2D clouds;uniform float spin,time,cold;
    void main(){
      vec3 eye=normalize(w-cameraPosition);
      vec2 p=w.xz*.046;
      float d=distance(w,cameraPosition);
      float chop=sin(p.x+time+.41*sin(p.y))*.038+.037*sin(p.y*4.3-time*1.7);
      float detail=sin(33.*p.y+sin(p.x*9.)+2.1*time)+sin(7.*p.y-time+sin(p.x));
      float wave=chop+(.025+.034*(1.-smoothstep(100.,1800.,d)))*detail;
      vec3 r=reflect(eye,normalize(vec3(wave*.65,1.,wave)));
      vec2 uv=vec2(fract(.75+(atan(r.x,-r.z)+spin)*.159155),.5+asin(clamp(r.y,-1.,1.))*.31831);
      vec3 tint=texture2D(clouds,uv).rgb;
      vec3 water=mix(vec3(.006,.041,.063),vec3(.002,.072,.092),cold)
        +vec3(.06,.16,.17)*smoothstep(.079,.15,wave)*.49;
      vec3 c=mix(water,tint,.16+.69*pow(1.-abs(eye.y),3.));
      c=mix(c,mix(vec3(.26,.114,.11),vec3(.075,.149,.21),cold),.35*smoothstep(1800.,5200.,d));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`,
  })
  const water = mesh(root, new T.PlaneGeometry(11300, 11300), sea)
  water.rotation.x = -Math.PI / 2
  let seed = 734
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  basalt ??= photo('basalt')
  const peaks = new T.InstancedMesh(new T.CylinderGeometry(0.18, 1, 1, 17, 8), basalt, 136)
  const attr = peaks.geometry.attributes.position
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      y = attr.getY(i),
      z = attr.getZ(i)
    const a = 1 + 0.19 * Math.cos(x * 8 + z * 10 + y * 3) + 0.137 * Math.sin(x * 14 + y * 6)
    attr.setXYZ(i, x * a + Math.sin(3 * y) * 0.084, y + 0.046 * Math.sin(x * 17 + z * 14), z * a)
  }
  const m = new T.Matrix4(),
    col = new T.Color()
  for (let i = 0; i < 136; i++) {
    const w = 91 + rand() * 223,
      h = 125 + rand() ** 2 * 765
    const x = (i % 2 ? 1 : -1) * (w * 1.45 + 370 + rand() * 1520)
    const z = 680 - rand() * 4700
    m.makeRotationY(rand() * tau)
      .scale(V(w, h, w))
      .setPosition(x, h * 0.38, z)
    peaks.setMatrixAt(i, m)
    peaks.setColorAt(i, col.setHex(night ? 0xb2dafa : 0xffaf83).multiplyScalar(0.26 + rand() * 0.91))
  }
  root.add(peaks)
  // Low islands and rings of surf supply parallax directly below the drops.
  const reefs = new T.InstancedMesh(peaks.geometry, basalt, 80)
  const foam = new T.InstancedMesh(new T.TorusGeometry(1, 0.038, 4, 30), lit(night ? 0x537780 : 0xaa6966), 80)
  for (let i = 0; i < 80; i++) {
    const w = 12 + rand() * 60,
      h = w * (0.55 + rand() * 1.4)
    const x = (i % 2 ? 1 : -1) * (w * 1.6 + 60 + rand() * 340)
    const z = 700 - rand() * (key === 'kraken' || key === 'blackout' ? 1550 : 3250)
    const hidden = (key === 'rift' || key === 'howl') && z < -200
    if (hidden) m.makeScale(0.01, 0.01, 0.01).setPosition(x, -40, z)
    else m.makeScale(w, h, w).setPosition(x, h * 0.3, z)
    reefs.setMatrixAt(i, m)
    m.makeRotationX(-Math.PI / 2)
      .scale(V(w * 0.99, w * 0.99, 0.85))
      .setPosition(x, hidden ? -100 : 0.19, z)
    foam.setMatrixAt(i, m)
  }
  root.add(reefs, foam)
  return (p, t) => {
    dome.position.copy(p)
    water.position.z = p.z
    time.value = t
  }
}

// Sample the exact same transported frame as the passenger, including
// the upside-down part of each loop and the optional spiral descent.
function linework(root, track, side, hanging) {
  const sections = []
  const { valley, split, apexExit, length } = track
  const glow = lit(side < 0 ? 0xff5024 : 0x39ebff)
  const level = hanging ? 1.52 : -1.52
  const painted = lit(hanging ? 0x60bddd : 0xb76645)
  const rail = lit(hanging ? 0x467495 : 0x963b2b)
  const start = side > 0 && !hanging ? split : 0
  for (let low = start; low < length; low += 440) {
    const g = group(root),
      frames = [],
      high = Math.min(length, low + 440)
    const n = Math.ceil((high - low) / 2.65)
    for (let j = 0; j <= n; j++) frames.push(track.frame(low + ((high - low) * j) / n))
    for (const [x, y, r, mat] of [
      [0, level * 1.24, 0.24, steel],
      [-0.86, level, 0.112, rail],
      [0.86, level, 0.112, rail],
      [-0.87, level * 0.934, 0.043, glow],
      [0.87, level * 0.934, 0.043, glow],
    ]) {
      const pos = [],
        idx = []
      for (const [i, { q, p }] of frames.entries()) {
        for (let j = 0; j < 6; j++) {
          const a = (tau * j) / 6
          const point = V(x + r * Math.cos(a), y + r * Math.sin(a), 0)
            .applyQuaternion(q)
            .add(p)
          pos.push(point.x, point.y, point.z)
          if (i === 0) continue
          const v = 6 * i + j,
            b = 6 * i + ((j + 1) % 6)
          idx.push(v - 6, v, b, b, b - 6, v - 6)
        }
      }
      const geo = new T.BufferGeometry()
      geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geo.setIndex(idx)
      geo.computeVertexNormals()
      mesh(g, geo, mat)
    }
    for (let j = 0; j < n; j += 2) {
      const { q, p } = frames[j],
        d = low + ((high - low) * j) / n
      const support = group(g)
      support.position.copy(p)
      support.quaternion.copy(q)
      box(support, steel, 0, level * 1.103, 0, 2.09, 0.17, 0.34)
      const tunnel = side < 0 && d > valley - 975 && d < valley - 405
      if (tunnel || (j % 24 === 0 && (d < split - 80 || d > split + 440))) {
        if (tunnel) {
          const wall = mesh(support, new T.CylinderGeometry(8.5, 8.5, 5.87, 18, 1, true), wallLining)
          wall.rotation.x = Math.PI / 2
        }
        const radius = tunnel ? 8 : 11
        mesh(support, new T.TorusGeometry(radius, 0.46, 4, 22), steel)
        mesh(support, new T.TorusGeometry(radius - 0.38, 0.114, 4, 22), tunnel && j % 6 ? warn : glow)
        for (const k of [-1, 1]) box(support, glow, k * (radius - 0.52), 0, 0, 0.21, 2.7, 0.38)
      }
      if (d > track.lip + 10 && d < valley - 300 && (d < split - 65 || d > split + 355)) {
        for (const s of [-1, 1]) {
          box(support, shadow, s * 12, 0, 0, 0.58, 0.58, 5.62)
          if (j % 8 === 0) box(support, glow, s * 12, 0, 0, 0.85, 0.85, 1.66)
        }
        if (j % 12 === 0) {
          box(support, painted, 0, -8.16, 0, 24, 0.51, 0.69)
          for (const s of [-1, 1]) box(support, steel, s * 12, -4.07, 0, 0.56, 8.4, 0.69)
        }
      }
      if (j % 22 === 0 && d > apexExit + 50 && (d < track.second - 40 || d > track.exit + 35)) {
        const xx = p.x + (hanging ? 4 : 0)
        drum(g, steel, xx, (p.y - 1) * 0.5, p.z, 0.61, p.y + (hanging ? 4 : -2.5), 1.14, 8)
        if (hanging) box(g, steel, p.x + 2, p.y + 2.23, p.z, 5, 0.79, 0.85)
      }
    }
    weld(g)
    sections.push([g, low, high])
  }
  // Numbered gantries are at physical elevations on each descent.
  const signs = []
  for (let altitude = hanging ? 1000 : 2400; altitude >= 200; altitude -= 200) {
    let a = track.lip,
      b = valley
    for (let i = 0; i < 20; i++) {
      const mid = (a + b) / 2
      if (track.frame(mid).p.y > altitude) a = mid
      else b = mid
    }
    if (a <= start || (a > split && a < split + 360)) continue
    const frame = track.frame(a)
    const marker = group(root)
    marker.position.copy(frame.p)
    marker.quaternion.copy(frame.q)
    const mat = label(512, 152, (g, w, h) => {
      g.fillStyle = '#07121e'
      g.fillRect(0, 0, w, h)
      g.strokeStyle = side < 0 ? '#ff6032' : '#51faff'
      g.lineWidth = 14
      g.strokeRect(0, 0, w, h)
      g.fillStyle = '#fff'
      g.font = '900 106px Arial'
      g.textAlign = 'center'
      g.fillText(altitude + ' m', w / 2, 115)
    })
    mesh(marker, new T.PlaneGeometry(8.5, 2.54), mat, 0, 6.77, 0)
    box(marker, steel, 0, 8.4, 0, 23, 0.62, 0.67)
    signs.push([marker, a])
  }
  return (d) => {
    for (const [g, z] of signs) g.visible = Math.abs(z - d) < 450
    for (const [g, lo, hi] of sections) g.visible = d >= lo - 880 && d <= hi + 1220
  }
}
const wallLining = lit(0x0c0c19)
wallLining.side = T.BackSide

function tower(root) {
  const scaffold = group(root)
  for (const s of [-1, 1]) {
    box(scaffold, steel, s * 3.6, 474, 2.1, 1, 950, 1.2)
    box(scaffold, warn, s * 3.13, 474, 1.47, 0.17, 950, 0.18)
    for (let j = 0; j < 76; j++) {
      const y = j * 12
      box(scaffold, iron, s * 4.4, y, 1.6, 2.4, 0.76, 2.1)
      box(scaffold, j % 3 ? warn : ice, s * 3.55, y, 0.37, 1, 0.29, 0.28)
      rod(scaffold, steel, [s * 3.5, y, 2.24], [-s * 3.5, y + 12, 2.24], 0.24)
    }
  }
  weld(scaffold)
  const cage = group(root)
  const doors = []
  for (const s of [-1, 1]) {
    box(cage, steel, s * 1.96, 0.15, 0, 0.19, 4.2, 3.4)
    box(cage, warn, s * 1.84, 0.37, -1.61, 0.104, 3.36, 0.091)
    const door = group(cage)
    box(door, steel, 0, 0, 0, 1.94, 4, 0.15)
    for (let j = 0; j < 13; j++) {
      box(door, shadow, 0, -1.84 + j * 0.3, 0.084, 1.85, 0.098, 0.02)
      box(door, warn, (j - 6) * 0.142, -1.02, 0.104, 0.071, 0.35, 0.023).rotation.z = -0.53
    }
    box(door, lit(0xff330b), -s * 0.85, 0, 0.106, 0.055, 3.62, 0.036)
    doors.push(weld(door))
  }
  box(cage, shadow, 0, 2, 0, 4, 0.2, 3.4)
  const floor = box(cage, iron, 0, -1.31, 0, 3.94, 0.12, 3.51)
  return (t, y) => {
    const open = ease(t, 5, 8) - ease(t, 13, 14) + ease(t, 15.4, 17)
    cage.position.y = y
    doors.forEach((door, i) => {
      door.position.set((i ? 1 : -1) * (0.97 + 2 * open), 0.04, -1.67)
      door.visible = open < 0.99
    })
    floor.position.z = 3.7 * open
    floor.visible = open < 0.99
  }
}

function pendulum(root) {
  const stand = group(root),
    swing = group(root, 0, 207, 0)
  for (const s of [-1, 1]) {
    for (const k of [-1, 1]) {
      rod(stand, steel, [s * 62, 0, k * 121], [s * 11, 207, 0], 5.6, 2.4, 14)
      rod(stand, warn, [s * 62, 0, k * 115], [s * 11, 207, k * 5], 1.3)
    }
    rod(swing, warn, [s * 8, -198, 0], [s * 8, 0, 0], 0.66, 1.7, 14)
    for (let i = 4; i < 16; i++) rod(swing, steel, [s * 8, -198 + i * 12, 0], [-s * 8, -186 + i * 12, 0], 0.5)
  }
  rod(stand, steel, [-16, 207, 0], [16, 207, 0], 5.7, 5.7, 22)
  weld(stand)
  weld(swing)
  return (a) => (swing.rotation.x = a)
}

export function stormWorld(root, card, tracks) {
  const { key } = card
  const sea = ocean(root, key)
  const lines = tracks.map((track, i) => linework(root, track, key === 'howl' || i ? 1 : -1, key === 'howl'))
  const lift = key === 'blackout' ? tower(root) : null
  const arm = key === 'kraken' ? pendulum(root) : null
  return (pose, t) => {
    sea(pose.p, t)
    lines.forEach((draw) => draw(pose.d))
    lift?.(t, pose.p.y)
    arm?.(pose.angle)
  }
}

export function car(seat, card) {
  const chassis = group(seat),
    light = lit(card.tint)
  const hanging = card.key === 'howl'
  box(chassis, leather, 0, -0.71, 0.08, 0.78, 0.134, 0.74)
  box(chassis, iron, 0, -0.1, 0.32, 0.72, 1.19, 0.11)
  if (card.key === 'rift') box(chassis, iron, 0, -1.04, -0.29, 1.3, 0.28, 1.68)
  for (const s of [-1, 1]) {
    const x = s * 0.426
    box(chassis, steel, x, -0.51, -0.23, 0.192, 0.22, 1.04)
    box(chassis, light, x, -0.385, -0.25, 0.15, 0.025, 0.94)
    if (hanging) rod(chassis, chrome, [x, -0.48, 0.29], [x, 1.48, 0.29], 0.058)
    rod(chassis, chrome, [x, -0.43, -0.51], [x, -0.19, -0.62], 0.03)
    rod(chassis, leather, [x, -0.19, -0.62], [s * 0.367, -0.4, -0.88], 0.044)
    oval(chassis, light, x, -0.193, -0.62, 0.048)
    for (let j = 0; j < 6; j++)
      box(
        chassis,
        j % 2 ? warn : shadow,
        s * (0.326 + j * 0.041),
        -0.48,
        -0.76,
        0.035,
        0.124,
        0.029,
      ).rotation.z = s * 0.24
  }
  if (card.key === 'kraken') {
    // Keep the axle behind the seat even when the pendulum passes overhead.
    rod(chassis, steel, [-8, 0, 0.64], [8, 0, 0.64], 0.21)
    for (const s of [-1, 1]) rod(chassis, steel, [s * 8, 0, 0.64], [s * 8, 0, 0], 0.23)
  }
  weld(chassis)
}

import * as T from './assets/three.module.min.js'
import { V, group, box, photo, mesh, weld, drum, tau } from './models.js'
import { celebration } from './passport.js?v=pulse'
export const beatTime = 60 / 128
const { clamp, smootherstep: ease } = T.MathUtils
const ink = (color) => new T.MeshBasicMaterial({ color })
const rail = ink(0x485079),
  black = ink(0x17142e),
  stone = ink(0x353053),
  pink = ink(0xff359a),
  blue = ink(0x28eaff)
const xAxis = V(1, 0, 0),
  rollAxis = V(0, 0, 1)
// A unit of track time is one quarter note. Integrate a linear ramp so
// position and speed stay continuous at dispatch and on the brake run.
const ramp = (b, n) => (b < 0 ? 0 : b < n ? (b * b) / (2 * n) : b - n / 2)
function line(b) {
  const p = clamp((b - 48) / 16, 0, 1)
  const d = 24 * (ramp(b, 8) - ramp(b - 134, 10)) - 362 * (p - Math.sin(tau * p) / tau)
  const y =
    74 +
    104 * ease(b, 12, 28) -
    162 * ease(b, 29, 41) +
    58 * (1 - Math.cos(tau * p)) +
    81 * ease(b, 65, 72) -
    64 * ease(b, 73, 80) +
    165 * ease(b, 81, 93) -
    185 * ease(b, 94, 104) +
    66 * ease(b, 108, 115) -
    69 * ease(b, 117, 125) +
    44 * ease(b, 126, 137)
  const x =
    79 * ease(b, 5, 18) -
    166 * ease(b, 19, 34) +
    89 * ease(b, 35, 45) +
    30 * ease(p, 0, 1) -
    130 * ease(b, 65, 78) +
    163 * ease(b, 79, 92) -
    150 * ease(b, 94, 109) +
    148 * ease(b, 112, 128) -
    56 * ease(b, 128, 139)
  return V(x, y, -d)
}
// Transport the side vector through the loop. A world-up lookAt flips at its poles.
export function train(b, comfort = false) {
  const p = line(b),
    before = line(b - 0.018),
    after = line(b + 0.018)
  const dir = after.clone().sub(before)
  const speed = dir.length() / (0.036 * beatTime)
  if (speed < 0.01) dir.set(0, 0, -1)
  dir.normalize()
  const right = xAxis.clone().addScaledVector(dir, -dir.x).normalize()
  const up = V().crossVectors(right, dir)
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(right, up, dir.negate()))
  const lean = clamp((line(b + 0.7).x + line(b - 0.7).x - 2 * p.x) * -0.19, -0.84, 0.84)
  const roll = comfort ? lean * 0.24 : lean + tau * ease(b, 108, 122)
  q.multiply(new T.Quaternion().setFromAxisAngle(rollAxis, roll))
  return { p, q, speed }
}

function rails(root) {
  const segments = []
  // Rail, luminous edge and spine share the cross-section frame of the car.
  for (let k = 0; k < 12; k++) {
    const sector = group(root)
    const frames = []
    for (let i = 0; i <= 144; i++) frames.push(train(Math.max(0.22, Math.min(143.82, 12 * k + i / 12))))
    for (const [x, y, r, mat] of [
      [0, -1.66, 0.21, stone],
      [-0.81, -1.34, 0.097, rail],
      [0.81, -1.34, 0.097, rail],
      [-0.83, -1.25, 0.041, blue],
      [0.83, -1.25, 0.041, pink],
    ]) {
      const pos = [],
        idx = []
      for (const [i, f] of frames.entries()) {
        for (let j = 0; j < 6; j++) {
          const v = V(x + r * Math.cos((tau * j) / 6), y + r * Math.sin((tau * j) / 6), 0)
            .applyQuaternion(f.q)
            .add(f.p)
          pos.push(v.x, v.y, v.z)
          if (!i) continue
          const a = i * 6 + j,
            c = i * 6 + ((j + 1) % 6)
          idx.push(a - 6, a, c, c, c - 6, a - 6)
        }
      }
      const g = new T.BufferGeometry()
      g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      g.setIndex(idx)
      g.computeVertexNormals()
      mesh(sector, g, mat)
    }
    for (let i = 0; i < 144; i += 2) {
      const b = k * 12 + i / 12
      const { p, q } = frames[i]
      if (b < 1 || b > 142) continue
      const base = group(sector)
      base.position.copy(p)
      base.quaternion.copy(q)
      box(base, black, 0, -1.5, 0, 1.96, 0.15, 0.31)
      if (i % 24 === 0 && (b < 47 || b > 65) && (b < 107 || b > 123)) {
        drum(sector, stone, p.x, (p.y - 1.7) / 2, p.z, 0.52, p.y - 1.7, 1, 8)
        drum(sector, blue, p.x, p.y * 0.83 - 1.6, p.z, 0.68, 0.46, 0.68, 8)
      }
      // Densely spaced concert tunnels contrast with wide-open hill crests.
      const tunnel =
        (b >= 7 && b <= 13) || (b >= 39 && b <= 44) || (b >= 71 && b <= 78) || (b >= 124 && b <= 131)
      if ((tunnel && i % 6 === 0) || (i % 48 === 0 && (b <= 46 || b >= 66) && b < 141)) {
        const color = Math.round(b * 2) % 3 ? pink : blue
        const r = tunnel ? 6.3 : 9
        mesh(base, new T.TorusGeometry(r, tunnel ? 0.4 : 0.24, 5, 32), black)
        mesh(base, new T.TorusGeometry(r - (tunnel ? 0.36 : 0.21), 0.109, 5, 32), color, 0, 0, 0.095)
        for (let j = 0; j < 8; j++) {
          const a = (j * tau) / 8 + b * 0.31
          const node = group(base)
          node.rotation.z = a
          box(node, j % 2 ? blue : pink, 0, r + 0.2, 0, 0.34, 1, 0.65)
        }
      }
    }
    weld(sector)
    segments.push(sector)
  }
  return (beat) => segments.forEach((s, i) => (s.visible = Math.abs(i * 12 + 6 - beat) < 39))
}

function skyline(parent, random) {
  // A single atlas contains four districts of individually lit offices.
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 1024
  const g = canvas.getContext('2d')
  for (let n = 0; n < 4; n++) {
    const u = n * 256
    const tone = ['#55f8ff', '#ff4ba8', '#ffd386', '#bc7bff'][n]
    const grad = g.createLinearGradient(0, 0, 0, 1024)
    grad.addColorStop(0, '#3e305e')
    grad.addColorStop(1, '#0b102d')
    g.fillStyle = grad
    g.fillRect(u, 0, 256, 1024)
    for (let floor = 0; floor < 80; floor++) {
      const y = floor * 12 + 28
      g.fillStyle = '#141738'
      g.fillRect(u, y, 256, 10)
      const occupancy = random()
      for (let j = 0; j < 18; j++) {
        g.fillStyle = random() > 0.7 ? '#ffeed0' : tone
        g.globalAlpha = random() < occupancy ? 0.15 + 0.85 * random() : 0.04
        g.fillRect(u + 4 + j * 14, y + 1, 11, 7)
      }
      g.globalAlpha = 1
      if (floor % 21 === 0) {
        g.fillStyle = tone
        g.fillRect(u, y - 3, 256, 3)
      }
    }
    g.fillStyle = tone
    g.fillRect(u, 4, 256, 11)
    g.fillRect(u + 8, 0, 4, 1010)
    g.fillRect(u + 246, 0, 5, 1010)
  }
  const tex = new T.CanvasTexture(canvas)
  tex.colorSpace = T.SRGBColorSpace
  const mat = new T.MeshBasicMaterial({ map: tex })
  const tops = group(parent)
  const facades = []
  for (let i = 0; i < 4; i++) {
    const geo = new T.BoxGeometry()
    const uv = geo.attributes.uv
    for (let j = 0; j < uv.count; j++) {
      uv.setX(j, (i + 0.005 + 0.99 * uv.getX(j)) / 4)
      if (j >= 8 && j < 16) uv.setY(j, 0.011)
    }
    facades.push(geo)
  }
  const path = Array.from({ length: 289 }, (_, i) => line(i * 0.5))
  const blocks = []
  for (let j = -10; j < 69; j++)
    for (const side of [-1, 1]) {
      const z = -j * 53
      const waterway = path.filter((p) => Math.abs(p.z - z) < 66)
      const edge = Math.max(...waterway.map((p) => side * p.x), -96)
      for (let k = 0; k < 5; k++) {
        const x = side * (Math.max(-50, edge) + 49 + 83 * k + random() * 29)
        const h = 21 + (k === 0 ? 86 : 165) * random() ** 1.44 + (random() < 0.036 ? 105 : 0)
        const w = 23 + random() * 21
        if (k === 0 && random() < 0.29) continue
        blocks.push([Math.floor(random() * 4), x, h, z, w])
        if (random() > 0.59) {
          box(tops, black, x, h + 2, z, w * 0.68, 6, w * 0.65)
          if (h > 72) {
            const r = 9 + random() * 28
            box(tops, rail, x, h + r / 2, z, 0.64, r, 0.64)
            box(tops, j % 2 ? pink : blue, x, h + r, z, 0.97, 3, 0.97)
          }
        }
      }
    }
  weld(tops)
  const matrix = new T.Matrix4()
  for (const [i, geo] of facades.entries()) {
    const data = blocks.filter((row) => row[0] === i)
    const towers = new T.InstancedMesh(geo, mat, data.length)
    const reflection = new T.InstancedMesh(geo, mat.clone(), data.length)
    reflection.material.color.setHex(0x8070a7)
    const uv = geo.attributes.uv
    reflection.geometry = geo.clone()
    for (let a = 0; a < uv.count; a++) reflection.geometry.attributes.uv.setY(a, 1 - uv.getY(a))
    data.forEach(([, x, h, z, w], j) => {
      matrix.makeScale(w, h, w).setPosition(x, h / 2, z)
      towers.setMatrixAt(j, matrix)
      reflection.setMatrixAt(j, matrix.setPosition(x, -h / 2, z))
    })
    parent.add(towers, reflection)
  }
  // Only draw the river film over reflected facades. The panoramic sky
  // supplies the distant water color between buildings.
  const film = mesh(
    parent,
    new T.PlaneGeometry(1800, 4600),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { time: { value: 0 } },
      vertexShader: `varying vec3 w;void main(){w=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(w,1.);}`,
      fragmentShader: `varying vec3 w;uniform float time;void main(){
      vec2 p=w.xz;float r=sin(2.*p.y+.56*sin(.65*p.x+time)+2.*sin(.23*p.x+p.y*.24+time));
      float d=length(cameraPosition-w);
      float a=.34+.13*r+.05*sin(5.*p.y+time);
      gl_FragColor=vec4(.13,.10,.29,a*(1.-smoothstep(160.,660.,d)));
    }`,
    }),
    0,
    0,
    -1340,
  )
  film.rotation.x = -Math.PI / 2
  return (b) => (film.material.uniforms.time.value = b * beatTime)
}

export function pulseCity(root) {
  let seed = 75
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const skyMat = photo('afterglow')
  skyMat.fog = skyMat.depthWrite = false
  skyMat.side = T.BackSide
  const dome = mesh(root, new T.SphereGeometry(2040, 64, 40), skyMat)
  dome.rotation.y = -2.54
  dome.renderOrder = -100
  const city = skyline(root, random),
    track = rails(root)
  const finale = group(root)
  const last = line(144)
  finale.position.set(last.x, last.y + 13, last.z - 105)
  const fireworks = celebration(finale, 0, 0)
  // A moving pool of bars lights up along both sides of the track.
  const bars = new T.InstancedMesh(new T.BoxGeometry(), ink(0xffffff), 96)
  const matrix = new T.Matrix4(),
    color = new T.Color(),
    p = V(),
    size = V()
  bars.frustumCulled = false
  root.add(bars)
  let first = -1,
    frames = []
  return (b, eye, combo, ending, comfort) => {
    dome.position.copy(eye)
    city(b)
    track(b)
    fireworks(comfort ? -1 : ending)
    const start = Math.floor(b * 4) - 6
    if (start !== first) {
      frames = Array.from({ length: 48 }, (_, i) => train(clamp((i + start) / 4, 0.65, 143)))
      first = start
    }
    for (let i = 0; i < 96; i++) {
      const j = i >> 1,
        side = i % 2 ? 1 : -1
      const f = frames[j]
      const h =
        1 +
        Math.pow(0.5 + 0.5 * Math.sin((start + j) * 1.57 - 4.5 * b + 0.42 * side), 2) * (combo >= 12 ? 9 : 4)
      const w = (start + j) / 4
      size.set(0.26, w < 3 || w > 141 || (w > 46 && w < 65) ? 0 : h, 0.54)
      p.set(4.4 * side, h / 2 - 2, 0)
        .applyQuaternion(f.q)
        .add(f.p)
      bars.setMatrixAt(i, matrix.compose(p, f.q, size))
      color.setHex(combo >= 12 && j % 3 === 0 ? 0xffb238 : i % 2 ? 0xff369c : 0x35eaff)
      bars.setColorAt(i, color.multiplyScalar(0.24 + 0.76 * (1 - j / 48)))
    }
    bars.instanceMatrix.needsUpdate = bars.instanceColor.needsUpdate = true
  }
}

import * as THREE from './assets/three.module.min.js'
import { alpineValley, batch } from './landscape.js'
import { newTracks } from './rides.js'
import { setupSelector, icon } from './selector.js'
const $ = (id) => document.getElementById(id)
const G = 9.81
const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
let seed = 107
const rand = (a, b) => a + (b - a) * ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const Y_AXIS = V3(0, 1, 0),
  X_AXIS = V3(1, 0, 0)
const qI = new THREE.Quaternion()
const lam = (c, extra) => new THREE.MeshLambertMaterial(Object.assign({ color: c }, extra || {}))

// ---------------------------------------------------------------- renderer
const app = $('app')
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5))
renderer.setSize(innerWidth, innerHeight)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = THREE.PCFSoftShadowMap
renderer.xr.enabled = true
app.appendChild(renderer.domElement)

const scene = new THREE.Scene()
const valley = alpineValley(scene, renderer)

const riderCam = new THREE.PerspectiveCamera(78, innerWidth / innerHeight, 0.05, 2600)
const freeCam = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.5, 2600)
const rig = new THREE.Group() // the player: seat, or feet when walking
const lookPivot = new THREE.Group()
lookPivot.rotation.order = 'YXZ'
rig.add(lookPivot)
lookPivot.add(riderCam)
scene.add(rig)

// ---------------------------------------------------------------- shared materials
const MAT = {
  dark: lam(0x22242a),
  steel: lam(0xe9eef5),
  concrete: lam(0xbcb8ae),
  asphalt: lam(0x6d6864),
  wood: lam(0x8a5a35),
  cream: lam(0xf1e3c2),
  ceiling: lam(0xd9cdb4, { emissive: 0x5a5246 }),
  navy: lam(0x2c3e68),
  white: lam(0xf7f5ef),
  yellow: lam(0xffd23f),
  red: new THREE.MeshPhongMaterial({ color: 0xd8262c, shininess: 55 }),
}

// ---------------------------------------------------------------- textures

function signTexture(text, bg, fg, w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const g = c.getContext('2d')
  g.fillStyle = bg
  g.fillRect(0, 0, w, h)
  g.strokeStyle = fg
  g.lineWidth = h * 0.05
  g.strokeRect(h * 0.1, h * 0.1, w - h * 0.2, h - h * 0.2)
  g.fillStyle = fg
  g.font = `italic 900 ${h * 0.44}px Arial,sans-serif`
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.fillText(text, w / 2, h / 2 + h * 0.03, w * 0.88)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
function stripeTexture(color) {
  const c = document.createElement('canvas')
  c.width = 128
  c.height = 32
  const g = c.getContext('2d')
  for (let i = 0; i < 8; i++) {
    g.fillStyle = i % 2 ? '#fff7ea' : color
    g.fillRect(i * 16, 0, 16, 32)
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  t.repeat.set(3, 1)
  return t
}

// ---------------------------------------------------------------- building helpers
function box(w, h, d, x, y, z, mat, parent, shadow) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  m.position.set(x, y, z)
  m.castShadow = shadow !== false
  m.receiveShadow = shadow !== false
  ;(parent || scene).add(m)
  return m
}
function cyl(rt, rb, h, x, y, z, mat, parent, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  ;(parent || scene).add(m)
  return m
}
function strut(from, to, r, mat, parent) {
  const d = to.clone().sub(from)
  const len = d.length()
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat)
  m.position.copy(from).addScaledVector(d, 0.5)
  m.quaternion.setFromUnitVectors(Y_AXIS, d.normalize())
  m.castShadow = true
  ;(parent || scene).add(m)
  return m
}
function seatMarker(parent, x, y, z, ry) {
  const o = new THREE.Object3D()
  o.position.set(x, y, z)
  o.rotation.y = ry || 0
  parent.add(o)
  return o
}
function mergeGeos(geos) {
  const pos = [],
    nor = [],
    idx = []
  let base = 0
  for (const g of geos) {
    const p = g.attributes.position.array,
      n = g.attributes.normal.array,
      ix = g.index.array
    for (let i = 0; i < p.length; i++) {
      pos.push(p[i])
      nor.push(n[i])
    }
    for (let i = 0; i < ix.length; i++) idx.push(ix[i] + base)
    base += p.length / 3
    g.dispose()
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  geo.setIndex(idx)
  return geo
}
const bx = (w, h, d, x, y, z) => {
  const g = new THREE.BoxGeometry(w, h, d)
  g.translate(x, y, z)
  return g
}

// ---------------------------------------------------------------- track element generators (local coordinates)
function loopPts(cx, cy, cz, r, xShift, dirZ, segs) {
  const p = []
  for (let k = 0; k <= segs; k++) {
    const th = (k / 12) * Math.PI * 2
    const rr = r * (1 + (0.4 * (1 + Math.cos(th))) / 2)
    p.push(V3(cx + (xShift * k) / 12, cy - rr * Math.cos(th), cz + dirZ * rr * Math.sin(th)))
  }
  return p
}
function rollPts(ax, ay, az, dirZ, length, phase0, turns, r, n) {
  const p = []
  for (let k = 0; k <= n; k++) {
    const t = k / n
    const ph = ((phase0 + turns * 360 * t) * Math.PI) / 180
    p.push(V3(ax + r * Math.cos(ph), ay + r * Math.sin(ph), az + dirZ * length * t))
  }
  return p
}
function helixPts(cx, cz, r, phi0, phi1, y0, y1, step) {
  const p = []
  const n = Math.round(Math.abs(phi1 - phi0) / step)
  for (let k = 0; k <= n; k++) {
    const f = k / n
    const phi = ((phi0 + (phi1 - phi0) * f) * Math.PI) / 180
    p.push(V3(cx + r * Math.cos(phi), y0 + (y1 - y0) * f, cz + r * Math.sin(phi)))
  }
  return p
}

const [redline, afterburn, drift] = newTracks(V3, loopPts, helixPts)
const COASTERS = [
  redline,
  {
    name: 'Skyhawk',
    key: 'sky',
    offset: { x: 0, z: 0 },
    vLift: 4.0,
    brakeLen: 55,
    inversions: 1,
    mats: {
      rail: 0x1366ff,
      spine: 0x1f4fd6,
      tie: 0x2b3a5c,
      support: 0xcbd4de,
      body: 0xffbd00,
      trim: 0x153cad,
      seat: 0x1b2a44,
    },
    sign: { text: 'SKYHAWK', bg: '#1b2a44', fg: '#ffd23f', roof: 0xd8262c, post: 0x2c3e68 },
    pts: [
      V3(0, 3, -30),
      V3(0, 3, -10),
      V3(0, 3, 10),
      V3(0, 5, 25),
      V3(0, 14, 50),
      V3(0, 26, 80),
      V3(0, 38, 110),
      V3(0, 42, 128),
      V3(3, 30, 143),
      V3(8, 12, 152),
      V3(14, 4, 165),
      V3(30, 8, 178),
      V3(48, 24, 186),
      V3(66, 8, 190),
      V3(86, 4, 186),
      V3(104, 6, 170),
      V3(112, 5, 148),
      V3(110, 3, 126),
      ...loopPts(110, 18.4, 100, 11, 4, -1, 12),
      V3(114, 3, 84),
      V3(112, 5, 66),
      V3(108, 20, 50),
      V3(100, 12, 36),
      V3(86, 5, 28),
      V3(68, 4, 30),
      V3(48, 8, 38),
      V3(28, 4, 44),
      V3(8, 3, 46),
      V3(-16, 5, 44),
      V3(-38, 10, 30),
      V3(-50, 13, 8),
      V3(-52, 14, -20),
      ...helixPts(-26, -60, 26, -540, 0, 14, 4, 30),
      V3(0, 3, -45),
    ],
    zones: [
      { from: [3, 30, 143], to: [14, 4, 165], text: 'First drop' },
      { from: [30, 8, 178], to: [66, 8, 190], text: 'Airtime!' },
      { from: [110, 3, 126], to: [114, 3, 84], text: 'Vertical loop!' },
      { from: [-52, 14, -60], to: [-3, 10, -73], text: 'Helix' },
    ],
  },
  {
    name: 'Blackwing',
    key: 'wing',
    offset: { x: 190, z: -60 },
    vLift: 4.5,
    brakeLen: 100,
    inversions: 5,
    mats: {
      rail: 0x8625dc,
      spine: 0x4b1d7a,
      tie: 0x2a2233,
      support: 0x6a6f7c,
      body: 0x1a1a22,
      trim: 0xa76bff,
      seat: 0x2a2436,
    },
    sign: { text: 'BLACKWING', bg: '#1a1220', fg: '#a76bff', roof: 0x2a1f3d, post: 0x1a1a22 },
    pts: [
      V3(0, 3, -30),
      V3(0, 3, -10),
      V3(0, 3, 10),
      V3(0, 5, 25),
      V3(0, 16, 50),
      V3(0, 30, 75),
      V3(0, 44, 100),
      V3(0, 50, 118),
      V3(3, 38, 132),
      V3(8, 14, 142),
      V3(14, 4, 156),
      V3(15, 3, 178),
      ...loopPts(16, 19.8, 200, 12, 4, 1, 12),
      V3(20, 3, 214),
      ...loopPts(20, 21.2, 232, 13, 17, 1, 6),
      ...rollPts(28.5, 30.7, 228, -1, 28, 90, 0.5, 3.5, 8),
      V3(29, 18, 182),
      V3(27, 9, 165),
      V3(24, 14, 152),
      ...rollPts(22, 22.5, 142, -1, 46, 270, 1, 1.8, 14),
      V3(22, 13, 86),
      V3(22, 8, 77),
      ...rollPts(22, 9.5, 70, -1, 96, 270, 2, 3.5, 20),
      V3(22, 5, -45),
      V3(22, 4, -62),
      V3(18.8, 3.5, -69.8),
      V3(11, 3.2, -73),
      V3(3.2, 3, -69.8),
      V3(0, 3, -62),
      V3(0, 3, -45),
    ],
    zones: [
      { from: [3, 38, 132], to: [14, 4, 156], text: 'First drop' },
      { from: [15, 3, 178], to: [20, 3, 212], text: 'Vertical loop!' },
      { from: [20, 3, 216], to: [28.5, 27, 200], text: 'Immelmann!' },
      { from: [22, 20.7, 142], to: [22, 20.7, 96], text: 'Zero-G roll!' },
      { from: [22, 6, 72], to: [22, 6, -26], text: 'Double corkscrew!' },
    ],
  },
  afterburn,
  drift,
]

// ---------------------------------------------------------------- coaster builder
function buildCoaster(cfg) {
  const ox = cfg.offset.x,
    oz = cfg.offset.z
  const pts = cfg.pts.map((p) => V3(p.x + ox, p.y, p.z + oz))
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal')
  curve.arcLengthDivisions = 8000
  const L = curve.getLength(),
    M = 4096,
    ds = L / M
  const P = [],
    T = []
  for (let i = 0; i < M; i++) {
    const u = i / M
    P.push(curve.getPointAt(u))
    T.push(curve.getTangentAt(u).normalize())
  }
  const nearest = (x, y, z) => {
    x += ox
    z += oz
    let best = 0,
      bd = 1e12
    for (let i = 0; i < M; i++) {
      const d = (P[i].x - x) ** 2 + (P[i].y - y) ** 2 + (P[i].z - z) ** 2
      if (d < bd) {
        bd = d
        best = i
      }
    }
    return best
  }
  const iStop = nearest(0, 3, -10)
  let iLiftStart = iStop
  while (P[iLiftStart].y < 3.7) iLiftStart++
  let iCrest = iLiftStart
  for (let i = iLiftStart; i < M * 0.3; i++) if (P[i].y > P[iCrest].y) iCrest = i
  const iBrake = Math.floor((L - cfg.brakeLen) / ds)
  const sStop = iStop * ds

  const spd = new Float32Array(M)
  const vStation = 5.5,
    vMin = 2.2,
    loss = 0.15
  let E = G * P[iCrest].y + 0.5 * cfg.vLift * cfg.vLift
  for (let i = 0; i < M; i++) {
    if (cfg.launch && i <= iCrest) {
      const d = Math.max(0, i * ds - sStop - 12)
      spd[i] = Math.sqrt(
        Math.max(25, Math.min(cfg.launch ** 2, vStation ** 2 + 12 * d) - 2 * G * (P[i].y - 3)),
      )
      E = G * P[i].y + 0.5 * spd[i] ** 2
    } else if (i <= iLiftStart) spd[i] = vStation
    else if (i <= iCrest) spd[i] = cfg.vLift
    else {
      E -= loss * ds
      let v2 = 2 * (E - G * P[i].y)
      if (v2 < vMin * vMin) {
        v2 = vMin * vMin
        E = G * P[i].y + 0.5 * v2
      }
      spd[i] = Math.sqrt(v2)
    }
  }
  const vBrakeIn = spd[iBrake]
  for (let i = iBrake; i < M; i++) {
    const f = (i - iBrake) / (M - 1 - iBrake)
    const k = f * f * (3 - 2 * f)
    spd[i] = vBrakeIn + (vStation - vBrakeIn) * k
  }
  let vMax = 0
  for (let i = 0; i < M; i++) vMax = Math.max(vMax, spd[i])

  // apparent "up" = gravity + centripetal acceleration; gives banking, loops and rolls from the sampled speed profile
  let Ax = new Float32Array(M),
    Ay = new Float32Array(M),
    Az = new Float32Array(M)
  for (let i = 0; i < M; i++) {
    const ip = (i + 1) % M,
      im = (i + M - 1) % M
    const v2 = spd[i] * spd[i]
    Ax[i] = (v2 * (T[ip].x - T[im].x)) / (2 * ds)
    Ay[i] = G + (v2 * (T[ip].y - T[im].y)) / (2 * ds)
    Az[i] = (v2 * (T[ip].z - T[im].z)) / (2 * ds)
  }
  const smooth = (a, W) => {
    const o = new Float32Array(M)
    let sum = 0
    for (let k = -W; k <= W; k++) sum += a[(k + M) % M]
    for (let i = 0; i < M; i++) {
      o[i] = sum / (2 * W + 1)
      sum += a[(i + W + 1) % M] - a[(i - W + M) % M]
    }
    return o
  }
  const w = Math.round(4.2 / ds)
  for (let pass = 0; pass < 3; pass++) {
    Ax = smooth(Ax, w)
    Ay = smooth(Ay, w)
    Az = smooth(Az, w)
  }
  const wing = cfg.key === 'wing'
  const nearestWing = wing ? nearest(15, 3, 178) : 0
  const exit = wing ? nearest(28.5, 34.2, 232) : 0
  const roll = (lo, hi) => ({ start: nearest(...lo), end: nearest(...hi) })
  const rolls = wing ? [roll([22, 20.7, 142], [22, 20.7, 96]), roll([22, 6, 70], [22, 6, -26])] : []
  const N = [],
    B = []
  let prevN = V3(0, 1, 0)
  for (let i = 0; i < M; i++) {
    const a = V3(Ax[i], Ay[i], Az[i])
    const t = T[i]
    a.addScaledVector(t, -a.dot(t))
    // Preserve upright airtime over hills. Allow full normal rotation only inside inversions.
    const local = P[i].z - oz
    const invert =
      (wing && i > nearestWing && i < exit) ||
      (cfg.key === 'sky' && P[i].x > 106 && local < 125 && local > 76) ||
      (cfg.key === 'bolt' && P[i].x - ox > 94 && local > 110 && local < 170)
    if (!invert) {
      const up = Y_AXIS.clone().addScaledVector(t, -t.y).normalize()
      a.addScaledVector(up, Math.max(0, 9 - a.dot(up)))
      // Authored rolls stay continuous through weightless sections.
      if (wing && i >= exit && local > -36) {
        const phase = (r) => clamp((i - r.start) / (r.end - r.start), 0, 1)
        const k = clamp((232 - local) / 32, 0, 1)
        const angle = Math.PI * (1 + k + 2 * phase(rolls[0]) + 4 * phase(rolls[1]))
        a.copy(up).applyAxisAngle(t, angle)
      }
    }
    if (a.lengthSq() < 1e-6) {
      a.copy(prevN).addScaledVector(t, -prevN.dot(t))
    }
    a.normalize()
    N.push(a)
    B.push(V3().crossVectors(t, a).normalize())
    prevN = a
  }
  // Smooth the unwrapped banking angle relative to a parallel transported frame.
  const frames = [N[0].clone()],
    rollAngles = new Float32Array(M)
  for (let i = 1; i < M; i++) {
    const up = frames[i - 1]
      .clone()
      .applyQuaternion(new THREE.Quaternion().setFromUnitVectors(T[i - 1], T[i]))
    frames.push(up)
    let angle = Math.atan2(up.clone().cross(N[i]).dot(T[i]), up.dot(N[i]))
    angle += 2 * Math.PI * Math.round((rollAngles[i - 1] - angle) / (2 * Math.PI))
    rollAngles[i] = angle
  }
  for (let pass = 0; pass < 3; pass++) {
    const src = rollAngles.slice()
    for (let i = 1; i < M - 1; i++) {
      const radius = Math.min(i, M - i - 1, Math.round((2 + spd[i] * 0.19) / ds))
      let sum = 0
      for (let j = i - radius; j <= i + radius; j++) sum += src[j]
      rollAngles[i] = sum / (radius * 2 + 1)
    }
  }
  for (let i = 0; i < M; i++) {
    N[i].copy(frames[i]).applyAxisAngle(T[i], rollAngles[i])
    B[i].crossVectors(T[i], N[i]).normalize()
  }
  const posA = new Float32Array(M * 3),
    quatA = new Float32Array(M * 4),
    gA = new Float32Array(M),
    latA = new Float32Array(M)
  {
    const m = new THREE.Matrix4(),
      q = new THREE.Quaternion(),
      qp = new THREE.Quaternion()
    for (let i = 0; i < M; i++) {
      m.makeBasis(B[i], N[i], T[i].clone().negate())
      q.setFromRotationMatrix(m)
      if (i > 0 && q.dot(qp) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
      qp.copy(q)
      posA[i * 3] = P[i].x
      posA[i * 3 + 1] = P[i].y
      posA[i * 3 + 2] = P[i].z
      quatA[i * 4] = q.x
      quatA[i * 4 + 1] = q.y
      quatA[i * 4 + 2] = q.z
      quatA[i * 4 + 3] = q.w
      gA[i] = Math.hypot(Ax[i], Ay[i], Az[i]) / G
      latA[i] = Math.hypot(Ax[i], Ay[i] - G, Az[i])
    }
  }
  const tmp4 = new Float32Array(4)
  const sampleAt = (s, outP, outQ) => {
    let f = s / ds
    let i = Math.floor(f)
    const a = f - i
    i = ((i % M) + M) % M
    const j = (i + 1) % M
    outP.set(
      posA[i * 3] + (posA[j * 3] - posA[i * 3]) * a,
      posA[i * 3 + 1] + (posA[j * 3 + 1] - posA[i * 3 + 1]) * a,
      posA[i * 3 + 2] + (posA[j * 3 + 2] - posA[i * 3 + 2]) * a,
    )
    THREE.Quaternion.slerpFlat(tmp4, 0, quatA, i * 4, quatA, j * 4, a)
    outQ.set(tmp4[0], tmp4[1], tmp4[2], tmp4[3])
  }
  const arrAt = (arr, s) => {
    let f = s / ds
    let i = Math.floor(f)
    const a = f - i
    i = ((i % M) + M) % M
    return arr[i] + (arr[(i + 1) % M] - arr[i]) * a
  }
  const idxAt = (s) => ((Math.floor(s / ds) % M) + M) % M

  const paint = (color) => new THREE.MeshStandardMaterial({ color, metalness: 0.34, roughness: 0.28 })
  const mats = {
    rail: paint(cfg.mats.rail),
    spine: paint(cfg.mats.spine),
    tie: lam(cfg.mats.tie),
    support: lam(cfg.mats.support),
    foot: lam(0x8d949c),
    body: paint(cfg.mats.body),
    trim: lam(cfg.mats.trim),
    seat: lam(cfg.mats.seat),
  }
  const rails = [],
    ties = []
  function tube(offR, offU, radius, sides, stride, mat) {
    const rings = Math.floor(M / stride)
    const pos = new Float32Array(rings * sides * 3),
      nor = new Float32Array(rings * sides * 3)
    const idx = new Uint32Array(rings * sides * 6)
    const c = new THREE.Vector3(),
      d = new THREE.Vector3()
    let o = 0
    for (let r = 0; r < rings; r++) {
      const i = r * stride
      c.copy(P[i]).addScaledVector(B[i], offR).addScaledVector(N[i], offU)
      for (let k = 0; k < sides; k++) {
        const a = (k / sides) * Math.PI * 2
        d.copy(B[i]).multiplyScalar(Math.cos(a)).addScaledVector(N[i], Math.sin(a))
        pos[o] = c.x + d.x * radius
        pos[o + 1] = c.y + d.y * radius
        pos[o + 2] = c.z + d.z * radius
        nor[o] = d.x
        nor[o + 1] = d.y
        nor[o + 2] = d.z
        o += 3
      }
    }
    let n = 0
    for (let r = 0; r < rings; r++) {
      const rn = (r + 1) % rings
      for (let k = 0; k < sides; k++) {
        const kn = (k + 1) % sides
        const a = r * sides + k,
          b = r * sides + kn,
          c2 = rn * sides + k,
          d2 = rn * sides + kn
        idx[n++] = a
        idx[n++] = c2
        idx[n++] = b
        idx[n++] = b
        idx[n++] = c2
        idx[n++] = d2
      }
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3))
    g.setIndex(new THREE.BufferAttribute(idx, 1))
    const mesh = new THREE.Mesh(g, mat)
    mesh.castShadow = true
    mesh.receiveShadow = true
    scene.add(mesh)
    // Keep the full cross-section but use every fourth ring beyond the near field.
    const far = []
    for (let r = 0; r < rings; r += 4)
      for (let k = 0; k < sides; k++) {
        const a = r * sides,
          b = ((r + 4) % rings) * sides,
          next = (k + 1) % sides
        far.push(a + k, b + k, a + next, a + next, b + k, b + next)
      }
    const distant = g.clone()
    distant.setIndex(far)
    rails.push({ mesh, near: g, distant })
    mesh.userData.dynamic = true
  }
  tube(-0.6, -0.2, 0.094, 8, 4, mats.rail)
  tube(0.6, -0.2, 0.094, 8, 4, mats.rail)
  tube(0, -0.75, 0.2, 6, 4, mats.spine)
  const glow = new THREE.MeshBasicMaterial({
    color: cfg.key === 'wing' ? 0xec99ff : cfg.launch ? 0xffdd72 : 0xfff1ca,
  })
  if (cfg.key === 'wing' || cfg.launch) {
    for (const x of [-0.71, 0.71]) tube(x, -0.2, 0.023, 4, 4, glow)
  }
  if (cfg.launch) {
    const arch = new THREE.TorusGeometry(3, 0.18, 6, 32)
    const strip = new THREE.TorusGeometry(2.81, 0.055, 5, 32)
    for (let j = 0; j < 12; j++) {
      for (const [geo, mat] of [
        [arch, MAT.dark],
        [strip, glow],
      ]) {
        const ring = new THREE.Mesh(geo, mat)
        ring.position.set(ox, 4, oz + 17 + j * 6.7)
        scene.add(ring)
      }
    }
  }
  function instAlong(geo, mat, stride, offU) {
    const idxs = []
    for (let i = 0; i < M; i += stride) idxs.push(i)
    const im = new THREE.InstancedMesh(geo, mat, idxs.length)
    const m = new THREE.Matrix4(),
      p = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      one = V3(1, 1, 1)
    idxs.forEach((i, n) => {
      p.copy(P[i]).addScaledVector(N[i], offU)
      q.set(quatA[i * 4], quatA[i * 4 + 1], quatA[i * 4 + 2], quatA[i * 4 + 3])
      m.compose(p, q, one)
      im.setMatrixAt(n, m)
    })
    im.castShadow = true
    im.receiveShadow = true
    scene.add(im)
    ties.push(im)
  }
  instAlong(new THREE.BoxGeometry(1.36, 0.08, 0.16), mats.tie, 8, -0.32)
  instAlong(new THREE.BoxGeometry(0.16, 0.46, 0.16), mats.tie, 8, -0.55)
  {
    const idxs = []
    for (let i = 0; i < M; i += 40) {
      if (N[i].y > 0.45 && P[i].y > 1.4) {
        const pt = P[i]
        if (
          !P.some((p, j) => j % 4 === 0 && p.y < pt.y - 2.4 && (p.x - pt.x) ** 2 + (p.z - pt.z) ** 2 < 6.25)
        )
          idxs.push(i)
      }
    }
    const sg = new THREE.CylinderGeometry(1, 1, 1, 10)
    sg.translate(0, 0.5, 0)
    const fg = new THREE.BoxGeometry(1.6, 0.4, 1.6)
    fg.translate(0, 0.2, 0)
    const sup = new THREE.InstancedMesh(sg, mats.support, idxs.length),
      foot = new THREE.InstancedMesh(fg, mats.foot, idxs.length)
    const m = new THREE.Matrix4()
    idxs.forEach((i, n) => {
      const sp = P[i].clone().addScaledVector(N[i], -0.75)
      const h = sp.y
      const r = 0.22 + h * 0.007
      m.compose(V3(sp.x, 0, sp.z), qI, V3(r, h, r))
      sup.setMatrixAt(n, m)
      m.compose(V3(sp.x, 0, sp.z), qI, V3(1, 1, 1))
      foot.setMatrixAt(n, m)
    })
    sup.castShadow = true
    sup.receiveShadow = true
    foot.receiveShadow = true
    scene.add(sup, foot)
  }

  {
    const sx = ox,
      sz = oz - 10
    const roof = lam(cfg.sign.roof),
      post = lam(cfg.sign.post)
    box(3.4, 2.6, 46, sx - 2.7, 1.3, sz, MAT.concrete)
    box(3.4, 2.6, 46, sx + 2.7, 1.3, sz, MAT.concrete)
    for (const x of [-4.2, 4.2])
      for (const z of [-20, 0, 20]) cyl(0.22, 0.22, 8.2, sx + x, 4.1, sz + z, MAT.steel, null, 8)
    box(10.4, 0.5, 48.4, sx, 8.3, sz, roof)
    box(10, 0.08, 48, sx, 8.0, sz, MAT.ceiling)
    box(10.8, 0.35, 0.3, sx, 8.2, sz - 24.2, MAT.cream)
    box(10.8, 0.35, 0.3, sx, 8.2, sz + 24.2, MAT.cream)
    box(9.4, 2.6, 0.4, sx, 9.9, sz - 24, post)
    const sign = new THREE.Mesh(
      new THREE.PlaneGeometry(9, 2.2),
      new THREE.MeshLambertMaterial({
        map: signTexture(cfg.sign.text, cfg.sign.bg, cfg.sign.fg, 1024, 256),
      }),
    )
    sign.position.set(sx, 9.9, sz - 24.3)
    sign.rotation.y = Math.PI
    scene.add(sign)
    for (let i = 0; i < 10; i++) {
      box(0.08, 1.1, 0.08, sx + 4.6, 3.15, sz - 22 + i * 4.8, MAT.steel)
      box(0.08, 1.1, 0.08, sx - 4.6, 3.15, sz - 22 + i * 4.8, MAT.steel)
    }
    box(0.06, 0.06, 46, sx + 4.6, 3.7, sz, MAT.steel)
    box(0.06, 0.06, 46, sx - 4.6, 3.7, sz, MAT.steel)
  }

  // Platform edge strips, boarding gates, canopy lights and roof trusses.
  for (const side of [-1, 1]) {
    const x = ox + side * 2.8
    box(0.14, 0.035, 45, ox + side * 1.24, 2.61, oz - 10, MAT.yellow)
    box(0.18, 0.1, 44, x, 7.88, oz - 10, glow)
    box(0.18, 0.1, 44, ox + side * 1.6, 7.88, oz - 10, glow)
    for (let j = 0; j < 15; j++) {
      const z = oz - 31 + j * 3
      box(0.14, 1.32, 0.14, x, 3.23, z, MAT.dark)
      box(0.085, 0.08, 1.45, x, 3.82, z + 0.71, MAT.steel)
      box(0.08, 0.45, 1.45, x, 3.41, z + 0.71, mats.body)
      box(0.12, 0.22, 3, ox + side * 4.2, 6.9, z, MAT.steel)
      box(0.08, 0.1, 2.85, x, 3.0, z + 1.44, MAT.dark)
    }
    for (let j = 0; j <= 7; j++) {
      const z = oz - 31 + 6 * j
      box(0.22, 5.45, 0.22, ox + side * 4.2, 5.325, z, MAT.dark)
      box(4.95, 0.19, 0.22, ox + side * 2.48, 7.73, z, MAT.dark)
      strut(V3(ox + side * 4.2, 6, z), V3(ox + side * 2.4, 7.72, z), 0.075, MAT.steel)
    }
  }
  const carGeo = (front) => {
    const body = [
      bx(1.7, 0.1, 2.5, 0, 0.15, -0.25),
      bx(0.08, 0.72, 2.5, -0.85, 0.55, -0.25),
      bx(0.08, 0.72, 2.5, 0.85, 0.55, -0.25),
      bx(1.7, 0.72, 0.08, 0, 0.55, 1.0),
      bx(1.7, 0.6, 0.08, 0, 0.45, -1.5),
    ]
    const trim = [
      bx(0.14, 0.1, 2.54, -0.85, 0.93, -0.25),
      bx(0.14, 0.1, 2.54, 0.85, 0.93, -0.25),
      bx(1.74, 0.1, 0.14, 0, 0.93, 1.0),
      bx(1.74, 0.1, 0.14, 0, 0.78, -1.5),
    ]
    if (front) {
      body.push(bx(1.4, 0.42, 0.7, 0, 0.36, -1.85))
      trim.push(bx(1.0, 0.12, 0.5, 0, 0.62, -1.75))
    }
    const seat = [],
      dark = []
    for (const x of [-0.42, 0.42]) {
      seat.push(bx(0.72, 0.14, 0.62, x, 0.5, 0), bx(0.72, 0.95, 0.12, x, 1.0, 0.34))
      dark.push(
        bx(0.42, 0.32, 0.16, x, 1.5, 0.32),
        bx(0.6, 0.07, 0.07, x, 0.86, -0.42),
        bx(0.06, 0.42, 0.06, x - 0.27, 0.66, -0.42),
        bx(0.06, 0.42, 0.06, x + 0.27, 0.66, -0.42),
      )
    }
    for (const x of [-0.6, 0.6])
      for (const z of [-1.0, 0.7]) {
        const w = new THREE.CylinderGeometry(0.14, 0.14, 0.12, 12)
        w.rotateZ(Math.PI / 2)
        w.translate(x, -0.2, z)
        dark.push(w)
      }
    return { body: mergeGeos(body), trim: mergeGeos(trim), seat: mergeGeos(seat), dark: mergeGeos(dark) }
  }
  const geoFront = carGeo(true),
    geoRest = carGeo(false)
  const cars = []
  for (let c = 0; c < 5; c++) {
    const g = new THREE.Group()
    const gs = c === 0 ? geoFront : geoRest
    for (const [k, mat] of [
      ['body', mats.body],
      ['trim', mats.trim],
      ['seat', mats.seat],
      ['dark', MAT.dark],
    ]) {
      const m = new THREE.Mesh(gs[k], mat)
      m.castShadow = false
      g.add(m)
    }
    if (c === 0) {
      const bar = paint(0xb9c1c4)
      for (const x of [-0.42, 0.42]) {
        for (const side of [-1, 1])
          strut(V3(x + side * 0.23, 0.53, -1.24), V3(x + side * 0.23, 0.87, -1.04), 0.024, bar, g)
        strut(V3(x - 0.23, 0.87, -1.04), V3(x + 0.23, 0.87, -1.04), 0.027, bar, g)
        strut(V3(x - 0.16, 0.87, -1.04), V3(x + 0.16, 0.87, -1.04), 0.035, MAT.dark, g)
        box(0.66, 0.19, 0.04, x, 0.59, -1.445, MAT.dark, g)
        box(0.48, 0.023, 0.045, x, 0.64, -1.44, glow, g)
        for (let j = -2; j <= 2; j++) box(0.07, 0.017, 0.045, x + j * 0.1, 0.571, -1.44, mats.trim, g)
        for (const edge of [-1, 1]) {
          const xx = x + edge * 0.23
          box(0.105, 0.15, 0.09, xx, 0.51, -1.27, MAT.dark, g)
          cyl(0.027, 0.027, 0.045, xx, 0.52, -1.207, bar, g).rotation.x = Math.PI / 2
        }
      }
      batch(g)
    }
    scene.add(g)
    cars.push(g)
  }

  const zones = cfg.zones.map((z) => ({
    i0: nearest(...z.from) - 12,
    i1: nearest(...z.to) + 12,
    text: z.text,
  }))
  const c = {
    name: cfg.name,
    key: cfg.key,
    L,
    ds,
    M,
    P,
    spd,
    gA,
    latA,
    sStop,
    iLiftStart,
    iCrest,
    iBrake,
    cars,
    zones,
    s: sStop,
    v: 0,
    hold: 0,
    laps: 0,
    launch: !!cfg.launch,
    maxH: Math.round(P[iCrest].y - 3),
    vMax,
    inversions: cfg.inversions,
    sampleAt,
    arrAt,
    idxAt,
  }
  const samples = P.filter((_, i) => i % 64 === 0)
  c.detail = function (eye) {
    const near = samples.some((p) => p.distanceToSquared(eye) < 130 * 130)
    for (const rail of rails) rail.mesh.geometry = near ? rail.near : rail.distant
    for (const tie of ties) tie.visible = near
  }
  c.update = function (dt) {
    if (c.hold > 0) {
      c.hold -= dt
      c.v = 0
      return
    }
    let target = arrAt(spd, c.s)
    if (c.s < sStop) target = Math.min(target, Math.sqrt(0.16 + 3.2 * (sStop - c.s)))
    c.v = Math.min(target, c.v + 12 * dt)
    const prev = c.s
    c.s += c.v * dt
    if (c.s >= L) c.s -= L
    if (prev < sStop && c.s >= sStop) {
      c.hold = 5
      c.v = 0
      c.s = sStop
      c.laps++
    }
  }
  c.place = function () {
    for (let k = 0; k < cars.length; k++) {
      let sc = c.s - k * 3.0
      if (sc < 0) sc += L
      sampleAt(sc, cars[k].position, cars[k].quaternion)
    }
  }
  c.onLift = (i) => !cfg.launch && c.hold <= 0 && i > iLiftStart && i <= iCrest
  c.msg = function (i) {
    if (c.hold > 0) return 'Boarding — dispatch in ' + Math.ceil(c.hold) + 's'
    if (cfg.launch && i >= iStop && i < iCrest) return 'Magnetic launch'
    if (i < iStop) return 'Brake run'
    if (i < iLiftStart) return 'Leaving the station'
    if (i < iCrest - 30) return 'Climbing the lift hill…'
    if (i < iCrest + 35) return 'Here we go!'
    for (const z of zones) if (i >= z.i0 && i <= z.i1) return z.text
    if (i >= iBrake) return 'Brake run'
    return ''
  }
  c.reset = function (holdFor) {
    c.s = sStop
    c.v = 0
    c.hold = holdFor
  }
  return c
}
const coasters = COASTERS.map(buildCoaster)

// ---------------------------------------------------------------- flat rides
function buildFerris(x, z) {
  const R = 22,
    H = 26,
    n = 16
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  scene.add(g)
  for (const sx of [-2.6, 2.6])
    for (const sz of [-10, 10]) strut(V3(sx, 0, sz), V3(sx, H, 0), 0.45, MAT.navy, g)
  for (const sx of [-2.6, 2.6]) box(4, 0.6, 24, sx, 0.3, 0, MAT.concrete, g)
  cyl(0.5, 0.5, 7, 0, H, 0, MAT.steel, g, 10).rotation.z = Math.PI / 2
  const wheel = new THREE.Group()
  wheel.position.y = H
  g.add(wheel)
  for (const sx of [-1.6, 1.6]) {
    const rim = new THREE.Mesh(new THREE.TorusGeometry(R, 0.32, 8, 72), MAT.steel)
    rim.rotation.y = Math.PI / 2
    rim.position.x = sx
    rim.castShadow = true
    wheel.add(rim)
    const rim2 = new THREE.Mesh(new THREE.TorusGeometry(R * 0.35, 0.25, 8, 36), MAT.steel)
    rim2.rotation.y = Math.PI / 2
    rim2.position.x = sx
    wheel.add(rim2)
  }
  const sg = new THREE.CylinderGeometry(0.11, 0.11, R, 6)
  sg.translate(0, R / 2, 0)
  const spokes = new THREE.InstancedMesh(sg, MAT.steel, n * 2)
  const m = new THREE.Matrix4(),
    q = new THREE.Quaternion()
  for (let j = 0; j < n * 2; j++) {
    const sx = j < n ? -1.6 : 1.6
    q.setFromAxisAngle(X_AXIS, ((j % n) / n) * Math.PI * 2)
    m.compose(V3(sx, 0, 0), q, V3(1, 1, 1))
    spokes.setMatrixAt(j, m)
  }
  spokes.castShadow = true
  wheel.add(spokes)
  // open bench carriages with a high canopy: nothing sits between a rider's eyes and the view
  const gondolas = []
  const cols = [0xff5a2e, 0xffd23f, 0x35b0e8, 0x7bd389]
  for (let j = 0; j < n; j++) {
    const gg = new THREE.Group()
    const col = lam(cols[j % 4])
    cyl(0.08, 0.08, 0.5, 0, -0.15, 0, MAT.dark, gg, 6)
    box(2.3, 0.12, 1.6, 0, -0.05, 0, col, gg) // canopy, well above head height
    for (const px of [-1.05, 1.05]) box(0.08, 0.75, 0.08, px, -0.485, -0.8, MAT.dark, gg)
    box(2.2, 0.14, 1.7, 0, -1.62, 0, MAT.dark, gg) // floor
    box(2.2, 0.72, 0.12, 0, -1.22, -0.82, col, gg) // bench back
    box(2.0, 0.12, 0.55, 0, -1.32, -0.35, MAT.dark, gg) // bench
    box(0.1, 0.42, 1.7, 1.05, -1.38, 0, col, gg)
    box(0.1, 0.42, 1.7, -1.05, -1.38, 0, col, gg)
    box(2.2, 0.09, 0.09, 0, -1.12, 0.82, MAT.steel, gg) // lap bar
    g.add(gg)
    gondolas.push(gg)
  }
  // sitting on the bench of gondola 0, looking out over the lap bar across the park
  const seat = seatMarker(gondolas[0], 0, -0.78, -0.3, Math.PI)
  return { wheel, gondolas, R, H, n, seat }
}
function buildCarousel(x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  scene.add(g)
  cyl(8.2, 8.6, 0.7, 0, 0.35, 0, MAT.cream, g, 32)
  const spin = new THREE.Group()
  spin.position.y = 0.7
  g.add(spin)
  cyl(7.4, 7.4, 0.3, 0, 0.15, 0, MAT.wood, spin, 32)
  cyl(0.5, 0.6, 6.5, 0, 3.4, 0, MAT.yellow, spin, 10)
  const roof = new THREE.Mesh(new THREE.ConeGeometry(8.8, 3.4, 16), MAT.red)
  roof.position.y = 8.2
  roof.castShadow = true
  spin.add(roof)
  cyl(8.8, 8.8, 0.5, 0, 6.6, 0, MAT.cream, spin, 32)
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.7, 12, 8), MAT.yellow)
  ball.position.y = 10.2
  spin.add(ball)
  const horses = []
  const cols = [0xffffff, 0x35b0e8, 0xff5a2e, 0x7bd389, 0xffd23f, 0xe8b0e0]
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2
    const r = 5.6
    const hx = Math.cos(a) * r,
      hz = Math.sin(a) * r
    cyl(0.06, 0.06, 6.3, hx, 3.3, hz, MAT.yellow, spin, 6)
    const h = new THREE.Group()
    h.position.set(hx, 1.3, hz)
    h.rotation.y = -a
    const mat = lam(cols[j % 6])
    box(0.5, 0.6, 1.3, 0, 0, 0, mat, h)
    box(0.32, 0.5, 0.45, 0, 0.45, -0.6, mat, h)
    box(0.28, 0.3, 0.5, 0, 0.7, -0.78, mat, h)
    for (const lx of [-0.15, 0.15])
      for (const lz of [-0.45, 0.45]) box(0.12, 0.6, 0.12, lx, -0.55, lz, mat, h)
    spin.add(h)
    horses.push({ m: h, ph: j * 0.9 })
  }
  // sitting on horse 0 ahead of its brass pole, facing the way it travels
  const seat = seatMarker(horses[0].m, 0, 1.1, -0.32, 0)
  return { spin, horses, seat }
}
function buildDropTower(x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  scene.add(g)
  cyl(5, 5.5, 1.2, 0, 0.6, 0, MAT.concrete, g, 24)
  cyl(1.1, 1.4, 64, 0, 32, 0, MAT.steel, g, 12)
  box(4, 3, 4, 0, 65, 0, MAT.red, g)
  const car = new THREE.Group()
  g.add(car)
  const ring = new THREE.Mesh(new THREE.TorusGeometry(3.4, 0.9, 10, 28), MAT.red)
  ring.rotation.x = Math.PI / 2
  ring.castShadow = true
  car.add(ring)
  cyl(1.6, 1.6, 2.4, 0, 0.6, 0, MAT.dark, car, 12)
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2
    box(0.9, 1.4, 0.6, Math.cos(a) * 3.6, 1.3, Math.sin(a) * 3.6, lam(0x1b2a44), car).rotation.y = -a
  }
  const seat = seatMarker(car, 3.6, 2.0, 0, -Math.PI / 2) // outward-facing seat, a = 0
  return { car, seat }
}
function buildSwing(x, z) {
  const g = new THREE.Group()
  g.position.set(x, 0, z)
  scene.add(g)
  cyl(4, 4.5, 0.8, 0, 0.4, 0, MAT.concrete, g, 24)
  cyl(0.5, 0.7, 13, 0, 6.5, 0, MAT.steel, g, 10)
  const top = new THREE.Group()
  top.position.y = 13
  g.add(top)
  const cone = new THREE.Mesh(new THREE.ConeGeometry(4.2, 2.2, 16), MAT.yellow)
  cone.position.y = 1.2
  cone.castShadow = true
  top.add(cone)
  cyl(4.2, 4.2, 0.5, 0, -0.1, 0, MAT.red, top, 24)
  const cols = [0xff5a2e, 0x35b0e8, 0x7bd389, 0xe8b0e0]
  for (let j = 0; j < 12; j++) {
    const a = (j / 12) * Math.PI * 2
    const from = V3(Math.cos(a) * 3.8, -0.3, Math.sin(a) * 3.8),
      to = V3(Math.cos(a) * 9, -7.5, Math.sin(a) * 9)
    strut(from, to, 0.05, MAT.dark, top)
    box(0.8, 0.45, 0.8, to.x, to.y - 0.3, to.z, lam(cols[j % 4]), top).rotation.y = -a
  }
  const seat = seatMarker(top, 9, -7.2, 0, 0) // chair at a = 0, facing the way it travels
  return { top, seat }
}
const ferris = buildFerris(-92, 100),
  carousel = buildCarousel(55, 110),
  tower = buildDropTower(152, 122),
  swing = buildSwing(152, 40)

function towerY(tt) {
  const c = tt % 24
  if (c < 12) {
    const f = c / 12
    return 2 + 52 * (f * f * (3 - 2 * f))
  } // chain up
  if (c < 15) return 54 // hold at the top
  if (c < 17.82) return 54 - 4.905 * (c - 15) * (c - 15) // free fall: the rider reads 0 G
  if (c < 18.76) {
    const d = c - 17.82
    return Math.max(2, 15 - 27.66 * d + 14.75 * d * d)
  } // magnetic brakes, about 3 G
  return 2
}
function towerMsg(tt) {
  const c = tt % 24
  return c < 12 ? 'Going up…' : c < 15 ? 'Hold on.' : c < 17.9 ? 'Drop!' : c < 19 ? 'Brakes' : ''
}

// ---------------------------------------------------------------- paths, plaza, entrance, stalls, lamps
const PATHS = [
  [-155, -125, 42, -100, 6],
  [42, -100, 42, -80, 7],
  [42, -100, 265, -115, 6],
  [55, 110, 24, 240, 6],
  [42, -80, 42, 110, 9],
  [55, 110, -88, 102, 6],
  [60, 108, 100, 52, 6],
  [100, 52, 152, 50, 6],
  [152, 50, 152, 118, 6],
  [42, -20, 6, -20, 5],
  [152, 50, 183, -42, 6],
]
for (const [x1, z1, x2, z2, w] of PATHS) {
  const dx = x2 - x1,
    dz = z2 - z1
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, Math.hypot(dx, dz)), MAT.asphalt)
  m.position.set((x1 + x2) / 2, 0.04, (z1 + z2) / 2)
  m.rotation.y = Math.atan2(dx, dz)
  m.receiveShadow = true
  scene.add(m)
}
const plaza = new THREE.Mesh(new THREE.CircleGeometry(30, 48), MAT.concrete)
plaza.rotation.x = -Math.PI / 2
plaza.position.set(55, 0.07, 110)
plaza.receiveShadow = true
scene.add(plaza)
;(function fountain() {
  const g = new THREE.Group()
  g.position.set(55, 0, 110)
  scene.add(g)
  cyl(5, 5.4, 0.9, 0, 0.45, 0, MAT.white, g, 24)
  const w = new THREE.Mesh(new THREE.CircleGeometry(4.6, 24), lam(0x5aa5e0))
  w.rotation.x = -Math.PI / 2
  w.position.y = 0.92
  g.add(w)
  cyl(0.6, 1.2, 2.6, 0, 1.3, 0, MAT.white, g, 12)
  cyl(1.8, 1.8, 0.3, 0, 2.7, 0, MAT.white, g, 16)
})()
;(function entrance() {
  const x = 42,
    z = -78
  for (const dx of [-10, 10]) box(2.6, 9.5, 2.6, x + dx, 4.75, z, MAT.cream)
  box(23, 2.6, 3, x, 10.4, z, MAT.red)
  const tex = signTexture('COASTERLAND', '#d8262c', '#ffd23f', 1024, 200)
  for (const side of [-1, 1]) {
    const s = new THREE.Mesh(new THREE.PlaneGeometry(20, 2.2), new THREE.MeshLambertMaterial({ map: tex }))
    s.position.set(x, 10.4, z + side * 1.55)
    if (side < 0) s.rotation.y = Math.PI
    scene.add(s)
  }
  for (let i = 0; i < 7; i++)
    box(0.5, 1.0, 0.1, x - 9 + i * 3, 12.2, z, lam([0xff5a2e, 0xffd23f, 0x35b0e8][i % 3]))
  for (const dx of [-42, -32, -22, 22, 32, 42]) box(9, 1.2, 0.3, x + dx, 0.6, z, MAT.navy)
})()
;(function stalls() {
  const cols = ['#d8262c', '#2a7fd6', '#2f9e5a', '#e08a1e', '#8a4fbf', '#d8262c']
  for (let j = 0; j < 6; j++) {
    const a = (j / 6) * Math.PI * 2 + 0.4
    const x = 55 + Math.cos(a) * 27,
      z = 110 + Math.sin(a) * 27
    const g = new THREE.Group()
    g.position.set(x, 0, z)
    g.rotation.y = Math.PI / 2 - a
    scene.add(g)
    box(4, 2.6, 3, 0, 1.3, 0, MAT.cream, g)
    box(4.6, 0.2, 3.6, 0, 2.85, 0, MAT.wood, g)
    const aw = box(
      4.6,
      0.12,
      1.9,
      0,
      2.55,
      -2.2,
      new THREE.MeshLambertMaterial({ map: stripeTexture(cols[j]) }),
      g,
    )
    aw.rotation.x = 0.38
    box(3.4, 1.0, 0.1, 0, 1.95, -1.52, MAT.dark, g)
    box(3.6, 0.9, 0.5, 0, 0.45, -1.6, MAT.wood, g)
  }
})()
;(function lamps() {
  const spots = []
  for (let z = -70; z <= 100; z += 20) {
    spots.push([36, z], [48, z])
  }
  for (let j = 0; j < 8; j++) {
    const a = (j / 8) * Math.PI * 2
    spots.push([55 + Math.cos(a) * 31, 110 + Math.sin(a) * 31])
  }
  for (let k = 0; k < 5; k++) {
    const t = k / 4
    spots.push([152 + (183 - 152) * t + 3, 50 + (-42 - 50) * t])
  }
  const pg = new THREE.CylinderGeometry(0.1, 0.14, 5, 6)
  pg.translate(0, 2.5, 0)
  const gg = new THREE.SphereGeometry(0.38, 10, 8)
  gg.translate(0, 5.2, 0)
  const posts = new THREE.InstancedMesh(pg, MAT.dark, spots.length),
    globes = new THREE.InstancedMesh(
      gg,
      lam(0xfff1c4, { emissive: 0xffd58a, emissiveIntensity: 0.6 }),
      spots.length,
    )
  const m = new THREE.Matrix4()
  spots.forEach(([x, z], i) => {
    m.compose(V3(x, 0, z), qI, V3(1, 1, 1))
    posts.setMatrixAt(i, m)
    globes.setMatrixAt(i, m)
  })
  posts.castShadow = true
  scene.add(posts, globes)
})()

// ---------------------------------------------------------------- trees & people
function segDist(px, pz, x1, z1, x2, z2) {
  const dx = x2 - x1,
    dz = z2 - z1
  const t = clamp(((px - x1) * dx + (pz - z1) * dz) / (dx * dx + dz * dz), 0, 1)
  return Math.hypot(px - (x1 + dx * t), pz - (z1 + dz * t))
}
function nearTrack(x, z, r) {
  const r2 = r * r
  for (const c of coasters) {
    for (let i = 0; i < c.M; i += 5) {
      const dx = c.P[i].x - x,
        dz = c.P[i].z - z
      if (dx * dx + dz * dz < r2) return true
    }
  }
  return false
}
const ZONES = [
  [55, 110, 38],
  [-92, 100, 36],
  [152, 122, 12],
  [152, 40, 17],
  [42, -78, 20],
  [0, -10, 13],
  [190, -70, 13],
]
function blocked(x, z) {
  if (nearTrack(x, z, 9)) return true
  for (const [zx, zz, zr] of ZONES) if (Math.hypot(x - zx, z - zz) < zr) return true
  for (const [x1, z1, x2, z2, w] of PATHS) if (segDist(x, z, x1, z1, x2, z2) < w / 2 + 3) return true
  return false
}
valley.plant(blocked, rand)
batch(scene)
for (const g of ferris.gondolas) batch(g)
for (const { m } of carousel.horses) batch(m)
batch(tower.car)
batch(swing.top)
const people = (function () {
  const n = 96
  function capsule(x, y, z, r, h) {
    return new THREE.CapsuleGeometry(r, h, 2, 6).translate(x, y, z)
  }
  const bg = mergeGeos([
    capsule(0, 1.1, 0, 0.195, 0.31),
    ...[-0.224, 0.224].map((x) => capsule(x, 1.11, 0, 0.063, 0.32)),
  ])
  const hg = mergeGeos([
    capsule(0, 1.584, 0, 0.137, 0.07),
    ...[-0.227, 0.227].map((x) => capsule(x, 0.866, 0, 0.054, 0.218)),
  ])
  const pants = mergeGeos([
    capsule(0, 0.8, 0, 0.17, 0.08),
    ...[-0.096, 0.096].flatMap((x) => [
      capsule(x, 0.47, 0, 0.086, 0.67),
      bx(0.164, 0.11, 0.27, x, 0.117, 0.046),
    ]),
  ])
  const legs = new THREE.InstancedMesh(pants, MAT.dark, n)
  scene.add(legs)
  const bodies = new THREE.InstancedMesh(bg, lam(0xffffff), n),
    heads = new THREE.InstancedMesh(hg, lam(0xe8b894), n)
  const list = []
  const m = new THREE.Matrix4(),
    col = new THREE.Color()
  for (let i = 0; i < n; i++) {
    let x,
      z,
      walk = false,
      sp = 0
    if (i < 28) {
      x = 42 + rand(-3.5, 3.5)
      z = rand(-70, 105)
      walk = true
      sp = rand(0.6, 1.2) * (Math.random() < 0.5 ? 1 : -1)
    } else if (i < 62) {
      const a = rand(0, 6.3),
        r = rand(7, 26)
      x = 55 + Math.cos(a) * r
      z = 110 + Math.sin(a) * r
    } else if (i < 80) {
      x = rand(-4, 4) + (Math.random() < 0.5 ? -7 : 7)
      z = rand(-32, 10)
    } else {
      x = 190 + rand(-4, 4) + (Math.random() < 0.5 ? -7 : 7)
      z = rand(-92, -50)
    }
    list.push({ x, z, walk, sp, z0: z })
    col.setHSL(rand(0, 1), 0.56, rand(0.22, 0.54))
    heads.setColorAt(i, new THREE.Color().setScalar(rand(0.28, 1)))
    bodies.setColorAt(i, col)
    m.compose(V3(x, 0, z), qI, V3(1, 1, 1))
    bodies.setMatrixAt(i, m)
    heads.setMatrixAt(i, m)
    legs.setMatrixAt(i, m)
  }
  bodies.castShadow = true
  scene.add(bodies, heads)
  return { bodies, heads, legs, list }
})()

// ---------------------------------------------------------------- comfort vignette (child of the rider camera, so it follows the headset)
const vigMat = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  uniforms: { k: { value: 0 } },
  vertexShader:
    'varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
  fragmentShader:
    'varying vec2 vUv;uniform float k;void main(){float d=distance(vUv,vec2(0.5))*2.0;gl_FragColor=vec4(0.0,0.0,0.0,smoothstep(0.42,1.05,d)*k);}',
})
const vig = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), vigMat)
vig.position.z = -0.5
vig.renderOrder = 999
vig.frustumCulled = false
riderCam.add(vig)

// ---------------------------------------------------------------- audio (procedural)
let AC = null,
  AU = null,
  muted = false
function initAudio() {
  if (AC) return
  try {
    AC = new (window.AudioContext || window.webkitAudioContext)()
    const master = AC.createGain()
    master.gain.value = muted ? 0 : 0.9
    master.connect(AC.destination)
    const len = AC.sampleRate * 2
    const buf = AC.createBuffer(1, len, AC.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const mk = (freq) => {
      const s = AC.createBufferSource()
      s.buffer = buf
      s.loop = true
      const f = AC.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.value = freq
      const g = AC.createGain()
      g.gain.value = 0
      s.connect(f).connect(g).connect(master)
      s.start()
      return { f, g }
    }
    const drive = AC.createOscillator(),
      driveGain = AC.createGain()
    drive.type = 'triangle'
    driveGain.gain.value = 0
    drive.connect(driveGain).connect(master)
    drive.start()
    AU = { master, buf, wind: mk(300), rumble: mk(110), drive, driveGain, clankAt: 0, joint: 0 }
  } catch (e) {
    AC = null
  }
}
function clank(gain = 0.5) {
  if (!AC || muted) return
  const s = AC.createBufferSource()
  s.buffer = AU.buf
  const f = AC.createBiquadFilter()
  f.type = 'bandpass'
  f.frequency.value = 800 + Math.random() * 500
  f.Q.value = 9
  const g = AC.createGain()
  const t0 = AC.currentTime
  g.gain.setValueAtTime(gain, t0)
  g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.08)
  s.connect(f).connect(g).connect(AU.master)
  s.start(t0, Math.random() * 1.5, 0.1)
}
function updateAudio(v, onLift, dt) {
  if (!AC) return
  const t0 = AC.currentTime
  const on = muted ? 0 : 1
  const c = cur().ref
  const launching = c?.launch && c.idxAt(c.s) < c.iCrest
  AU.drive.frequency.setTargetAtTime((launching ? 70 : 32) + v * (launching ? 7 : 1.25), t0, 0.08)
  AU.driveGain.gain.setTargetAtTime(on * Math.min(v / 12, 1) * (launching ? 0.066 : 0.022), t0, 0.06)
  if (c && !onLift && v > 5) {
    AU.joint += v * dt
    if (AU.joint > 8) {
      AU.joint -= 8
      clank(0.085)
    }
  }
  AU.wind.g.gain.setTargetAtTime(on * clamp((v - 4) / 26, 0, 1) * 0.55, t0, 0.08)
  AU.wind.f.frequency.setTargetAtTime(220 + v * 45, t0, 0.1)
  AU.rumble.g.gain.setTargetAtTime(on * clamp(v / 28, 0, 1) * (onLift ? 0.12 : 0.45), t0, 0.08)
  if (onLift) {
    AU.clankAt -= dt
    if (AU.clankAt <= 0) {
      clank()
      AU.clankAt = 0.42
    }
  }
}

// ---------------------------------------------------------------- attractions
const ATTRACTIONS = [
  ...coasters.map((ref) => ({
    name: ref.name,
    kind: 'coaster',
    ref,
    sub: Math.round(ref.vMax * 3.6) + ' km/h',
  })),
  { name: 'Sky Wheel', kind: 'flat', marker: () => ferris.seat, sub: 'Ferris wheel · 48 m' },
  { name: 'Carousel', kind: 'flat', marker: () => carousel.seat, sub: 'Gentle · all ages' },
  { name: 'Free Fall', kind: 'flat', marker: () => tower.seat, sub: 'Drop tower · 54 m', msg: towerMsg },
  { name: 'Sky Swing', kind: 'flat', marker: () => swing.seat, sub: 'Chair swing' },
  { name: 'Walk the park', kind: 'walk', sub: 'Explore on foot' },
]
let current = 0
const cur = () => ATTRACTIONS[current]

// ---------------------------------------------------------------- state
let t = 0,
  paused = false,
  view = 'park',
  comfort = false,
  inXR = false
let yaw = 0,
  pitch = 0,
  vigK = 0,
  walkYaw = 0,
  walkStarted = false,
  moving = false
const walkPos = V3(42, 0, -62)
const clock = new THREE.Clock()
const tmpP = new THREE.Vector3(),
  tmpQ = new THREE.Quaternion(),
  tmpS = new THREE.Vector3(),
  tmpO = new THREE.Vector3()
const tmpT = new THREE.Vector3(),
  tmpL = new THREE.Vector3(),
  tmpV = new THREE.Vector3(),
  tmpV2 = new THREE.Vector3(),
  tmpV3 = new THREE.Vector3()
const fwd = new THREE.Vector3(),
  right = new THREE.Vector3()
const chaseTarget = new THREE.Vector3(),
  chasePos = new THREE.Vector3(60, 60, -120)
const PARK_CENTER = V3(18, 12, 80)
const keys = Object.create(null)

// Speed and G for the flat rides. Every flat ride is a pure function of ride time, so the seat
// is sampled at t-h, t, t+h and differenced. Frame-rate independent, unlike differencing frames.
const kp0 = new THREE.Vector3(),
  kpm = new THREE.Vector3(),
  kpp = new THREE.Vector3()
let hudSpeed = 0,
  hudG = 1,
  walkSpeed = 0
function flatKin(a, tt) {
  const h = 0.06,
    mk = a.marker()
  updateRides(tt - h)
  mk.updateWorldMatrix(true, false)
  kpm.setFromMatrixPosition(mk.matrixWorld)
  updateRides(tt + h)
  mk.updateWorldMatrix(true, false)
  kpp.setFromMatrixPosition(mk.matrixWorld)
  updateRides(tt)
  mk.updateWorldMatrix(true, false)
  kp0.setFromMatrixPosition(mk.matrixWorld)
  hudSpeed = kpp.distanceTo(kpm) / (2 * h)
  tmpV
    .copy(kpp)
    .add(kpm)
    .addScaledVector(kp0, -2)
    .divideScalar(h * h)
    .add(tmpO.set(0, G, 0))
  hudG = tmpV.length() / G
}

// ---------------------------------------------------------------- walking
function headBasis() {
  if (inXR) {
    riderCam.getWorldDirection(fwd)
  } else {
    fwd.set(-Math.sin(yaw), 0, -Math.cos(yaw))
  }
  fwd.y = 0
  if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1)
  fwd.normalize()
  right.crossVectors(fwd, Y_AXIS).normalize()
}
let vrMove = { f: 0, r: 0, turn: 0 },
  turnLatched = false
function readXRInput() {
  vrMove.f = 0
  vrMove.r = 0
  const session = renderer.xr.getSession()
  if (!session) return
  let turnX = 0
  for (const src of session.inputSources) {
    const gp = src.gamepad
    if (!gp || !gp.axes) continue
    const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0]
    const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v)
    if (src.handedness === 'right') {
      turnX = dz(ax[0])
    } else {
      vrMove.r += dz(ax[0])
      vrMove.f += -dz(ax[1])
    }
  }
  if (Math.abs(turnX) > 0.7) {
    if (!turnLatched) {
      walkYaw -= (Math.sign(turnX) * Math.PI) / 6
      turnLatched = true
    }
  } else if (Math.abs(turnX) < 0.3) turnLatched = false
}
function updateWalk(dt) {
  headBasis()
  let mf = 0,
    mr = 0
  if (keys.KeyW || keys.ArrowUp) mf += 1
  if (keys.KeyS || keys.ArrowDown) mf -= 1
  if (keys.KeyA || keys.ArrowLeft) mr -= 1
  if (keys.KeyD || keys.ArrowRight) mr += 1
  if (inXR) {
    readXRInput()
    mf += vrMove.f
    mr += vrMove.r
  }
  const mag = Math.hypot(mf, mr)
  moving = mag > 0.05
  walkSpeed = 0
  if (moving) {
    const base = (keys.ShiftLeft || keys.ShiftRight ? 9 : 3.6) * Math.min(1, mag)
    walkSpeed = base
    const k = base / mag
    walkPos.addScaledVector(fwd, mf * k * dt).addScaledVector(right, mr * k * dt)
    walkPos.x = clamp(walkPos.x, -380, 410)
    walkPos.z = clamp(walkPos.z, -260, 255)
  }
  const eye = inXR ? 1.6 : 1.7
  rig.position.set(walkPos.x, eye, walkPos.z)
  if (inXR) rig.quaternion.setFromAxisAngle(Y_AXIS, walkYaw)
  else rig.quaternion.identity()
}

// ---------------------------------------------------------------- the player's seat each frame
function placeRig(dt) {
  const a = cur()
  if (a.kind === 'coaster') {
    const c = a.ref
    c.sampleAt(c.s, tmpP, tmpQ)
    rig.quaternion.copy(tmpQ)
    rig.position.copy(tmpP).add(tmpO.set(0.42, 1.36, 0).applyQuaternion(tmpQ))
  } else if (a.kind === 'flat') {
    const mk = a.marker()
    mk.updateWorldMatrix(true, false)
    mk.matrixWorld.decompose(tmpP, tmpQ, tmpS)
    rig.position.copy(tmpP)
    rig.quaternion.copy(tmpQ)
  } else {
    if (!menu.open && !paused) updateWalk(dt)
  }
}
// every ride's motion is a pure function of ride time, which is what lets flatKin difference it
function updateRides(tt) {
  const fa = tt * 0.12
  ferris.wheel.rotation.x = fa
  for (let j = 0; j < ferris.n; j++) {
    const a = fa + (j / ferris.n) * Math.PI * 2
    ferris.gondolas[j].position.set(0, ferris.H + ferris.R * Math.cos(a), ferris.R * Math.sin(a))
  }
  carousel.spin.rotation.y = tt * 0.45
  for (const h of carousel.horses) h.m.position.y = 1.3 + 0.35 * Math.sin(tt * 2.2 + h.ph)
  tower.car.position.y = towerY(tt)
  swing.top.rotation.y = tt * 0.75
}
function updatePark(dt) {
  updateRides(t)
  valley.update(t)
  const m = new THREE.Matrix4()
  let dirty = false
  people.list.forEach((p, i) => {
    if (!p.walk) return
    const z = -70 + ((((p.z0 + 70 + t * p.sp) % 175) + 175) % 175)
    m.compose(tmpL.set(p.x, 0, z), qI, V3(1, 1, 1))
    people.bodies.setMatrixAt(i, m)
    people.heads.setMatrixAt(i, m)
    people.legs.setMatrixAt(i, m)
    dirty = true
  })
  if (dirty) {
    people.bodies.instanceMatrix.needsUpdate = true
    people.heads.instanceMatrix.needsUpdate = people.legs.instanceMatrix.needsUpdate = true
  }
}
function updateCameras(dt) {
  const k = 1 - Math.exp(-5 * dt)
  if (inXR) {
    lookPivot.rotation.set(0, 0, 0)
    return
  }
  if (view === 'rider') {
    lookPivot.rotation.set(pitch, yaw, 0)
    return
  }
  lookPivot.rotation.set(0, 0, 0)
  if (view === 'chase') {
    tmpT.set(0, 0, -1).applyQuaternion(rig.quaternion)
    const back = cur().kind === 'coaster' ? 24 : 14,
      up = cur().kind === 'coaster' ? 6 : 5
    chaseTarget
      .copy(rig.position)
      .addScaledVector(tmpT, -back)
      .add(tmpO.set(0, up, 0))
    chasePos.lerp(chaseTarget, k)
    freeCam.position.copy(chasePos)
    freeCam.lookAt(tmpL.copy(rig.position).addScaledVector(tmpT, -6))
  } else {
    const a = t * 0.032
    freeCam.position.set(
      PARK_CENTER.x + Math.cos(a) * 362,
      160 + Math.sin(a * 0.7) * 25,
      PARK_CENTER.z + Math.sin(a) * 362,
    )
    freeCam.lookAt(PARK_CENTER)
  }
}

// ---------------------------------------------------------------- in-headset menu
const menu = {
  group: null,
  mesh: null,
  canvas: null,
  ctx: null,
  tex: null,
  open: false,
  hover: 0,
  rows: [],
}
const controllers = [],
  rays = []
const raycaster = new THREE.Raycaster()
function buildMenu() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 896
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1.12, 0.98),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false }),
  )
  mesh.renderOrder = 1100
  mesh.visible = false
  rig.add(mesh)
  Object.assign(menu, {
    mesh,
    group: mesh,
    ctx: canvas.getContext('2d'),
    tex,
    rows: [...ATTRACTIONS.map((a) => a.name), 'Comfort', 'Leave VR'],
  })
  drawMenu()
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i)
    const ray = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 0, -1)]),
      new THREE.LineBasicMaterial({ color: 0xff8255, transparent: true, depthTest: false }),
    )
    ray.renderOrder = 1200
    ray.visible = false
    c.add(ray)
    c.addEventListener('selectstart', () => {
      if (!menu.open) {
        openMenu()
        return
      }
      const row = hit(c)
      if (row === 10) {
        setComfort(!comfort)
        drawMenu()
      } else if (row === 11) renderer.xr.getSession()?.end()
      else if (row >= 0) {
        selectAttraction(row)
        closeMenu()
      } else closeMenu()
    })
    c.addEventListener('squeezestart', () => (menu.open ? closeMenu() : openMenu()))
    rig.add(c)
    controllers.push(c)
    rays.push(ray)
  }
}
function drawMenu() {
  if (!menu.ctx) return
  const g = menu.ctx
  g.fillStyle = '#0b1420'
  g.fillRect(0, 0, 1024, 896)
  g.fillStyle = '#ff5026'
  g.fillRect(0, 0, 1024, 10)
  g.fillStyle = '#fff'
  g.font = 'italic 900 48px Arial'
  g.fillText('COASTERLAND VR', 36, 78)
  g.font = '28px Arial'
  g.fillText('Grip to resume', 782, 74)
  menu.rows.forEach((name, i) => {
    const x = 24 + (i % 2) * 496,
      y = 116 + Math.floor(i / 2) * 126
    g.fillStyle = menu.hover & (1 << i) ? '#d84119' : i === current ? '#40516a' : '#1c2a3b'
    g.fillRect(x, y, 478, 112)
    g.fillStyle = 'white'
    g.font = 'bold 39px Arial'
    g.fillText(i === 10 ? 'Comfort ' + (comfort ? 'on' : 'off') : name, x + 24, y + 52)
    g.font = '28px Arial'
    g.fillText(ATTRACTIONS[i]?.sub ?? (i === 10 ? 'Toggle vignette' : 'Return to screen'), x + 24, y + 89)
  })
  menu.tex.needsUpdate = true
}
function openMenu() {
  menu.mesh.position.copy(riderCam.position).add(tmpT.set(0, 0, -1.15).applyQuaternion(riderCam.quaternion))
  menu.mesh.quaternion.copy(riderCam.quaternion)
  menu.open = menu.mesh.visible = true
  menu.hover = 0
  rays.forEach((r) => (r.visible = true))
  drawMenu()
}
function closeMenu() {
  menu.open = menu.mesh.visible = false
  rays.forEach((r) => (r.visible = false))
}
function hit(c) {
  if (!c.visible) return -1
  c.updateWorldMatrix(true, false)
  menu.mesh.updateWorldMatrix(true, false)
  raycaster.set(
    tmpP.setFromMatrixPosition(c.matrixWorld),
    tmpT.set(0, 0, -1).transformDirection(c.matrixWorld),
  )
  const h = raycaster.intersectObject(menu.mesh, false)[0]
  rays[controllers.indexOf(c)].scale.z = h?.distance || 1.5
  if (!h) return -1
  const x = h.uv.x * 1024 - 24,
    y = (1 - h.uv.y) * 896 - 116
  if (x < 0 || x >= 992 || y < 0 || y >= 756 || x % 496 > 478 || y % 126 > 112) return -1
  return 2 * Math.floor(y / 126) + Math.floor(x / 496)
}
function updatePointer() {
  if (!menu.open) return
  const row = controllers.map(hit).reduce((mask, i) => (i < 0 ? mask : mask | (1 << i)), 0)
  if (menu.hover !== row) {
    menu.hover = row
    drawMenu()
  }
}

// ---------------------------------------------------------------- HUD
const msgEl = $('msg'),
  spdEl = $('spd'),
  altEl = $('alt'),
  gfEl = $('gf'),
  progEl = $('prog'),
  trackBar = $('trackBar'),
  hintEl = $('hint')
let hudTick = 0,
  lastMsg = ''
function updateHUD() {
  if (++hudTick % 4) return
  const ride = cur().ref
  tSkip.hidden = !ride || ride.launch || ride.idxAt(ride.s) >= ride.iCrest
  const a = cur()
  let speed, alt, gForce, message
  if (a.kind === 'coaster') {
    const c = a.ref,
      i = c.idxAt(c.s)
    speed = c.v * 3.6
    alt = Math.max(0, c.P[i].y - 3)
    gForce = c.hold > 0 ? 1 : c.gA[i]
    message = c.msg(i)
    trackBar.hidden = false
    progEl.style.width = (c.s / c.L) * 100 + '%'
  } else {
    speed = (a.kind === 'walk' ? walkSpeed : hudSpeed) * 3.6
    alt = Math.max(0, rig.position.y - (a.kind === 'walk' ? 1.7 : 1.2))
    gForce = a.kind === 'walk' ? 1 : hudG
    message = a.kind === 'walk' ? '' : a.msg ? a.msg(t) : ''
    trackBar.hidden = true
  }
  spdEl.textContent = Math.round(speed)
  altEl.textContent = Math.round(alt)
  gfEl.textContent = gForce.toFixed(1)
  if (paused) message = 'Paused'
  if (message !== lastMsg) {
    lastMsg = message
    msgEl.textContent = message
    msgEl.classList.toggle('on', !!message)
  }
}

function tick(step) {
  if (!title.hidden && !inXR) return
  const dt = step ?? Math.min(clock.getDelta(), 0.05)
  if (!paused && !menu.open) {
    t += dt
    for (const c of coasters) {
      c.update(dt)
      c.place()
    }
    updatePark(dt)
  }
  const a = cur()
  if (a.kind === 'flat') flatKin(a, t)
  placeRig(dt)
  updateCameras(dt)
  if (inXR) updatePointer()
  let v = 0,
    onLift = false
  if (a.kind === 'coaster') {
    v = a.ref.v
    onLift = a.ref.onLift(a.ref.idxAt(a.ref.s))
  } else v = a.kind === 'walk' ? walkSpeed : hudSpeed
  updateAudio(paused || menu.open ? 0 : v, onLift && !paused && !menu.open, dt)
  let wantK = 0
  if (comfort && !menu.open && (view === 'rider' || inXR)) {
    if (a.kind === 'coaster')
      wantK = clamp(a.ref.latA[a.ref.idxAt(a.ref.s)] / 16 + (v > 20 ? 0.12 : 0), 0, 0.85)
    else if (a.kind === 'walk') wantK = moving ? 0.55 : 0
    else wantK = clamp(v / 18, 0, 0.5)
  }
  vigK += (wantK - vigK) * Math.min(1, dt * 4)
  vigMat.uniforms.k.value = vigK
  updateHUD()
  if (step !== undefined && step !== 0) return
  const eye = inXR || view === 'rider' ? rig.position : freeCam.position
  for (const c of coasters) c.detail(eye)
  renderer.render(scene, inXR || view === 'rider' ? riderCam : freeCam)
}

const title = $('title'),
  hud = $('hud'),
  panel = $('panel'),
  tView = $('tView'),
  tSkip = $('tSkip')
const selector = setupSelector(ATTRACTIONS, startRide, enterVR, valley.light)
function setView(vw) {
  view = vw
  tView.textContent = { rider: 'Front', chase: 'Chase', park: 'Aerial' }[vw]
  if (vw === 'chase') chasePos.copy(rig.position).add(tmpO.set(0, 6, -12))
}
function setPaused(value) {
  paused = value
  $('tPause').innerHTML = icon(value ? 'play' : 'pause')
  $('tPause').title = value ? 'Resume' : 'Pause'
  hudTick = 3
}
function selectAttraction(i, fromTitle = false) {
  const a = ATTRACTIONS[i]
  yaw = pitch = 0
  if (a.kind === 'walk') {
    if (fromTitle || !walkStarted) {
      walkPos.set(42, 0, -62)
      walkYaw = yaw = Math.PI
    } else if (current !== i) {
      walkPos.set(rig.position.x, 0, Math.min(255, rig.position.z))
      walkYaw = 0
    }
    walkStarted = true
    setView('rider')
  }
  current = i
  selector.choose(i)
  $('rideName').textContent = a.name
  $('tSwitch').title = 'Next Â· ' + ATTRACTIONS[(i + 1) % ATTRACTIONS.length].name
  hintEl.hidden = a.kind !== 'walk'
  tSkip.hidden = !a.ref || a.ref.launch
  lastMsg = ''
  msgEl.classList.remove('on')
  hudSpeed = walkSpeed = 0
  hudG = 1
  if (a.ref) {
    a.ref.reset(1.5)
    a.ref.laps = 0
    a.ref.place()
  }
  setPaused(false)
  drawMenu()
}
function initSound() {
  initAudio()
  if (AC?.state === 'suspended') AC.resume()
}
function startRide(i) {
  initSound()
  title.hidden = true
  hud.hidden = false
  selectAttraction(i, true)
  setView('rider')
  clock.getDelta()
}
function showMenu() {
  title.hidden = false
  hud.hidden = true
  selector.choose(current)
  updateAudio(0, false, 0)
  setView('park')
}
function setMuted(m) {
  muted = m
  for (const id of ['sound', 'tSound']) {
    $(id).innerHTML = icon(m ? 'mute' : 'sound')
    $(id).title = m ? 'Enable sound (M)' : 'Mute (M)'
  }
  if (AU) AU.master.gain.setTargetAtTime(m ? 0 : 0.9, AC.currentTime, 0.02)
}
function setComfort(c) {
  comfort = c
  $('tComfort').classList.toggle('on', c)
  $('comfort').checked = c
}
function dialog(vr) {
  $('panelTitle').textContent = vr ? 'Enter VR' : 'Settings'
  $('options').hidden = vr
  panel.showModal()
}
function fullscreen() {
  if (document.fullscreenElement) document.exitFullscreen()
  else document.documentElement.requestFullscreen?.()
}
$('full').onclick = fullscreen
if (!document.fullscreenEnabled) $('full').hidden = true
$('settings').onclick = () => dialog(false)
$('comfort').onchange = (e) => setComfort(e.target.checked)
$('quality').onchange = () => {
  const lite = $('quality').value === 'lite'
  renderer.setPixelRatio(lite ? 0.8 : Math.min(devicePixelRatio, 1.5))
  renderer.shadowMap.enabled = !lite
  renderer.shadowMap.needsUpdate = true
}
$('tMenu').onclick = showMenu
$('tSwitch').onclick = () => selectAttraction((current + 1) % ATTRACTIONS.length)
$('tPause').onclick = () => setPaused(!paused)
$('tSound').onclick = $('sound').onclick = () => setMuted(!muted)
$('tComfort').onclick = () => setComfort(!comfort)
$('tVR').onclick = () => enterVR(current)
tView.onclick = () => setView(view === 'rider' ? 'chase' : view === 'chase' ? 'park' : 'rider')
tSkip.onclick = () => {
  const c = cur().ref
  if (!c) return
  c.s = c.iCrest * c.ds
  c.v = c.spd[c.iCrest]
  c.hold = 0
  c.place()
  setPaused(false)
}
window.addEventListener('keydown', (e) => {
  if (panel.open || inXR) return
  keys[e.code] = true
  if (e.repeat) return
  if (e.code === 'KeyF') fullscreen()
  if (e.code === 'KeyM') setMuted(!muted)
  if (e.code === 'KeyC') setComfort(!comfort)
  if (!title.hidden) {
    if (e.code === 'ArrowRight') selector.step(1)
    if (e.code === 'ArrowLeft') selector.step(-1)
    if (e.code === 'Enter' && !e.target.closest('button')) startRide(selector.selected)
    return
  }
  if (e.key === 'Escape') showMenu()
  if (e.key === '1') setView('rider')
  if (e.key === '2') setView('chase')
  if (e.key === '3') setView('park')
  if (e.code === 'KeyR') selectAttraction(current, true)
  if (e.code === 'Space') {
    e.preventDefault()
    setPaused(!paused)
  }
  if (e.code === 'Tab') {
    e.preventDefault()
    $('tSwitch').click()
  }
  if (e.code.startsWith('Arrow')) e.preventDefault()
})

window.addEventListener('keyup', (e) => {
  keys[e.code] = false
})
window.addEventListener('blur', () => {
  for (const k in keys) keys[k] = false
})
let drag = null
renderer.domElement.addEventListener('pointerdown', (e) => {
  drag = { x: e.clientX, y: e.clientY }
  renderer.domElement.setPointerCapture(e.pointerId)
})
renderer.domElement.addEventListener('pointermove', (e) => {
  if (!drag || inXR || view !== 'rider') return
  yaw -= (e.clientX - drag.x) * 0.004
  pitch = clamp(pitch - (e.clientY - drag.y) * 0.004, -1.2, 1.2)
  drag = { x: e.clientX, y: e.clientY }
})
renderer.domElement.addEventListener('pointerup', () => {
  drag = null
})
renderer.domElement.addEventListener('pointercancel', () => {
  drag = null
})
window.addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return
  renderer.setSize(innerWidth, innerHeight)
  for (const c of [riderCam, freeCam]) {
    c.aspect = innerWidth / innerHeight
    c.updateProjectionMatrix()
  }
})

let vrReady = false
async function enterVR(i) {
  if (!vrReady) {
    dialog(true)
    return
  }
  initSound()
  let session
  try {
    session = await navigator.xr.requestSession('immersive-vr')
    renderer.xr.setReferenceSpaceType('local')
    renderer.xr.setFramebufferScaleFactor($('quality').value === 'lite' ? 0.75 : 1)
    selectAttraction(i, true)
    await renderer.xr.setSession(session)
  } catch (err) {
    if (session) await session.end().catch(() => {})
    $('vrNote').textContent = 'Unable to start VR. ' + err.message
    dialog(true)
  }
}
renderer.xr.addEventListener('sessionstart', () => {
  inXR = title.hidden = hud.hidden = true
  setComfort(true)
  setView('rider')
  if (cur().ref) cur().ref.reset(4)
  clock.getDelta()
})
renderer.xr.addEventListener('sessionend', () => {
  inXR = false
  closeMenu()
  riderCam.position.set(0, 0, 0)
  riderCam.quaternion.identity()
  riderCam.fov = 78
  riderCam.aspect = innerWidth / innerHeight
  riderCam.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  showMenu()
})
async function checkVR() {
  try {
    vrReady = !!(await navigator.xr?.isSessionSupported('immersive-vr'))
  } catch {}
  $('tVR').hidden = !vrReady
  $('vrNote').textContent = vrReady
    ? 'Headset detected. Select a ride, then choose Enter VR.'
    : 'Open this page over HTTPS in a WebXR headset browser, such as Meta Quest Browser. Select a ride, then choose Enter VR. On this screen, choose Ride now.'
}
buildMenu()
setMuted(false)
setComfort(false)
setPaused(false)
checkVR()
for (const c of coasters) c.place()
updatePark(0)
window.render_game_to_text = () => {
  const a = ATTRACTIONS[title.hidden ? current : selector.selected],
    c = a.ref
  return JSON.stringify({
    mode: !title.hidden ? 'selector' : menu.open ? 'xr-menu' : paused ? 'paused' : 'playing',
    name: a.name,
    kind: a.kind,
    view,
    comfort,
    muted,
    inXR,
    lighting: $('lighting').value,
    coordinates: 'metres, Y up, station faces +Z',
    position: rig.position.toArray().map((v) => +v.toFixed(2)),
    kmh: Math.round((c ? c.v : a.kind === 'walk' ? walkSpeed : hudSpeed) * 3.6),
    progress: c ? +(c.s / c.L).toFixed(4) : null,
    laps: c?.laps,
    message: c?.msg(c.idxAt(c.s)),
    draws: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  })
}
window.advanceTime = (ms) => {
  for (let i = 0; i < ms; i += 1000 / 60) tick(Math.min(1 / 60, (ms - i) / 1000))
  tick(0)
}
window.coaster = {
  seek(f) {
    const c = cur().ref
    if (!c) return
    c.s = (((f % 1) + 1) % 1) * c.L
    c.hold = 0
    c.v = c.arrAt(c.spd, c.s)
    c.place()
    tick(0)
  },
  select(i) {
    selectAttraction(i)
    return cur().name
  },
  setTime(v) {
    t = v
    updatePark(0)
    return t
  },
  keys,
  openMenu() {
    openMenu()
    return menu.open
  },
  list() {
    return ATTRACTIONS.map((a, i) => i + ': ' + a.name + ' (' + a.kind + ')')
  },
  get state() {
    return { ...JSON.parse(window.render_game_to_text()), pos: rig.position.toArray(), menuOpen: menu.open }
  },
}
renderer.setAnimationLoop(() => tick())

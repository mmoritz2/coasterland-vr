import { dispatch, midwayLights } from './marquee.js'
import { cabin, runway, glove } from './cabins.js'
import { railEquipment } from './machinery.js'
import { skyfire } from './skyfire.js'
import { stormCards } from './storm-motion.js?v=dread'
import { createStorm } from './storm.js?v=surge'
import { createPulse } from './pulse.js'
import { createFlight } from './slipstream.js'
import { buildDistrict, shops } from './district.js?v=stroll'
import { buildStation } from './station.js'
import { createVisitors } from './visitors.js?v=play'
import { buildFright } from './fright.js?v=play'
import { buildAbyss } from './abyss.js'
import { buildEclipse, swingLaunch } from './eclipse.js'
import { parkPassport } from './passport.js?v=skyfire'
import { infernoTrack, raceController, buildCaldera, racingShell } from './inferno.js'
import { buildStratos } from './stratos.js'
import { createPanel, seats } from './vr-panel.js?v=play'
import { festival, stops } from './festival.js?v=play'
import { boardwalk } from './boardwalk.js?v=play'
import { playground } from './playground.js'
import { parkGuide } from './park-guide.js?v=stroll'
import { concessions } from './treats.js'
import { createOnboard, handset } from './vr-ride.js?v=play'
import { wingSeat, wingOffset } from './vr-wing.js'
import { createRush } from './vr-rush.js?v=storm'
import { paving, promenade } from './promenade.js'
import { games } from './booths.js'
import { buildMidway } from './midway.js?v=skyfire'
import { createSound } from './sound.js?v=play'
import { buildRides } from './attractions.js'
import * as THREE from './assets/three.module.min.js'
import { alpineValley, batch } from './landscape.js?v=stroll'
import { newTracks } from './rides.js'
import { setupSelector, icon } from './selector.js?v=play'
const $ = (id) => document.getElementById(id)
const G = 9.81
const V3 = (x, y, z) => new THREE.Vector3(x, y, z)
let seed = 107
const rand = (a, b) => a + (b - a) * ((seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296)
const clamp = (x, a, b) => Math.max(a, Math.min(b, x))
const Y_AXIS = V3(0, 1, 0)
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
const park = new THREE.Group(),
  coast = new THREE.Group()
const caldera = new THREE.Group()
scene.add(park, coast, caldera)
const valley = alpineValley(scene, renderer, park)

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
// ---------------------------------------------------------------- building helpers
function box(w, h, d, x, y, z, mat, parent, shadow) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat)
  m.position.set(x, y, z)
  m.castShadow = shadow !== false
  m.receiveShadow = shadow !== false
  ;(parent || park).add(m)
  return m
}
function cyl(rt, rb, h, x, y, z, mat, parent, seg) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), mat)
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  ;(parent || park).add(m)
  return m
}
function strut(from, to, r, mat, parent) {
  const d = to.clone().sub(from)
  const len = d.length()
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, len, 6), mat)
  m.position.copy(from).addScaledVector(d, 0.5)
  m.quaternion.setFromUnitVectors(Y_AXIS, d.normalize())
  m.castShadow = true
  ;(parent || park).add(m)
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

const [redline, afterburn, drift, abyss, recoil, orbit, comet, eclipse, stratos] = newTracks(
  V3,
  loopPts,
  helixPts,
)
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
  abyss,
  recoil,
  orbit,
  comet,
  eclipse,
  stratos,
  infernoTrack(),
]

// Index solid scenery once. Only test the current cell when walking or
// previewing a teleport, even in a grove with hundreds of trees.
const solids = new Map()
const cell = (x, z) => Math.floor(x / 6) + Math.floor(z / 6) * 512
function obstacle(x, z, radius) {
  if (x < -382 || x > 412 || z < -262 || z > 257) return
  const item = { x, z, r2: radius * radius }
  for (let a = Math.floor((x - radius) / 6); a <= Math.floor((x + radius) / 6); a++) {
    for (let b = Math.floor((z - radius) / 6); b <= Math.floor((z + radius) / 6); b++) {
      const k = a + b * 512
      if (!solids.has(k)) solids.set(k, [])
      solids.get(k).push(item)
    }
  }
}
// ---------------------------------------------------------------- coaster builder
function buildCoaster(cfg) {
  const ox = cfg.offset.x,
    oz = cfg.offset.z
  const pts = cfg.pts.map((p) => V3(p.x + ox, p.y, p.z + oz))
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal')
  curve.arcLengthDivisions = cfg.summit ? 32768 : 8000
  const L = curve.getLength(),
    M = cfg.summit ? 16384 : cfg.swingLaunch ? 8192 : 4096,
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
  const crestLimit = cfg.backwards || cfg.cliff ? M : M * 0.3
  for (let i = iLiftStart; i < crestLimit; i++) if (P[i].y > P[iCrest].y) iCrest = i
  const peaks = cfg.summit && cfg.zones.map((z) => ({ start: nearest(...z.from), end: nearest(...z.to) }))
  if (peaks) iCrest = nearest(0, cfg.summit, 532)
  const iCliff = peaks ? peaks[0].start : cfg.cliff ? nearest(...cfg.cliff) : -1
  const lip = iCliff * ds
  // First latch, a short gravity-driven slip, then the second latch.
  const slipTime = 0.65,
    catchTime = 0.35,
    firstLock = 1.6,
    lastLock = 1.25
  const slipDistance = (G * slipTime * (slipTime + catchTime)) / 2
  const release = lip + slipDistance
  const holdTime = firstLock + slipTime + catchTime + lastLock
  const iBrake = Math.floor((L - cfg.brakeLen) / ds)
  const sStop = iStop * ds

  const spd = new Float32Array(M)
  const vStation = 5.5,
    vMin = 2.2,
    loss = cfg.duel || cfg.zeroG || cfg.swingLaunch ? 0.022 : 0.15
  let E = cfg.cliff ? G * (P[iCliff].y - slipDistance) : G * P[iCrest].y + 0.5 * cfg.vLift ** 2
  for (let i = 0; i < M; i++) {
    if (peaks) {
      const [drop, first, second] = peaks
      if (i <= iLiftStart) spd[i] = vStation
      else if (i <= iCliff) {
        const climb = (i - iLiftStart) * ds
        const remaining = Math.max(0, (iCrest - i) * ds)
        spd[i] = Math.min(
          cfg.vLift,
          Math.sqrt(vStation ** 2 + 19 * climb),
          Math.sqrt(11 ** 2 + 12 * remaining),
          Math.sqrt(1 + 5 * (lip - i * ds)),
        )
      } else {
        // Quadratic drag on the long dive. Magnetic brakes shed energy on
        // the straight between loops and through the high banked turnaround.
        const previous = spd[i - 1] ** 2
        const drag = i <= drop.end ? 0.00042 * previous : 0.044
        let square = previous + 2 * G * (P[i - 1].y - P[i].y) - drag * ds
        if (i > first.end && i <= second.start) square += (104 ** 2 - square) / (second.start - i + 1)
        if (i > second.end) {
          const brake = Math.max(1, Math.ceil(320 / ds) - (i - second.end))
          square -= Math.max(0, square + 2 * G * (P[i].y - 3) - 84 ** 2) / brake
        }
        spd[i] = Math.sqrt(Math.max(4, square))
      }
    } else if (cfg.cliff && i >= iLiftStart && i <= iCliff) {
      // Slow down before the crest. Creep forward until the restraint locks.
      const approach = Math.max(0, (iCrest - i) * ds)
      spd[i] = Math.min(cfg.vLift, Math.sqrt(6 ** 2 + 5 * approach), Math.sqrt(1 + 5 * (lip - i * ds)))
    } else if (cfg.cliff && i * ds <= release && i > iCliff) {
      spd[i] = Math.sqrt(2 * G * Math.min(i * ds - lip, ((release - i * ds) * slipTime) / catchTime))
    } else if (cfg.launch && i <= iCrest) {
      const d = Math.max(0, i * ds - sStop - 12)
      const thrust = (cfg.swingLaunch || vStation) ** 2 + 2 * (cfg.acceleration || 6) * d
      spd[i] = Math.sqrt(Math.max(25, Math.min(cfg.launch ** 2, thrust) - 2 * G * (P[i].y - 3)))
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
    spd[i] =
      cfg.swingLaunch || cfg.duel || peaks
        ? Math.sqrt((1 - f) * vBrakeIn ** 2 + f * vStation ** 2)
        : vBrakeIn + (vStation - vBrakeIn) * k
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
    if (
      peaks ||
      cfg.duel ||
      cfg.zeroG ||
      (cfg.swingLaunch && i > iStop && i < M - 1) ||
      (cfg.cliff && i * ds > release)
    ) {
      // Include acceleration along the tangent on the ballistic sections.
      const along = (spd[ip] ** 2 - spd[im] ** 2) / (4 * ds)
      Ax[i] += along * T[i].x
      Ay[i] += along * T[i].y
      Az[i] += along * T[i].z
    }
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
  const w = Math.round((peaks ? 8 : 4.2) / ds)
  for (let pass = 0; pass < 3; pass++) {
    Ax = smooth(Ax, w)
    Ay = smooth(Ay, w)
    Az = smooth(Az, w)
  }
  const wing = cfg.key === 'wing'
  const nearestWing = wing ? nearest(15, 3, 178) : 0
  const exit = wing ? nearest(28.5, 34.2, 232) : 0
  const roll = (lo, hi) => ({ start: nearest(...lo), end: nearest(...hi) })
  const loop = cfg.loop && roll(...cfg.loop)
  const twists = cfg.twists?.map(([start, end]) => roll(start, end)) || []
  const stall = cfg.stall && roll(...cfg.stall)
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
    if (
      (loop && i >= loop.start && i <= loop.end) ||
      (peaks && ((i >= peaks[1].start && i <= peaks[1].end) || (i >= peaks[2].start && i <= peaks[2].end)))
    ) {
      // Follow the loop through vertical without flipping the camera at the crown.
      a.set(0, t.z, -t.y)
    } else if (!invert) {
      const up = Y_AXIS.clone().addScaledVector(t, -t.y).normalize()
      a.addScaledVector(up, Math.max(0, 9 - a.dot(up)))
      if (stall && i >= stall.start && i <= stall.end) {
        // Roll in, hang inverted through the crest, then unwind along the same axis.
        const u = (i - stall.start) / (stall.end - stall.start)
        const phase = THREE.MathUtils.smoothstep(Math.min(u, 1 - u), 0, 0.39)
        a.copy(up).applyAxisAngle(t, Math.PI * phase)
      }
      for (const [j, twist] of twists.entries()) {
        if (i < twist.start || i > twist.end) continue
        const u = (i - twist.start) / (twist.end - twist.start)
        const spin = u - Math.sin(2 * Math.PI * u) / (2 * Math.PI)
        a.copy(up).applyAxisAngle(t, (j ? -1 : 1) * Math.PI * 2 * spin)
      }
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
    ties = [],
    columns = {}
  function tube(offR, offU, radius, sides, stride, mat) {
    if (cfg.swingLaunch || peaks) stride *= 2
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
    park.add(mesh)
    // Keep the full cross-section but use every fourth ring beyond the near field.
    function simplified(step, center = -1, skipSides = 1) {
      const far = []
      for (let r = 0; r < rings;) {
        const distance = Math.abs(center - r)
        const gap =
          center >= 0 && Math.min(distance, rings - distance) < rings / 16 ? 1 : Math.min(step, rings - r)
        for (let k = 0; k < sides; k += skipSides) {
          const a = r * sides,
            b = ((r + gap) % rings) * sides,
            next = (k + skipSides) % sides
          far.push(a + k, b + k, a + next, a + next, b + k, b + next)
        }
        r += gap
      }
      const simpler = new THREE.BufferGeometry()
      simpler.setAttribute('position', g.attributes.position)
      simpler.setAttribute('normal', g.attributes.normal)
      simpler.setIndex(far)
      return simpler
    }
    // Keep full detail around the current train. Build the extra strips
    // lazily on short tracks, since a visitor may never board them.
    // All variants share vertex data, with no rebuilding during a ride.
    const sections = []
    const section = (j) => (sections[j] ??= simplified(4, (rings * j) / 16))
    rails.push({
      mesh,
      near: g,
      distant: simplified(4),
      skyline: simplified(8, -1, 2),
      strip: radius < 0.05,
      section,
    })
    mesh.userData.dynamic = true
  }
  tube(-0.6, -0.2, 0.094, 8, 4, mats.rail)
  tube(0.6, -0.2, 0.094, 8, 4, mats.rail)
  tube(0, -0.75, 0.2, 6, 4, mats.spine)
  const glow = new THREE.MeshBasicMaterial({
    color: cfg.glow || (cfg.key === 'wing' ? 0xec99ff : cfg.launch ? 0xffdd72 : 0xfff1ca),
  })
  if (cfg.key === 'wing' || cfg.launch || cfg.glow) {
    for (const x of [-0.71, 0.71]) tube(x, -0.2, 0.023, 4, 4, glow)
  }
  const blue = cfg.duel && paint(0x00a2d9)
  const ice = cfg.duel && new THREE.MeshBasicMaterial({ color: 0x5bffff })
  if (cfg.duel) {
    for (const side of [-1, 1]) {
      tube(cfg.duel + side * 0.6, -0.2, 0.106, 6, 4, blue)
      tube(cfg.duel + side * 0.71, -0.2, 0.038, 4, 4, ice)
    }
    tube(cfg.duel, -0.68, 0.22, 5, 4, blue)
  }
  if (cfg.launch && !cfg.swingLaunch && !cfg.duel) {
    const arch = new THREE.TorusGeometry(3, 0.18, 6, 32)
    const strip = new THREE.TorusGeometry(2.81, 0.055, 5, 32)
    for (let j = 0; j < (cfg.backwards ? 20 : 12); j++) {
      for (const [geo, mat] of [
        [arch, MAT.dark],
        [strip, glow],
      ]) {
        const ring = new THREE.Mesh(geo, mat)
        ring.position.set(ox, 4, oz + 17 + j * 6.7)
        park.add(ring)
      }
    }
  }
  function instAlong(geo, mat, stride, offU, offR = 0) {
    const idxs = []
    for (let i = 0; i < M; i += stride) idxs.push(i)
    const im = new THREE.InstancedMesh(geo, mat, idxs.length)
    const m = new THREE.Matrix4(),
      p = new THREE.Vector3(),
      q = new THREE.Quaternion(),
      one = V3(1, 1, 1)
    idxs.forEach((i, n) => {
      p.copy(P[i]).addScaledVector(N[i], offU).addScaledVector(B[i], offR)
      q.set(quatA[i * 4], quatA[i * 4 + 1], quatA[i * 4 + 2], quatA[i * 4 + 3])
      m.compose(p, q, one)
      im.setMatrixAt(n, m)
    })
    im.castShadow = true
    im.receiveShadow = true
    park.add(im)
    // Spatial blocks let stereo views skip the thousands of ties hidden in distant track.
    const blocks = []
    for (let start = 0; start < im.count; start += 128) {
      const count = Math.min(128, im.count - start)
      const block = new THREE.InstancedMesh(geo, mat, count)
      block.instanceMatrix.array.set(im.instanceMatrix.array.subarray(start * 16, (start + count) * 16))
      block.computeBoundingSphere()
      block.receiveShadow = true
      block.visible = false
      blocks.push(block)
      park.add(block)
    }
    ties.push({ im, blocks })
  }
  if (cfg.duel) instAlong(new THREE.BoxGeometry(1.44, 0.28, 0.15), blue, 6, -0.37, cfg.duel)
  instAlong(new THREE.BoxGeometry(1.36, 0.08, 0.16), mats.tie, 8, -0.32)
  instAlong(new THREE.BoxGeometry(0.16, 0.46, 0.16), mats.tie, 8, -0.55)
  {
    const idxs = []
    // Phase the columns along the track so crossings clear the trains below.
    for (let i = cfg.supportOffset || 0; i < M; i += peaks ? 62 : 40) {
      if (peaks && (P[i].y > 425 || (i < iCliff && P[i].y > 180))) continue
      if (N[i].y > 0.45 && P[i].y > 1.4) {
        const pt = P[i]
        if (
          !P.some(
            (p, j) => j % 4 === 0 && p.y < pt.y - 2.4 && (p.x - pt.x) ** 2 + (p.z - pt.z) ** 2 < 3.8 ** 2,
          )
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
      const r = Math.min(1.23, 0.22 + h * 0.007)
      const base = V3(sp.x, 0, sp.z)
      // Rake supports away from the midway. The head stays exactly at the
      // rail spine while the concrete footing sits beyond the shopfronts.
      if (!cfg.summit && !cfg.duel && Math.abs(sp.x - 42) < 6 && sp.z > -9 && sp.z < 77) {
        base.x = sp.x < 42 ? 31 : 53
      }
      if (base.x === sp.x) m.compose(base, qI, V3(r, h, r))
      else {
        const axis = sp.clone().sub(base)
        const length = axis.length()
        const tilt = new THREE.Quaternion().setFromUnitVectors(Y_AXIS, axis.normalize())
        m.compose(base, tilt, V3(r, length, r))
      }
      sup.setMatrixAt(n, m)
      m.compose(base, qI, V3(1, 1, 1))
      foot.setMatrixAt(n, m)
      if (!cfg.summit && !cfg.duel) obstacle(base.x, base.z, Math.max(1.14, r + 0.24))
    })
    sup.castShadow = true
    sup.receiveShadow = true
    foot.receiveShadow = true
    const distant = new THREE.CylinderGeometry(1, 1, 1, 5, 1, true).translate(0, 0.5, 0)
    Object.assign(columns, { sup, foot, near: sg, distant })
    park.add(sup, foot)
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
    park.add(sign)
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
    if (cfg.duel) {
      // Race shells wrap around the floor and bulkheads.
      body.splice(1, 2)
      trim.splice(0, 2)
    }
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
    // Rear bulkhead and twin tail lamps are visible from following cars.
    box(1.42, 0.36, 0.04, 0, 0.59, 1.056, MAT.dark, g)
    box(1.36, 0.038, 0.055, 0, 0.669, 1.08, mats.trim, g)
    for (const edge of [-1, 1]) {
      box(0.17, 0.068, 0.048, edge * 0.548, 0.547, 1.081, glow, g)
      for (const row of [1.12, 1.24, 1.36]) box(0.5, 0.028, 0.04, edge * 0.42, row, 0.417, mats.body, g)
    }
    if (c === 0) {
      const handles = new THREE.Group()
      handles.name = 'frontHandles'
      g.add(handles)
      const bar = paint(0xb9c1c4)
      for (const x of [-0.42, 0.42]) {
        for (const side of [-1, 1])
          strut(V3(x + side * 0.23, 0.53, -1.24), V3(x + side * 0.23, 0.87, -1.04), 0.024, bar, handles)
        strut(V3(x - 0.23, 0.87, -1.04), V3(x + 0.23, 0.87, -1.04), 0.027, bar, handles)
        strut(V3(x - 0.16, 0.87, -1.04), V3(x + 0.16, 0.87, -1.04), 0.035, MAT.dark, handles)
        box(0.66, 0.19, 0.04, x, 0.59, -1.445, MAT.dark, handles)
        box(0.48, 0.023, 0.045, x, 0.64, -1.44, glow, handles)
        for (let j = -2; j <= 2; j++) box(0.07, 0.017, 0.045, x + j * 0.1, 0.571, -1.44, mats.trim, handles)
        for (const edge of [-1, 1]) {
          const xx = x + edge * 0.23
          box(0.105, 0.15, 0.09, xx, 0.51, -1.27, MAT.dark, handles)
          cyl(0.027, 0.027, 0.045, xx, 0.52, -1.207, bar, handles).rotation.x = Math.PI / 2
        }
      }
      batch(handles)
    }
    if (cfg.duel) racingShell(g, c === 0, mats.body, mats.trim, MAT.dark, glow)
    batch(g)
    park.add(g)
    cars.push(g)
  }

  const zones = cfg.zones.map((z) => ({
    i0: nearest(...z.from) - 12,
    i1: nearest(...z.to) + 12,
    text: z.text,
  }))
  const valley = cfg.cliff ? nearest(...cfg.zones[0].to) : 0
  const tunnelStart = lip + 127,
    tunnelEnd = valley * ds + 64
  const gates = cfg.cliff && { start: nearest(...cfg.zones[2].to) * ds - 152, stride: 24, count: 10 }
  const solar = cfg.swingLaunch && buildEclipse(park, sampleAt, zones, ds, sStop)
  const storm = peaks && buildStratos(coast, scene, sampleAt, P, peaks, ds, ox, oz)
  const scenery = solar?.root || (cfg.cliff && buildAbyss(park, sampleAt, tunnelStart, tunnelEnd, gates))
  const c = {
    name: cfg.name,
    key: cfg.key,
    trim: cfg.mats.body,
    accent: cfg.glow || (cfg.key === 'redline' ? 0xff6934 : cfg.key === 'wing' ? 0xff6eff : 0x5eecff),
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
    backwards: !!cfg.backwards,
    cliff: !!cfg.cliff,
    summit: cfg.summit,
    firstDrop: cfg.cliff ? Math.round(P[iCrest].y - P[valley].y) : undefined,
    tunnelEnd: cfg.cliff ? tunnelEnd : undefined,
    hanging: false,
    swing: cfg.swingLaunch ? swingLaunch(cfg.swingLaunch) : null,
    ringAt: solar ? (i) => solar.ringAt(i * ds > L - 200 ? i * ds - L : i * ds) : undefined,
    laps: 0,
    launch: !!cfg.launch,
    zeroG: !!cfg.zeroG,
    floats: cfg.zeroG ? zones.length : 0,
    maxH: Math.round(P[iCrest].y - 3),
    vMax,
    inversions: cfg.inversions,
    sampleAt,
    arrAt,
    idxAt,
  }
  // On the reversed train the open view is at the trailing end. Keep car
  // models, seated cameras and instruments on the same physical row.
  const turn = new THREE.Quaternion().setFromAxisAngle(Y_AXIS, Math.PI)
  c.rowAt = (offset) => c.s - (c.backwards ? 12 - offset : offset)
  c.sampleCar = (offset, p, q) => {
    sampleAt(c.rowAt(offset), p, q)
    if (c.backwards) q.multiply(turn)
  }
  const samples = P.filter((_, i) => i % 64 === 0)
  if (cfg.duel) {
    c.race = raceController(
      c,
      (...args) => {
        effect(...args)
        if (inXR && !vr.dash) {
          if (args[0] === 'gold') onboard.announce('Trigger now!', 1.7)
          if (args[0] === 'nitro' || args[0] === 'perfect')
            onboard.announce(args[0] === 'nitro' ? 'Boost!' : 'Perfect boost!', 1.4)
          if (args[0] === 'prize' || args[0] === 'brake') onboard.announce(c.race.hud(true)[0], 4)
        }
      },
      pulse,
    )
    c.rivalCars = cars.map((car) => {
      const rival = car.clone()
      rival.traverse((o) => {
        if (o.material === mats.body) o.material = blue
        if (o.material === mats.trim || o.material === glow) o.material = ice
      })
      park.add(rival)
      return rival
    })
  }
  const station = buildStation(park, ox, oz, cfg, cars)
  const handles = cars[0].getObjectByName('frontHandles')
  c.detail = function (eye, riding) {
    station(eye, c)
    handles.visible = !(cur().ref === c && (inXR ? !vr.wing && vr.seat === 0 : view === 'rider'))
    const near = riding || samples.some((p) => p.distanceToSquared(eye) < (inXR ? 24 ** 2 : 130 ** 2))
    const showTrain = !inXR || cars[0].position.distanceToSquared(eye) < 165 ** 2
    for (const car of cars) car.visible = showTrain
    const far = inXR && !near && !samples.some((p) => p.distanceToSquared(eye) < 155 ** 2)
    // Keep tall shafts visible when their top is in the fog but their base is close.
    const range = 2.12 / scene.fog.density + ds * 32
    const obscured = far && !samples.some((p) => (eye.x - p.x) ** 2 + (eye.z - p.z) ** 2 < range ** 2)
    columns.sup.visible = !obscured
    columns.foot.visible = !far
    columns.sup.geometry = far ? columns.distant : columns.near
    if (scenery) scenery.visible = !far
    if (solar) solar.light(c === cur().ref, t, eye)
    if (storm) storm.update(c === cur().ref, eye, t, haunted)
    for (const rail of rails) {
      rail.mesh.visible = !obscured && !(far && rail.strip)
      rail.mesh.geometry = riding
        ? rail.section((Math.round((c.s / L) * 16) + 16) % 16)
        : near
          ? rail.near
          : far
            ? rail.skyline
            : rail.distant
    }
    for (const { im, blocks } of ties) {
      im.visible = near && !inXR
      for (const block of blocks)
        block.visible = inXR && near && block.boundingSphere.distanceToPoint(eye) < 185
    }
  }
  c.update = function (dt) {
    if (c.hold > 0) {
      c.hold = Math.max(0, c.hold - dt)
      c.v = 0
      if (peaks && c.hanging) {
        if (!c.hold) c.hanging = false
      } else if (c.hanging) {
        // Integrate the slip and the brake analytically, including at reduced XR pace.
        const elapsed = Math.max(0, holdTime - c.hold - firstLock)
        if (elapsed < slipTime) {
          c.s = lip + 0.5 * G * elapsed ** 2
          c.v = G * elapsed
        } else {
          const left = Math.max(0, slipTime + catchTime - elapsed)
          c.v = ((G * slipTime) / catchTime) * left
          c.s = release - 0.5 * c.v * left
        }
        if (!c.hold) c.hanging = false
      }
      return
    }
    if (c.swing?.advance(c, dt)) return
    let target = arrAt(spd, c.s) + (c.race?.extra || 0)
    if (c.s < sStop) target = Math.min(target, Math.sqrt(0.16 + 3.2 * (sStop - c.s)))
    c.v = Math.min(target, c.v + 12 * dt)
    const prev = c.s
    c.s += c.v * dt
    if ((peaks || cfg.cliff) && prev < lip && c.s >= lip) {
      c.s = lip
      c.hanging = true
      c.hold = peaks ? 3.25 : holdTime
      c.v = 0
    }
    if (c.s >= L) c.s -= L
    if (prev < sStop && c.s >= sStop) {
      c.hold = 5
      c.v = 0
      c.s = sStop
      c.swing?.reset()
      c.laps++
    }
    c.race?.step(prev, dt)
  }
  const lane = V3()
  c.place = function () {
    for (let k = 0; k < cars.length; k++) {
      c.sampleCar(k * 3, cars[k].position, cars[k].quaternion)
      if (c.race) {
        const car = c.rivalCars[k]
        sampleAt(c.race.rival - 3 * k, car.position, car.quaternion)
        car.position.add(lane.set(cfg.duel, 0, 0).applyQuaternion(car.quaternion))
      }
    }
  }
  c.onLift = (i) => !cfg.launch && c.hold <= 0 && i > iLiftStart && i <= iCrest
  c.gateAt = (i) => {
    if (!gates) return -1
    const gate = Math.floor((i * ds - gates.start + 8) / gates.stride)
    return gate >= 0 && gate < gates.count ? gate : -1
  }
  c.clearView = () =>
    peaks
      ? (c.s > iCrest * ds - 130 && c.s < peaks[1].start * ds + 90) ||
        peaks.slice(1).some((r) => c.s >= r.start * ds - 12 && c.s <= r.end * ds + 18)
      : c.swing
        ? c.s < zones[2].i1 * ds + 20 || (c.s >= stall.start * ds - 15 && c.s <= stall.end * ds + 25)
        : c.cliff &&
          ((c.s >= iCrest * ds - 24 && c.s <= tunnelEnd + 12) ||
            (c.s >= gates.start - 42 && c.s <= gates.start + gates.stride * gates.count + 12) ||
            (c.s >= stall.start * ds - 8 && c.s <= stall.end * ds + 20))
  c.phaseAt = (i) => {
    if (peaks) {
      const [drop, first, second, roll] = peaks
      if (c.hanging) return 'edge'
      if (c.hold > 0) return ''
      if (i >= iLiftStart && i < iCrest - 24) return 'lift'
      if (c.s < lip && i >= iCrest - 24) return 'summit'
      if (c.s >= lip && i < drop.end - 180) return 'dive'
      if (i >= drop.end - 180 && i < first.start + 60) return 'skim'
      if (i >= first.start && i <= first.end) return 'loop 1'
      if (i >= second.start && i <= second.end) return 'loop 2'
      if (i >= roll.start && i <= roll.end) return 'roll'
      return ''
    }
    if (c.swing) {
      if (c.hold > 0) return ''
      if (c.swing.phase) return c.swing.phase
      if (c.s >= sStop && i < zones[0].i0) return 'boost'
      if (i >= zones[0].i0 && i < iCrest) return 'ascent'
      if (i >= iCrest && i < zones[2].i0) return 'spiral'
      if (i >= zones[2].i0 && i <= zones[2].i1) return 'corona'
      if (i >= stall.start && i <= stall.end) return 'stall'
      if (twists.some((r) => i >= r.start && i <= r.end)) return 'roll'
      return ''
    }
    if (!c.cliff) return ''
    if (c.hanging) {
      if (c.hold > holdTime - firstLock) return 'locked'
      return c.hold > lastLock + catchTime ? 'slip' : 'catch'
    }
    if (c.s >= release && i * ds < tunnelStart) return 'dive'
    if (i * ds >= tunnelStart && i * ds <= tunnelEnd) return 'tunnel'
    if (c.gateAt(i) >= 0) return 'gates'
    if (i >= stall.start && i <= stall.end) return 'stall'
    return ''
  }
  c.loadAt = (i) => {
    if (peaks && c.hanging) return 1
    if (c.swing?.phase && !c.hold) return c.swing.load(c, i)
    if (c.hold <= 0) return c.gA[i]
    if (c.hanging && c.hold <= holdTime - firstLock && c.hold > lastLock)
      return c.hold > lastLock + catchTime ? 0 : 1 + slipTime / catchTime
    return 1
  }
  c.floating = (i) => {
    if (c.hold > 0 || c.gA[i] >= 0.15) return false
    if (c.cliff) return (i * ds > release && i < valley) || (i >= stall.start && i <= stall.end)
    if (peaks) return i > iCliff && i < iBrake
    if (c.swing) return !c.swing.phase && i >= iCrest - 65 && i < iBrake
    return c.zeroG && zones.some((z) => i >= z.i0 && i <= z.i1)
  }
  c.msg = function (i) {
    if (c.race) return c.race.hud(false).join('  ·  ')
    const phase = c.phaseAt(i)
    if (peaks && phase) {
      if (phase === 'lift')
        return 'Express lift · ' + Math.round((P[i].y - 3) / 0.3048).toLocaleString('en-US') + ' ft'
      if (phase === 'summit') return 'One mile up · 5,280 ft'
      if (phase === 'edge') return 'Release in ' + Math.ceil(c.hold) + '…'
      if (phase === 'dive') return 'Mile dive'
      if (phase === 'skim') return 'Waterline!'
      if (phase === 'loop 1') return 'Thunder loop'
      if (phase === 'loop 2') return 'Lightning loop'
      if (phase === 'roll') return 'Zero-G roll'
    }
    if (c.swing && phase) return c.swing.messages[phase]
    if (phase === 'locked') return 'Brakes locked…'
    if (phase === 'slip') return 'Slip!'
    if (phase === 'catch') return 'Caught!'
    if (phase === 'tunnel') return 'Into the Abyss'
    if (phase === 'gates') return 'Through the gates'
    if (phase === 'stall') return 'Zero-G stall'
    if (c.floating(i)) return 'ZERO G'
    if (c.hold > 0)
      return (
        (c.backwards || c.swing ? 'Reverse launch in ' : 'Boarding — dispatch in ') + Math.ceil(c.hold) + 's'
      )
    if (c.backwards && i >= iStop && i < iCrest) return i < iLiftStart ? 'Reverse launch!' : 'Backwards climb'
    if (c.cliff && i >= iCrest - 30 && i < iCliff) return 'Over the edge…'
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
    c.race?.reset()
    c.swing?.reset()
    c.hanging = false
    c.s = sStop
    c.v = 0
    c.hold = holdFor
  }
  return c
}
// Build the offshore course separately. Its seascape fills the entire horizon
// and the valley never needs to be rendered below the ocean.
const coasters = COASTERS.map((cfg) => {
  const start = park.children.length
  const track = buildCoaster(cfg)
  if (cfg.summit) {
    coast.add(...park.children.slice(start))
    batch(coast)
  } else if (cfg.duel) {
    caldera.add(...park.children.slice(start))
    batch(caldera)
    track.volcano = buildCaldera(caldera, track, cfg)
  }
  return track
})

// ---------------------------------------------------------------- flat rides
const flatRides = buildRides(park)
const [ferris, carousel, tower, swing, sling, pendulum, pod] = flatRides.rides

// ---------------------------------------------------------------- paths, plaza, entrance, stalls, lamps
promenade(park)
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
  [42, -100, 93, -81, 5],
  [93, -81, 93, -44, 5],
  [93, -44, 104, -44, 5],
  [-88, 102, -59, 160, 5],
  [42, -100, 42, -144, 6],
  [37.5, 22, 35, 22, 3.86],
  [46.5, 9.5, 49, 9.5, 3.86],
]
for (const [x1, z1, x2, z2, w] of PATHS) {
  const dx = x2 - x1,
    dz = z2 - z1
  const g = new THREE.BoxGeometry(w, 0.08, Math.hypot(dx, dz))
  g.rotateY(Math.atan2(dx, dz)).translate((x1 + x2) / 2, 0.04, (z1 + z2) / 2)
  park.add(paving(g))
}
park.add(paving(new THREE.CircleGeometry(30, 48).rotateX(-Math.PI / 2).translate(55, 0.07, 110)))
const district = buildDistrict(park)
const walkway = (function lamps() {
  const spots = []
  for (let z = -70; z <= 100; z += 20) {
    if (z === -50) continue
    spots.push([36, z], [48, z === 10 ? 6.1 : z])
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
    obstacle(x, z, 0.42)
    m.compose(V3(x, 0, z), qI, V3(1, 1, 1))
    posts.setMatrixAt(i, m)
    globes.setMatrixAt(i, m)
  })
  posts.castShadow = true
  park.add(posts, globes)
  return midwayLights(park, spots)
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
  ...games.map((g) => [g.x, g.z, 12]),
  [55, 110, 38],
  [-92, 100, 36],
  [152, 122, 12],
  [152, 40, 17],
  [-59, 165, 12],
  [-86, 165, 7],
  [-32, 165, 7],
  [42, -78, 20],
  [42, -152, 14],
  [0, -10, 13],
  [190, -70, 13],
]
function blocked(x, z) {
  if (Math.abs(x - 112) < 19 && Math.abs(z + 44) < 49) return true
  if (nearTrack(x, z, 9)) return true
  for (const [zx, zz, zr] of ZONES) if (Math.hypot(x - zx, z - zz) < zr) return true
  for (const [x1, z1, x2, z2, w] of PATHS) if (segDist(x, z, x1, z1, x2, z2) < w / 2 + 6) return true
  return false
}
valley.plant(blocked, rand, obstacle)
batch(park)

const people = createVisitors(scene, coasters, flatRides.rides, shops)
// ---------------------------------------------------------------- comfort vignette (child of the rider camera, so it follows the headset)
const vigMat = new THREE.ShaderMaterial({
  transparent: true,
  depthTest: false,
  depthWrite: false,
  uniforms: { k: { value: 0 }, fade: { value: 0 } },
  vertexShader: 'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(uv*2.0-1.0,0.0,1.0);}',
  fragmentShader:
    'varying vec2 vUv;uniform float k;uniform float fade;void main(){float d=distance(vUv,vec2(0.5))*2.0;gl_FragColor=vec4(0.0,0.0,0.0,max(fade,smoothstep(.55,1.25,d)*k));}',
})
const vig = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), vigMat)
vig.position.z = -0.5
vig.renderOrder = 999
vig.frustumCulled = false
riderCam.add(vig)

let sound,
  muted = false
let ambient = 0.8
function initSound() {
  try {
    sound ??= createSound()
    sound.theme(haunted)
    sound.mute(muted)
    sound.resume()
  } catch {
    /* Keep the park playable without audio output. */
  }
}
const effect = (...args) => {
  sound?.fx(...args)
  if (inXR && cur().kind === 'game' && (args[0] === 'score' || args[0] === 'prize'))
    pulse(0.43, args[0] === 'prize' ? 200 : 76)
}
const listenerRight = V3(),
  carRight = V3(),
  carFront = V3()
function updateAudio(a, v, onLift, dt) {
  if (!sound) return
  if (paused || menu.open || document.hidden || !title.hidden) {
    sound.play(false)
    return
  }
  const camera = inXR || view === 'rider' ? riderCam : freeCam
  camera.updateWorldMatrix(true, false)
  listenerRight.setFromMatrixColumn(camera.matrixWorld, 0)
  sound.update({
    a,
    v,
    onLift,
    dt,
    rate,
    scale: rate * (inXR ? vr.pace / 100 : 1),
    t: t - flatEpoch,
    eye: rig.position,
    right: listenerRight,
    frontPan: inXR ? listenerRight.dot(carFront.set(0, 0, -1).applyQuaternion(rig.quaternion)) : 0,
    sidePan: inXR ? listenerRight.dot(carRight.set(1, 0, 0).applyQuaternion(rig.quaternion)) : 1,
    wing: inXR && a.ref ? vr.wing : 0,
    ambient,
    music: $('music').checked,
    seat: inXR ? vr.seat : 0,
  })
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) sound?.play(false)
})
$('ambience').oninput = (e) => (ambient = Number(e.target.value) / 100)
// ---------------------------------------------------------------- attractions
let haunted = true
try {
  haunted = localStorage.getItem('coasterland.fright') !== 'off'
} catch {}
document.body.classList.toggle('fright', haunted)
const fright = buildFright(scene, rig, coasters, effect, pulse)
const midway = buildMidway(park, effect, fright)

const coasterCards = coasters.map((ref) => ({
  name: ref.name,
  kind: 'coaster',
  ref,
  sub: Math.round(ref.vMax * 3.6) + ' km/h',
}))
function thrillRide(name, ride, type, pitch) {
  const motion = ride.motion
  return {
    name,
    kind: 'flat',
    marker: () => ride.seat,
    sub: type + ' · ' + motion.height + ' m',
    motion,
    pitch,
    animate: ride.animate,
    msg: (time) => motion.pose(time).message,
  }
}
// Keep the published attraction IDs for the park, games and recorded scores.
const ATTRACTIONS = [
  ...coasterCards.slice(0, 5),
  { name: 'Sky Wheel', kind: 'flat', marker: () => ferris.seat, sub: 'Ferris wheel · 48 m' },
  { name: 'Carousel', kind: 'flat', marker: () => carousel.seat, sub: 'Gentle · all ages' },
  thrillRide('Free Fall', tower, 'Double drop', -0.27),
  { name: 'Sky Swing', kind: 'flat', marker: () => swing.seat, sub: 'Chair swing' },
  { name: 'Walk the park', kind: 'walk', sub: 'Balloon Rally · 6 stops' },
  ...games,
  ...coasterCards.slice(5, 7),
  thrillRide('Slingshot', sling, 'Capsule flip', -0.18),
  thrillRide('Havoc', pendulum, 'Pendulum', -0.17),
  thrillRide('Zero G', pod, 'Launch pod', -0.21),
  ...coasterCards.slice(7),
  { name: 'Slipstream', kind: 'flight', key: 'slipstream', sub: 'Air race  /  18 rings' },
  { name: 'Pulse', kind: 'rhythm', key: 'pulse', sub: 'Rhythm  /  128 BPM' },
  ...stormCards,
]
let flight, rhythm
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
  returnSpot = null,
  moving = false
const walkPos = V3(42, 0, -62)
const stride = { speed: 0, steps: 0, distance: 0, turf: false }
let benchSeat = null
function stopWalking() {
  stride.speed = stride.distance = walkSpeed = 0
  moving = false
}
function sit(bench) {
  stopWalking()
  fade = 1
  if (benchSeat) {
    walkPos.copy(benchSeat.from)
    benchSeat = null
  } else {
    benchSeat = { ...bench, from: walkPos.clone() }
    walkPos.set(bench.x + 0.14 * Math.sin(bench.yaw), 0, bench.z + 0.14 * Math.cos(bench.yaw))
    yaw = walkYaw = bench.yaw + Math.PI
    pitch = 0
    setView('rider')
  }
  pulse(0.16, 48)
  lastNear = null
}
function paved(x, z) {
  return (
    Math.hypot(x - 55, z - 110) < 30 || PATHS.some(([a, b, c, d, w]) => segDist(x, z, a, b, c, d) < w / 2)
  )
}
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
  // During finite differencing only the active ride needs to move.
  const sample = a.animate || flatRides.update
  const at = tt - flatEpoch
  sample(at - h)
  mk.updateWorldMatrix(true, false)
  kpm.setFromMatrixPosition(mk.matrixWorld)
  sample(at + h)
  mk.updateWorldMatrix(true, false)
  kpp.setFromMatrixPosition(mk.matrixWorld)
  sample(at)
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
// The thumbstick previews a short hop along a park path. Release to move;
// cancel by aiming away from the paving or by opening the menu.
function pathHop() {
  const marker = new THREE.Group()
  park.add(marker)
  const paint = new THREE.MeshBasicMaterial({ color: 0x62ffe5, side: THREE.DoubleSide })
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.34, 0.461, 36), paint)
  ring.rotation.x = -Math.PI / 2
  const pin = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.27, 8), paint)
  pin.rotation.z = Math.PI
  pin.position.y = 0.34
  marker.add(ring, pin)
  const trail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 6, 4), paint, 21)
  trail.frustumCulled = false
  park.add(trail)
  const pos = V3(),
    m = new THREE.Matrix4(),
    to = V3()
  let valid = false,
    active = false,
    locked = false
  marker.visible = trail.visible = false
  function cancel() {
    locked = active || locked
    valid = active = marker.visible = trail.visible = false
  }
  function aim(hand) {
    if (!controllerRay(hand?.c)) return cancel()
    const ray = raycaster.ray
    const d = ray.direction
    // Parabolic arc intersects the walking plane at the positive root.
    const v = 13 * d.y
    const time = (v + Math.sqrt(Math.max(0, v * v + 19.62 * (ray.origin.y - 0.105)))) / 9.81
    ray.at(13 * time, to)
    const x = to.x,
      z = to.z
    const path = PATHS.some(([x1, z1, x2, z2, w]) => segDist(x, z, x1, z1, x2, z2) < w / 2 - 0.32)
    const safe =
      clearPath(x, z) &&
      Math.hypot(x + 155, z + 125) > 6 &&
      Math.hypot(x - 265, z + 115) > 6 &&
      Math.hypot(x - 24, z - 240) > 6 &&
      !games.some((g) => Math.abs(g.z - z) < 3 && Math.abs(g.x - x) < 0.6)
    valid =
      time > 0.05 &&
      time < 1.72 &&
      d.y < 0.54 &&
      d.y > -0.94 &&
      safe &&
      (path || Math.hypot(x - 55, z - 110) < 29)
    paint.color.setHex(valid ? 0x62ffe5 : 0xff5c40)
    marker.position.set(x, 0.105, z)
    marker.visible = trail.visible = active = true
    for (let j = 0; j < 21; j++) {
      const dt = ((j + 1) * time) / 22
      ray.at(13 * dt, pos)
      pos.y -= 4.905 * dt * dt
      trail.setMatrixAt(j, m.makeTranslation(pos.x, pos.y, pos.z))
    }
    trail.instanceMatrix.needsUpdate = true
  }
  function update(stick) {
    if (stick > -0.25) {
      if (active && valid) {
        benchSeat = null
        stopWalking()
        walkPos.set(to.x, 0, to.z)
        fade = 1
        pulse(0.28, 62, 'right')
      }
      cancel()
      locked = false
    }
    if (locked) return false
    if (stick < -0.68 || active) aim(hands.find((h) => h.side === 'right'))
    return active
  }
  return { update, cancel, state: () => (active ? { valid, target: to.toArray() } : null) }
}
const hop = pathHop()
let lastNear = null
const wrist = V3()
function waveAtGuests(dt) {
  if (!dt) return
  for (const h of hands) {
    const grip = h.grip.visible ? h.grip : h.c
    // Express the wrist in head space, so snap turns and path hops cannot
    // count as sweeps. Require an actual reversal with the hand raised.
    wrist.copy(grip.position).sub(riderCam.position).applyQuaternion(tmpQ.copy(riderCam.quaternion).invert())
    if (toys.held(h) || !grip.visible || wrist.y < -0.19 || wrist.z > -0.12 || hop.state()) {
      h.wave = null
      continue
    }
    if (!h.wave || t - h.wave.time > 0.98) h.wave = { time: t, edge: wrist.x, dir: 0 }
    const w = h.wave,
      dx = wrist.x - w.edge
    if (w.dir * dx > 0) w.edge = wrist.x
    else if (Math.abs(dx) > 0.146) {
      if (w.dir && people.greet(walkPos, fwd, t)) {
        pulse(0.14, 54, h.side)
        onboard.announce('A guest waved back!', 1.25)
      }
      w.edge = wrist.x
      w.dir = Math.sign(dx)
    }
  }
}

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
  let turnX = 0,
    teleportY = 0
  for (const src of session.inputSources) {
    const gp = src.gamepad
    if (!gp || !gp.axes) continue
    const ax = gp.axes.length >= 4 ? [gp.axes[2], gp.axes[3]] : [gp.axes[0] || 0, gp.axes[1] || 0]
    const dz = (v) => (Math.abs(v) < 0.15 ? 0 : v)
    if (src.handedness === 'right') {
      turnX = dz(ax[0])
      teleportY = ax[1]
    } else {
      vrMove.r += dz(ax[0])
      vrMove.f += -dz(ax[1])
    }
  }
  if (hop.update(teleportY)) {
    vrMove.r = vrMove.f = 0
    return
  }
  if (Math.abs(turnX) > 0.7) {
    if (!turnLatched) {
      walkYaw -= (Math.sign(turnX) * Math.PI) / 6
      turnLatched = true
      fade = 0.78
    }
  } else if (Math.abs(turnX) < 0.3) turnLatched = false
}
function clearPath(x, z) {
  if (solids.get(cell(x, z))?.some((p) => (x - p.x) ** 2 + (z - p.z) ** 2 < p.r2)) return false
  return (
    district.clear(x, z) &&
    passport.clear(x, z) &&
    rally.clear(x, z) &&
    booths.clear(x, z) &&
    toys.clear(x, z)
  )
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
  } else {
    mf += guide.axis.f
    mr += guide.axis.r
  }
  const mag = Math.hypot(mf, mr)
  if (benchSeat && mag > 0.18) sit()
  const jog =
    keys.ShiftLeft || keys.ShiftRight || (inXR && hands.some((h) => h.source?.gamepad?.buttons[4]?.pressed))
  const touch = !inXR && (guide.axis.f || guide.axis.r)
  const input = Math.min(1, mag)
  // A short acceleration ramp and a firmer heel plant on release. Never
  // translate or roll the head to simulate steps on a tracked headset.
  const top = jog ? 3.6 : touch ? 1.8 + 1.8 * THREE.MathUtils.smoothstep(input, 0.76, 1) : 1.8
  const target = mag > 0.05 && !benchSeat ? top * input : 0
  if (target) {
    stride.dx = (fwd.x * mf + right.x * mr) / mag
    stride.dz = (fwd.z * mf + right.z * mr) / mag
  }
  stride.speed += clamp(target - stride.speed, -54 * dt, 21 * dt)
  if (hop.state()) stopWalking()
  const x = walkPos.x,
    z = walkPos.z
  if (stride.speed > 0) {
    const nextX = x + stride.dx * stride.speed * dt
    const nextZ = z + stride.dz * stride.speed * dt
    if (clearPath(nextX, walkPos.z)) walkPos.x = nextX
    if (clearPath(walkPos.x, nextZ)) walkPos.z = nextZ
    walkPos.x = clamp(walkPos.x, -380, 410)
    walkPos.z = clamp(walkPos.z, -260, 255)
  }
  for (const g of games) {
    if (Math.abs(walkPos.z - g.z) < 2.88 && Math.abs(walkPos.x - g.x) < 4.4) {
      if (g.x < 42 && walkPos.x < g.x - 0.36) walkPos.x = g.x - 0.36
      if (g.x > 42 && walkPos.x > g.x + 0.36) walkPos.x = g.x + 0.36
    }
  }
  const travelled = Math.hypot(walkPos.x - x, walkPos.z - z)
  if (dt > 0) {
    walkSpeed = travelled / dt
    moving = walkSpeed > 0.05
    stride.distance += travelled
    stride.turf = !paved(walkPos.x, walkPos.z)
    const length = 0.55 + 0.177 * walkSpeed
    if (stride.distance >= length && moving) {
      stride.distance %= length
      stride.steps++
      effect(stride.turf ? 'grass' : 'step', stride.steps % 2 ? 0.16 : -0.16, 0.45 + 0.15 * walkSpeed)
    }
  }
  rally.update(walkPos, t)
  if (inXR) {
    const near = nearby()
    if (!near || near.kind === 'bench') waveAtGuests(dt)
    if (near && lastNear !== near)
      onboard.announce(
        near.kind === 'arcade'
          ? 'Aim or reach   •   Hold trigger to grab'
          : near.activity
            ? booths.hint(near)
            : 'Trigger   •   ' + walkAction(near),
        3,
      )
    lastNear = near
  }
  const eye = benchSeat ? 1.24 : inXR ? 1.6 : 1.7
  rig.position.set(walkPos.x, eye, walkPos.z)
  if (inXR) rig.quaternion.setFromAxisAngle(Y_AXIS, walkYaw)
  else rig.quaternion.identity()
}

// ---------------------------------------------------------------- the player's seat each frame
function placeRig(dt) {
  const a = cur()
  if (a.kind === 'coaster') {
    const c = a.ref
    c.sampleCar(inXR ? vr.seat * 6 : 0, tmpP, tmpQ)
    rig.quaternion.copy(tmpQ)
    const x = inXR && vr.wing ? vr.wing * wingOffset : 0.42
    rig.position.copy(tmpP).add(tmpO.set(x, 1.36, 0).applyQuaternion(tmpQ))
  } else if (a.kind === 'flat') {
    const mk = a.marker()
    mk.updateWorldMatrix(true, false)
    mk.matrixWorld.decompose(tmpP, tmpQ, tmpS)
    rig.position.copy(tmpP)
    rig.quaternion.copy(tmpQ)
  } else if (a.storm) {
    a.storm.place(rig, comfort, haunted, inXR, hands, lookPivot)
    hudSpeed = a.storm.speed
  } else if (a.rhythm) {
    rhythm.pose(rig, inXR, comfort, riderCam.aspect)
    hudSpeed = rhythm.speed
  } else if (a.flight) {
    a.flight.pose(paused ? 0 : dt, rig, inXR, comfort)
    hudSpeed = a.flight.speed
  } else if (a.kind === 'game') {
    midway.place(
      rig,
      inXR ? 0 : Math.max(0, 1.85 / (riderCam.aspect * Math.tan((riderCam.fov * Math.PI) / 360)) - 2.5),
    )
  } else {
    if (!menu.open && !paused) updateWalk(dt)
  }
}
// every ride's motion is a pure function of ride time, which is what lets flatKin difference it
let flatEpoch = 0
function updateRides(tt) {
  flatRides.update(tt - flatEpoch)
}
function updatePark(dt) {
  updateRides(t)
  valley.update(t)
}
function updateCameras(dt) {
  const k = 1 - Math.exp(-5 * dt)
  if (inXR) return
  if (view === 'rider') {
    lookPivot.rotation.set(pitch, yaw, 0)
    return
  }
  lookPivot.rotation.set(0, 0, 0)
  if (view === 'chase') {
    tmpT.set(0, 0, -1).applyQuaternion(rig.quaternion)
    if (cur().ref?.backwards) tmpT.negate()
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
    if (cur().flight || cur().rhythm) {
      freeCam.position.copy(rig.position).add(tmpO.set(21, 10, 24))
      freeCam.lookAt(rig.position)
      return
    }
    if (cur().ref?.race) {
      freeCam.position.set(-4450 + Math.cos(a) * 610, 340, 280 + Math.sin(a) * 740)
      freeCam.lookAt(-4450, 20, 280)
      return
    }
    if (cur().ref?.summit) {
      freeCam.position.set(1390 + Math.cos(a) * 1450, 890 + Math.sin(a) * 180, 480 + Math.sin(a) * 1480)
      freeCam.lookAt(1390, 465, 480)
      return
    }
    freeCam.position.set(
      PARK_CENTER.x + Math.cos(a) * 362,
      160 + Math.sin(a * 0.7) * 25,
      PARK_CENTER.z + Math.sin(a) * 362,
    )
    freeCam.lookAt(PARK_CENTER)
  }
}

// ---------------------------------------------------------------- headset controls
const menu = { open: false }
const vr = { seat: 0, wing: 0, stars: false, handsUp: true, haptics: true, dash: true, pace: 100 }
const wing = wingSeat(rig)
function changeWing() {
  vr.wing = vr.wing === 0 ? 1 : vr.wing === 1 ? -1 : 0
  $('wingToggle').textContent = 'Wing seat · ' + (vr.wing === 1 ? 'Right' : vr.wing ? 'Left' : 'Off')
  $('wingToggle').setAttribute('aria-pressed', String(!!vr.wing))
  if (inXR) fade = 1
}
$('wingToggle').onclick = changeWing
const panelVR = createPanel(lookPivot, riderCam, ATTRACTIONS, () => {
  const c = cur().ref
  return {
    ...vr,
    music: $('music').checked,
    skyfire: $('skyfire').checked,
    stick: flight?.stick,
    haunted,
    index: current,
    stamps: passport.earned,
    guide: rally.guide(walkPos),
    score: rally.score,
    returnWalk: !!returnSpot,
    count: passport.count(),
    comfort,
    muted,
    light: haunted ? 'Fright Night' : $('lighting').selectedOptions[0].textContent,
    canSkip: c && !c.launch && c.idxAt(c.s) < c.iCrest,
  }
})
const hands = [],
  raycaster = new THREE.Raycaster()
const onboard = createOnboard(rig, effect, pulse)
const passport = parkPassport(park, ATTRACTIONS, effect, pulse, onboard.announce)
function walkNotice(message) {
  if (inXR) onboard.announce(message, 2.6)
  else guide.notify(message, t)
}
const rally = festival(park, effect, pulse, walkNotice)
const booths = boardwalk(park, effect, pulse, walkNotice)
const toys = playground(park, effect, pulse, walkNotice, (x, z) => people.cheer(x, z, t))
const treats = concessions(shops, riderCam, effect, pulse)
const guide = parkGuide(rally, PATHS, walkPos, travel, setPaused)
const nearby = () =>
  benchSeat ||
  toys.near(walkPos) ||
  treats.near(walkPos) ||
  booths.near(walkPos) ||
  passport.near(walkPos) ||
  midway.nearby(walkPos) ||
  ATTRACTIONS[rally.near(walkPos)] ||
  district.bench(walkPos)
function walkAction(near) {
  if (!near) return ''
  if (near.kind === 'arcade') return 'Recall toys'
  if (near.activity) return booths.action(near)
  if (near.kind === 'bench') return benchSeat ? 'Stand up' : 'Sit on bench'
  if (near.kind === 'treat') return treats.action(near)
  return (near.ref ? 'Race ' : near.kind === 'game' ? 'Play ' : 'Board ') + near.name
}
const stationShow = dispatch(scene)
const interior = cabin(rig)
const railLights = runway(scene)
const equipment = railEquipment(scene)
const displayShow = skyfire(scene, effect, pulse)
let requestedShow = false
function showPreferences() {
  if (!title.hidden) selector.choose(selector.selected)
  for (const key of ['music', 'skyfire'])
    try {
      localStorage.setItem('coasterland.' + key, $(key).checked ? 'on' : 'off')
    } catch {}
}
for (const key of ['music', 'skyfire']) {
  try {
    $(key).checked = localStorage.getItem('coasterland.' + key) !== 'off'
  } catch {}
  $(key).onchange = showPreferences
}
$('salute').onclick = () => {
  if (!paused) requestedShow = true
}
const rush = createRush(rig, effect, pulse)
const forwardRay = V3(),
  headLocal = V3(),
  headDirection = V3()
let heldBy = null,
  activeHand = null,
  centering = false,
  fade = 0,
  nextPulse = 0,
  lastPhase = ''
function pulse(amount, ms, side) {
  if (!inXR || !vr.haptics) return
  for (const h of hands) {
    if (side && side !== h.side) continue
    const pad = h.source?.gamepad
    if (!pad) continue
    try {
      const motor = pad.hapticActuators?.[0]
      const result = motor?.pulse
        ? motor.pulse(amount, ms)
        : pad.vibrationActuator?.playEffect?.('dual-rumble', {
            duration: ms,
            weakMagnitude: amount,
            strongMagnitude: amount * 0.7,
          })
      result?.catch?.(() => {})
    } catch {} // Devices can report haptics but decline an effect.
  }
}
function ridePulse(a, speed, lift, dt) {
  nextPulse -= dt
  const c = a.ref
  const row = c?.idxAt(c.rowAt(vr.seat * 6))
  const state = c
    ? c.phaseAt(row) ||
      (c.hold > 0
        ? 'station'
        : c.floating(row)
          ? 'air'
          : lift
            ? 'lift'
            : c.idxAt(c.s) >= c.iBrake
              ? 'brake'
              : 'track')
    : a.motion?.pose(t - flatEpoch).phase || ''
  if (state !== lastPhase) {
    if (
      state === 'brake' ||
      state === 'drop' ||
      state === 'launch' ||
      state === 'catch' ||
      state === 'dive' ||
      state === 'tunnel' ||
      state === 'reverse' ||
      state === 'boost' ||
      state === 'corona' ||
      state === 'edge' ||
      state === 'skim' ||
      state === 'loop 1' ||
      state === 'loop 2' ||
      state === 'sweep' ||
      lastPhase === 'locked' ||
      (c?.backwards && lastPhase === 'station')
    )
      pulse(0.5, 180)
    else if (
      state === 'locked' ||
      state === 'hang' ||
      lastPhase === 'station' ||
      state === 'station' ||
      lastPhase === 'air'
    )
      pulse(0.32, 92)
    nextPulse = 0.32
    lastPhase = state
  }
  if (nextPulse > 0) return
  if (state === 'lift' && speed > 1) {
    pulse(0.12, 27)
    nextPulse = Math.max(0.16, 1.56 / speed)
  } else if ((c || a.motion || a.storm) && speed > 8) {
    const load = c ? c.loadAt(row) : a.storm ? 1 : hudG
    const pressure = Math.min(0.28, 0.032 + speed * 0.0017 + Math.abs(load - 1) * 0.027)
    for (const h of hands) {
      if (!h.source) continue
      const inboard = c && (vr.wing > 0 ? h.side === 'left' : vr.wing < 0 && h.side === 'right')
      const breeze = h.raised ? Math.min(0.095, speed * 0.0015) : 0
      pulse(pressure * (inboard ? 1.2 : 0.85) + breeze, h.raised ? 56 : 35, h.side)
    }
    nextPulse = Math.max(0.24, 8 / speed)
  }
}
function recenter(frame) {
  if (!inXR || !frame || !centering) return
  const ref = renderer.xr.getReferenceSpace()
  const pose = ref && frame.getViewerPose(ref)
  if (!pose) return
  const { position, orientation } = pose.transform
  tmpQ.copy(orientation)
  headDirection.set(0, 0, -1).applyQuaternion(tmpQ)
  // Offset the camera and BOTH controller spaces together. Preserve real pitch, roll and leaning.
  lookPivot.rotation.set(0, Math.atan2(headDirection.x, -headDirection.z), 0)
  lookPivot.position.copy(position).negate().applyQuaternion(lookPivot.quaternion)
  centering = false
  fade = 1
}
function controllerRay(c) {
  if (!c?.visible) return false
  c.updateWorldMatrix(true, false)
  raycaster.set(
    tmpP.setFromMatrixPosition(c.matrixWorld),
    forwardRay.set(0, 0, -1).transformDirection(c.matrixWorld),
  )
  return true
}
function controllerAim(c) {
  return controllerRay(c) && midway.aimRay(raycaster.ray)
}
function playNearby(hand, ray) {
  if (cur().kind !== 'walk' || paused) return false
  const near = nearby()
  if (!near) return false
  if (near.kind === 'arcade') {
    if (!hand && !ray) toys.reset()
    walkNotice(hand ? 'Hold trigger on a toy   •   Red button recalls' : 'Drag a toy to a star or hoop')
    return true
  }
  if (near.activity) {
    booths.press(near, t, hand, ray)
    hudTick = 3
    return true
  }
  if (near.kind === 'bench') {
    sit(near)
    return true
  }
  if (near.kind === 'treat') {
    treats.take(near, inXR ? hand : null)
    if (inXR) onboard.announce(treats.left ? 'Trigger   •   ' + treats.action(near) : 'Enjoy the park!', 2)
    hudTick = 3
    return true
  }
  const spot = { x: walkPos.x, z: walkPos.z, yaw: inXR ? walkYaw : yaw, pitch }
  selectAttraction(ATTRACTIONS.indexOf(near))
  returnSpot = spot
  $('returnWalk').hidden = false
  return true
}
function travel(i) {
  const stop = rally.guide(walkPos)[i]
  if (!stop || cur().kind !== 'walk') return
  toys.reset()
  benchSeat = null
  stopWalking()
  hop.cancel()
  lastNear = drag = null
  walkPos.set(stop.x, 0, stop.z)
  // Keep the whole instrument on screen. Headsets land within hand reach.
  if (!inXR && (stop.kind === 'chimes' || stop.kind === 'striker')) {
    walkPos.x += Math.sin(stop.yaw) * clamp(1.02 / riderCam.aspect, 0.45, 1.36)
  }
  yaw = walkYaw = stop.yaw
  if (!inXR && stop.kind === 'arcade') walkPos.x -= clamp(2.46 / riderCam.aspect - 0.9, 0.64, 4.06)
  pitch = inXR
    ? 0
    : stop.kind === 'chimes'
      ? -0.13
      : stop.kind === 'striker'
        ? -0.055
        : stop.kind === 'wishes'
          ? 0.115
          : 0
  fade = 1
  setView('rider')
  pulse(0.22, 67)
  effect('swish')
  if (stop.activity) {
    treats.reset()
    if (!inXR)
      guide.notify(
        {
          chimes: 'Tap the chimes or use 1–5',
          striker: 'Pick up a mallet and strike on green',
          wishes: 'Tap the three glowing rings on the water',
          arcade: 'Drag a toy to the hoop or a star',
        }[stop.kind],
        t,
      )
  } else if (inXR) onboard.announce(stop.name + '   •   Aim at balloons and pull trigger', 3)
  else guide.notify(stop.name + '    •    ' + stop.popped + ' / 3 balloons', t)
}
function backToPark() {
  if (returnSpot) selectAttraction(9, returnSpot)
}
function openMenu() {
  if (!inXR) return
  for (const h of hands) toys.release(h, null)
  heldBy = null
  midway.cancel()
  hop.cancel()
  menu.open = true
  for (const h of hands) {
    h.dot.scale.setScalar(1)
    h.hover = null
    h.wave = null
  }
  panelVR.open()
  rush.save()
  pulse(0.18, 42)
  sound?.play(false)
}
function closeMenu() {
  cur().rhythm?.resetHands()
  menu.open = false
  panelVR.close()
  for (const h of hands) {
    h.ray.visible = h.dot.visible = false
    h.hover = null
  }
  clock.getDelta()
}
function chooseVR(id) {
  if (!id) return
  if (id === 'replayBalloons') {
    rally.replay()
    panelVR.draw()
    return
  }
  if (id.startsWith('stop')) {
    closeMenu()
    travel(Number(id.slice(4)))
    return
  }
  if (id === 'tab3' && cur().kind === 'walk') return panelVR.tab(3)
  if (id === 'tab3' && returnSpot) {
    backToPark()
    closeMenu()
    return
  }
  if (id === 'resume') return closeMenu()
  if (id === 'exit') return renderer.xr.getSession()?.end()
  if (id === 'center') {
    centering = true
    closeMenu()
    onboard.announce('View centered', 1.3)
    return
  }
  if (id === 'tab3' || id === 'restart' || id.startsWith('ride')) {
    const i = id === 'restart' ? current : id === 'tab3' ? 9 : Number(id.slice(4))
    selectAttraction(i)
    closeMenu()
    return
  }
  if (id.startsWith('tab')) return panelVR.tab(Number(id.slice(3)))
  if (id === 'strokes' && cur().rhythm) {
    rhythm.toggleStrokes()
    panelVR.draw()
    return
  }
  if (id === 'level' && cur().rhythm) {
    rhythm.switchLevel()
    return closeMenu()
  }
  if (id === 'steer' && cur().flight) {
    flight.toggle(hands)
    panelVR.draw()
    return
  }
  if (id === 'seat') {
    vr.seat = (vr.seat + 1) % 3
    fade = 1
    // Move the paused car view only on resume. The menu remains fixed during selection.
  }
  if (id === 'wing') changeWing()
  if (id === 'skip') {
    skipLift()
    fade = 1
    return closeMenu()
  }
  if (id === 'music' || id === 'skyfire') {
    $(id).checked = !$(id).checked
    showPreferences()
  }
  if (id === 'comfort') setComfort(!comfort)
  if (id === 'audio') setMuted(!muted)
  if (id === 'stars' || id === 'handsUp') {
    if (id === 'stars') $('stars').checked = !vr.stars
    else toggleHandsUp()
    syncStars()
    rush.reset(cur())
    onboard.reset(cur().ref, vr.stars)
    onboard.announce(
      vr.stars
        ? '★  Raise the matching hand at each star'
        : vr.handsUp
          ? '50 km/h  •  Both hands to shoulder height'
          : 'Challenge off',
      4,
    )
  }
  if (id === 'dash') vr.dash = !vr.dash
  if (id === 'haptics') vr.haptics = !vr.haptics
  if (id === 'pace') vr.pace = vr.pace === 100 ? 80 : vr.pace === 80 ? 60 : 100
  if (id === 'fright') setFright(!haunted)
  if (id === 'light') {
    if (haunted) setFright(false)
    const control = $('lighting')
    control.selectedIndex = (control.selectedIndex + 1) % control.length
    control.onchange()
  }
  panelVR.draw()
}
function hit(h) {
  if (!controllerRay(h.c)) return null
  panelVR.mesh.updateWorldMatrix(true, false)
  const p = raycaster.intersectObject(panelVR.mesh, false)[0]
  h.ray.visible = true
  h.ray.scale.z = p?.distance || 1.8
  h.dot.visible = !!p
  if (p) h.dot.position.z = -p.distance + 0.005
  return panelVR.hit(p?.uv)
}
function buildMenu() {
  for (let i = 0; i < 2; i++) {
    const c = renderer.xr.getController(i),
      grip = renderer.xr.getControllerGrip(i)
    const ray = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([V3(0, 0, 0), V3(0, 0, -1)]),
      new THREE.LineBasicMaterial({
        color: 0x82fff0,
        transparent: true,
        opacity: 0.7,
        depthTest: false,
        depthWrite: false,
      }),
    )
    const dot = new THREE.Mesh(
      new THREE.SphereGeometry(0.011, 12, 8),
      new THREE.MeshBasicMaterial({
        color: 0xfffff0,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    )
    ray.visible = dot.visible = false
    ray.renderOrder = 1200
    dot.renderOrder = 1201
    c.add(ray, dot)
    lookPivot.add(c, grip)
    const h = { c, grip, ray, dot, side: null, source: null, hover: null, ...handset(grip) }
    h.animateGlove = glove(h)
    hands.push(h)
    c.addEventListener('connected', (e) => {
      h.source = e.data
      h.side = e.data.handedness
      h.model.visible = !!e.data.gripSpace
      h.led.color.setHex(h.side === 'left' ? 0x69fddd : 0xff743f)
      ray.material.color.copy(h.led.color)
    })
    c.addEventListener('selectstart', () => {
      if (!inXR) return
      if (menu.open) {
        pulse(0.23, 44, h.side)
        chooseVR(hit(h))
        return
      }
      if (cur().storm) {
        cur().storm.trigger(h.side === 'left' ? -1 : 1)
        return
      }
      if (cur().rhythm) {
        rhythm.strike(h.side === 'right' ? 1 : 0)
        return
      }
      if (cur().flight) {
        flight.action(hands)
        return
      }
      if (cur().kind === 'game') {
        if (heldBy === null && (controllerAim(c) || midway.phase === 'over')) {
          heldBy = activeHand = c
          midway.press()
          pulse(0.16, 34, h.side)
        }
        return
      }
      if (cur().ref?.race) {
        cur().ref.race.fire()
        return
      }
      if (cur().kind === 'walk') {
        if (hop.state()) return
        const ray = controllerRay(c) ? raycaster.ray : null
        if (ray && toys.press(h, ray)) {
          if (treats.side === h.side) treats.reset()
          booths.disconnected(h.side)
          return
        }
        if (ray && rally.pop(ray, t, h.side, comfort)) return
        if (!playNearby(h, ray)) onboard.announce('Wave at guests   •   Grip for park guide', 2)
        return
      }
      openMenu()
    })
    c.addEventListener('selectend', () => {
      if (toys.held(h)) {
        toys.release(h, !menu.open && controllerRay(c) ? raycaster.ray : null)
        return
      }
      if (heldBy !== c) return
      if (!menu.open && cur().kind === 'game') {
        if (controllerAim(c)) {
          midway.release()
          pulse(0.27, 64, h.side)
        } else midway.cancel()
      }
      heldBy = null
    })
    c.addEventListener('disconnected', () => {
      toys.release(h, null)
      h.wave = null
      if (cur().kind === 'walk') booths.disconnected(h.side)
      if (treats.side && treats.side === h.side) treats.reset()
      h.source = h.side = null
      h.raised = false
      if (heldBy === c) {
        heldBy = null
        midway.cancel()
      }
      if (activeHand === c) activeHand = null
    })
    c.addEventListener('squeezestart', () => {
      if (inXR) menu.open ? closeMenu() : openMenu()
    })
  }
}
function updatePointer() {
  if (menu.open) {
    const ids = []
    for (const h of hands) {
      const id = hit(h)
      if (id && h.hover !== id) pulse(0.095, 18, h.side)
      h.hover = id
      ids.push(id)
    }
    panelVR.focus(ids)
    return
  }
  if (cur().kind === 'walk') {
    for (const h of hands) {
      const tracking = !hop.state() && controllerRay(h.c)
      if (tracking && toys.held(h)) {
        const target = toys.assist(h, raycaster.ray)
        h.ray.visible = false
        h.dot.visible = !!target
        if (target) {
          if (h.hover !== target.id) pulse(0.1, 24, h.side)
          h.dot.position.z = -target.depth
          h.dot.scale.setScalar(3.6)
        }
        h.hover = target?.id
        continue
      }
      const show = tracking
      const pick = show && (toys.aim(raycaster.ray, h) || booths.pointer(raycaster.ray))
      const target = pick || (show && rally.hit(raycaster.ray))
      h.ray.visible = !!show
      h.dot.visible = !!target
      if (target && (pick ? pick.id : target) !== h.hover) pulse(0.095, 23, h.side)
      h.hover = pick ? pick.id : target
      h.ray.scale.z = pick
        ? pick.range
        : target
          ? Math.max(0.05, raycaster.ray.origin.distanceTo(target.balloon.position) - 0.46)
          : 0.58
      h.dot.position.z = -h.ray.scale.z
      h.dot.scale.setScalar(pick ? Math.max(0.8, pick.range * 0.83) : target ? 5 : 1)
    }
  }
  if (cur().kind === 'game') {
    const hand = heldBy || activeHand || hands.find((h) => h.side === 'right' && h.c.visible)?.c
    if (!controllerAim(hand) && !heldBy) hands.some((h) => controllerAim(h.c))
  }
  if (cur().ref || cur().motion) {
    for (const h of hands) {
      const pose = h.grip.visible ? h.grip : h.c
      h.raised =
        !!h.source && pose.visible && pose.position.y > riderCam.position.y - (h.raised ? 0.24 : 0.205)
      h.led.color.setHex(h.raised && vr.handsUp ? 0xffda60 : h.side === 'left' ? 0x69fddd : 0xff743f)
    }
  }
}
function beginVRRide() {
  fade = 1
  lastPhase = ''
  rush.reset(cur())
  for (const h of hands) {
    h.raised = false
    h.ray.visible = h.dot.visible = false
    h.dot.scale.setScalar(1)
    h.hover = null
    h.led.color.setHex(h.side === 'left' ? 0x69fddd : 0xff743f)
  }
  onboard.reset(cur().ref, vr.stars)
  hop.cancel()
  lastNear = null
  if (cur().storm) {
    const tips = {
      dreadfall: 'Trigger to dive or escape',
      rift: 'Aim or look + trigger',
      howl: 'Alternate triggers • Left first',
      blackout: 'Trigger releases the cable',
      kraken: 'Trigger boosts each swing',
    }
    onboard.announce(tips[cur().key] + '    /    Grip for menu', 3.3)
  } else if (cur().rhythm) onboard.announce('Match the colors    /    Grip for menu', 4)
  else if (cur().flight) onboard.announce('Trigger to launch or boost    /    Grip for menu', 6)
  else if (cur().ref?.race) onboard.announce('Trigger on gold for boost     /     Grip for menu', 5)
  else if (cur().ref && vr.stars) onboard.announce('★  Raise the matching hand at each star', 5)
  else if ((cur().ref || cur().motion) && vr.handsUp)
    onboard.announce(
      $('skyfire').checked
        ? 'Hands up for fireworks    /    Grip for menu'
        : '50 km/h  •  Both hands up     /     Grip for menu',
      4,
    )
  else if (cur().kind === 'walk') onboard.announce('Grip for guide   •   Grab toys at Star Arcade', 6)
  else if (cur().kind !== 'game') onboard.announce('Squeeze grip for the park menu', 3.8)
}
function headsetVisibility() {
  const visible = renderer.xr.getSession()?.visibilityState === 'visible'
  if (inXR && !visible && !menu.open) openMenu()
}
function requestCenter() {
  centering = true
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
  if (++hudTick % 4 && !cur().motion && !cur().ref?.race) return
  const ride = cur().ref
  tSkip.hidden = !ride || ride.launch || ride.idxAt(ride.s) >= ride.iCrest
  const a = cur()
  const show = displayShow.state()
  $('salute').hidden = !show.enabled
  $('salute').disabled = paused || !show.ready
  if (a.storm) {
    trackBar.hidden = true
    const r = a.storm.state()
    $('stormHud').classList.toggle('gold', Boolean(!paused && r.shield?.gold))
    $('stormInfo').textContent = paused
      ? 'Paused'
      : r.done
        ? r.medal + '   •   ' + r.score + ' pts   •   Tap to replay'
        : r.prompt
    $('port').textContent = r.action === 'shield' ? 'Shield' : r.action === 'fork' ? '←  Tunnel' : '←   L'
    $('starboard').textContent = r.action === 'shield' ? 'Shield' : r.action === 'fork' ? 'Roll  →' : 'R   →'
    return
  }
  if (a.rhythm) {
    trackBar.hidden = true
    const r = rhythm.state()
    const show = r.phase !== 'playing'
    $('pulseStart').hidden = $('pulseLevel').hidden = !show
    $('pulseStart').textContent = r.phase === 'ready' ? 'Start track' : 'Play again'
    $('pulseLevel').textContent = rhythm.expert ? 'Switch to Arcade' : 'Switch to Expert'
    $('pulseInfo').textContent = paused
      ? 'Paused'
      : show
        ? r.phase === 'ready'
          ? 'Match the notes when they reach the pads'
          : r.medal + '   •   ' + r.hits + '/' + r.total + ' notes   •   Best ' + r.best
        : Math.round(hudSpeed * 3.6) + ' km/h   •   ' + r.hits + '/' + r.total + ' notes'
    return
  }
  if (a.flight) {
    trackBar.hidden = true
    const run = flight.state()
    const ready = run.phase === 'ready',
      done = run.phase === 'finish'
    $('flightAction').textContent = ready
      ? 'Launch'
      : done
        ? 'Fly again'
        : run.boost
          ? 'Boosting'
          : 'Boost  × ' + run.charges
    $('flightAction').disabled = paused || run.boost
    $('flightStats').textContent =
      run.speed + ' km/h   ·   ' + run.hits + '/18 rings   ·   ' + run.score + ' pts'
    msgEl.textContent = paused
      ? 'Paused'
      : ready
        ? 'Fly through gold rings to refill your boost.'
        : done
          ? run.medal + '   ·   ' + run.time.toFixed(2) + ' s   ·   Best ' + run.best
          : run.feedback ||
            (run.finalStretch ? 'Finish' : 'Gate ' + run.gate) + '   ·   ' + run.remaining + ' m'
    msgEl.classList.toggle('on', paused || ready || done || view !== 'rider')
    return
  }
  if (a.kind === 'game') {
    trackBar.hidden = true
    $('gameHelp').hidden = midway.phase === 'over' || paused
    const text = paused ? 'Paused' : midway.phase === 'over' ? '' : a.hint
    msgEl.textContent = text
    msgEl.classList.toggle('on', !!text)
    return
  }
  if (a.kind === 'walk') {
    guide.update(t, yaw, walkAction(nearby()), paused)
  }
  let speed, alt, gForce, message
  if (a.kind === 'coaster') {
    const c = a.ref,
      i = c.idxAt(c.s)
    speed = c.v * 3.6
    alt = Math.max(0, c.P[i].y - 3)
    gForce = c.loadAt(i)
    message = c.msg(i)
    if (c.race) {
      const run = c.race.state()
      $('boost').classList.toggle('gold', run.ready && !paused)
      $('boost').classList.toggle('perfect', run.ready && run.meters <= 54 && !paused)
      $('boost').disabled = paused || !!run.result || !!c.hold
      $('timing').textContent = run.seconds.toFixed(2) + ' s'
      $('raceLead').textContent = (run.lead > 0 ? '+' : '') + run.lead.toFixed(1) + ' m'
      $('raceLead').classList.toggle('ahead', run.lead >= 0)
      for (const [j, light] of [...$('lights').children].entries())
        light.className = run.gates[j] || (run.ready && run.gate === j + 1 ? 'ready' : '')
    }
    trackBar.hidden = false
    progEl.style.width = Math.max(0, c.s / c.L) * 100 + '%'
  } else {
    speed = (a.kind === 'walk' ? walkSpeed : hudSpeed) * 3.6
    alt = a.motion
      ? (a.motion.pose(t - flatEpoch).y ?? rig.position.y)
      : Math.max(0, rig.position.y - (a.kind === 'walk' ? 1.7 : 1.2))
    gForce = a.kind === 'walk' ? 1 : hudG
    message = a.motion && view === 'rider' ? '' : a.msg?.(t - flatEpoch) || ''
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

// Only scale simulation time. XR poses, aiming and menu input continue
// to use the full display cadence while a rider holds a face button.
let slow = false,
  rate = 1,
  centerTime = 0
function rideRate(a, delta) {
  if (inXR && !menu.open && hands.some((h) => h.source?.gamepad?.buttons[5]?.pressed)) {
    const before = centerTime
    centerTime += delta
    if (before < 0.48 && centerTime >= 0.48) {
      requestCenter()
      if (a.flight && !flight.stick) flight.calibrate(hands)
      pulse(0.31, 92)
      onboard.announce('View centered', 1.35)
    }
  } else centerTime = 0
  const ride = a.ref || a.motion || a.kind === 'flat' || a.flight || a.rhythm || a.storm
  const held =
    !!ride &&
    !menu.open &&
    !paused &&
    (inXR ? hands.some((h) => h.source?.gamepad?.buttons[4]?.pressed) : !!keys.KeyQ)
  if (slow !== held) {
    slow = held
    if (held) {
      pulse(0.27, 92)
      effect('warp')
      if (inXR) onboard.announce('Slow motion   •   Release to resume', 1.45)
    }
    $('warp').hidden = !held
  }
  rate = !ride || menu.open || paused ? 1 : THREE.MathUtils.damp(rate, held ? 0.24 : 1, 8, delta)
  return rate * (inXR && ride ? vr.pace / 100 : 1)
}
function tick(step) {
  if (!title.hidden && !inXR) return
  const delta = step ?? Math.min(clock.getDelta(), 0.05)
  const dt = delta * rideRate(cur(), delta)
  if (!paused && !menu.open) {
    t += dt
    for (const c of coasters) {
      if (cur().storm || cur().rhythm || cur().flight || ((cur().ref?.race || c.race) && cur().ref !== c))
        continue
      c.update(dt)
      c.place()
    }
    if (cur().storm) cur().storm.step(dt, hands, inXR, riderCam, lookPivot, comfort, haunted)
    else if (cur().rhythm) rhythm.step(dt, hands, inXR)
    else if (cur().flight) flight.step(dt, hands, keys, inXR)
    else if (!cur().ref?.race) updatePark(dt)
  }
  const a = cur()
  if (a.storm && inXR && !menu.open) {
    const cue = a.storm.state()
    for (const h of hands) {
      const side = h.side === 'left' ? -1 : 1
      const hint = cue.action === 'charge' ? cue.next : cue.target
      if (cue.shield?.active)
        h.led.color.setHex(cue.shield.gold ? 0xffc22f : cue.shield.armed ? 0x52fbff : 0xff5430)
      else
        h.led.color.setHex(
          cue.locked ? 0x49ffad : hint === side ? 0xffc323 : side === 1 ? 0x5aeaff : 0xff5634,
        )
    }
  }
  if (a.rhythm && inXR && !menu.open)
    for (const h of hands) h.led.color.setHex(h.side === 'left' ? 0x20eafa : 0xff368d)
  if (a.flight && inXR && !menu.open) {
    for (const hand of hands) {
      hand.led.color.setHex(a.flight.boost ? 0xffe64e : hand.side === 'left' ? 0x69fddd : 0xff743f)
    }
  }
  if (a.kind === 'flat') flatKin(a, t)
  if (!menu.open) placeRig(dt)
  updateCameras(dt)
  if (a.kind === 'walk' && !paused && !menu.open) {
    booths.tick(walkPos, t, dt, inXR ? hands : [])
    toys.tick(walkPos, t, dt, inXR ? hands : [])
  }
  if (a.kind === 'walk')
    treats.update(paused || menu.open ? 0 : dt, inXR, moving, !menu.open && view === 'rider')
  if (inXR) {
    updatePointer()
    for (const h of hands) h.animateGlove(menu.open, delta)
  }
  if (a.kind === 'game' && !paused && !menu.open) midway.update(dt)
  if (!paused && !menu.open && !a.ref?.race && !a.flight && !a.rhythm && !a.storm)
    fright.update(
      a,
      current,
      dt,
      riderCam,
      view === 'rider' || inXR,
      inXR,
      comfort,
      a.kind === 'walk' && toys.playing(walkPos),
    )

  let v = 0,
    onLift = false
  if (a.kind === 'coaster') {
    v = a.ref.v
    onLift = a.ref.onLift(a.ref.idxAt(a.ref.s))
  } else v = a.kind === 'walk' ? walkSpeed : hudSpeed
  if (inXR && !menu.open && !paused) {
    ridePulse(a, v, onLift, dt)
    wing.update(a.ref, vr.wing)
    onboard.update(
      a,
      hands,
      dt,
      vr.dash,
      vr.stars,
      vr.seat,
      vr.wing,
      a.kind === 'walk' && toys.playing(walkPos),
    )
    rush.update(a, dt, v, onLift, hands, vr.handsUp, comfort, onboard.notice)
  }
  if (!paused && !menu.open) {
    displayShow.update(
      dt,
      a,
      inXR || view === 'rider' ? riderCam : freeCam,
      v,
      hands,
      inXR,
      comfort,
      $('skyfire').checked,
      haunted || $('lighting').value === 'night',
      requestedShow,
    )
    requestedShow = false
  }
  if (!paused && !menu.open) passport.update(current, t, t - flatEpoch, walkPos, inXR, comfort, midway)
  if (step === undefined || step === 0) updateAudio(a, v, onLift, dt)
  let wantK = 0
  if (comfort && !menu.open && (view === 'rider' || inXR)) {
    if (a.storm) wantK = clamp(v / 238, 0, 0.62)
    else if (a.flight) wantK = a.flight.boost ? 0.39 : Math.min(0.24, v / 210)
    else if (a.kind === 'game') wantK = 0
    else if (a.kind === 'coaster')
      wantK = clamp(a.ref.latA[a.ref.idxAt(a.ref.s)] / 16 + (v > 20 ? 0.12 : 0), 0, 0.85)
    else if (a.kind === 'walk') wantK = moving ? 0.55 : 0
    else wantK = clamp(v / 18, 0, 0.5)
  }
  vigK += (wantK - vigK) * Math.min(1, dt * 4)
  vigMat.uniforms.k.value = vigK
  if (!menu.open) fade = Math.max(0, fade - delta * 3.3)
  vigMat.uniforms.fade.value = menu.open ? 0 : fade
  vig.visible = vigK > 0.001 || fade > 0
  if (!inXR) updateHUD()
  if (step !== undefined && (step !== 0 || inXR)) return
  const inSeat = inXR || view === 'rider'
  interior(a.ref, inSeat && !(inXR && vr.wing))
  const night = haunted || $('lighting').value === 'night'
  railLights(a.ref, t, night)
  equipment(a.ref, inSeat)
  stationShow(a.ref, t, night, $('skyfire').checked, comfort)
  walkway(night)
  if (!inXR) onboard.update(a, hands, step === 0 ? 0.12 : dt, inSeat, false, 0, 0)
  if (!inXR) hud.classList.toggle('cluster', inSeat && !!a.ref)

  const eye = inXR || view === 'rider' ? rig.position : freeCam.position
  const offshore = !!a.ref?.summit
  const duel = !!a.ref?.race,
    flying = !!(a.flight || a.rhythm || a.storm)
  for (const card of stormCards) if (card.storm) card.storm.root.visible = card === a
  if (rhythm) rhythm.root.visible = !!a.rhythm
  if (flight) flight.root.visible = !!a.flight
  if (
    coast.visible !== offshore ||
    caldera.visible !== duel ||
    park.visible === (offshore || duel || flying)
  ) {
    caldera.visible = duel
    coast.visible = offshore
    park.visible = !offshore && !duel && !flying
    renderer.shadowMap.needsUpdate = true
  }
  valley.altitude(offshore, eye.y)
  if (a.storm) {
    scene.fog.color.set(a.theme === 'night' ? 0x3a5a78 : 0x764855)
    scene.fog.density = 0.00055 - 0.00033 * THREE.MathUtils.smoothstep(rig.position.y, 140, 1880)
  } else if (a.rhythm) {
    scene.fog.color.set(0x733974)
    scene.fog.density = 0.00242
  } else if (flying) {
    scene.fog.color.set(0xc5e6e7)
    scene.fog.density = 0.00183
  } else if (duel) {
    scene.fog.color.set(0x733d41)
    scene.fog.density = 0.00168
    a.ref.volcano(eye, t, comfort)
  } else if (!offshore) district.update(eye, t, night, inXR)
  if (!duel && !flying) {
    midway.detail(eye)
    flatRides.detail(eye, inXR)
  }
  for (const c of coasters)
    if (!flying && !!c.summit === offshore && !!c.race === duel) c.detail(eye, inXR && c === a.ref)
  people.update(
    eye,
    t,
    offshore,
    inXR,
    flying || a.kind === 'game',
    inXR || view === 'rider' ? riderCam : freeCam,
    a.kind === 'walk' && (view === 'rider' || inXR),
  )
  renderer.render(scene, inXR || view === 'rider' ? riderCam : freeCam)
}

const title = $('title'),
  hud = $('hud'),
  panel = $('panel'),
  tView = $('tView'),
  tSkip = $('tSkip')
const selector = setupSelector(
  ATTRACTIONS,
  startRide,
  enterVR,
  (mode, eclipse, air, concert) =>
    valley.light(concert ? 'night' : air ? 'gold' : haunted ? 'fright' : mode, eclipse),
  passport,
)
$('passportButton').onclick = () => passport.open(selector.choose)
function setFright(enabled) {
  haunted = enabled
  document.body.classList.toggle('fright', enabled)
  $('fright').setAttribute('aria-pressed', String(enabled))
  fright.enable(enabled && !cur().ref?.race && !cur().flight && !cur().rhythm && !cur().storm)
  midway.setFright(enabled)
  sound?.theme(enabled)
  $('cards').dataset.group = ''
  selector.choose(selector.selected)
  try {
    localStorage.setItem('coasterland.fright', enabled ? 'on' : 'off')
  } catch {}
}
$('fright').onclick = () => setFright(!haunted)
$('lighting').addEventListener('change', () => {
  if (haunted) setFright(false)
})
setFright(haunted)
function setView(vw) {
  if ((cur().kind === 'game' || cur().rhythm || cur().storm) && title.hidden) vw = 'rider'
  view = vw
  tView.textContent = { rider: 'Front', chase: 'Chase', park: 'Aerial' }[vw]
  if (vw === 'chase') chasePos.copy(rig.position).add(tmpO.set(0, 6, -12))
}
function setPaused(value) {
  if (value) {
    toys.release(null, null)
    midway.cancel()
    heldBy = null
  }
  paused = value
  $('tPause').innerHTML = icon(value ? 'play' : 'pause')
  $('tPause').title = value ? 'Resume' : 'Pause'
  hudTick = 3
}
function frameCamera() {
  if (inXR) return
  // The fixed booth view faces a solid prize wall. Cull the park behind it.
  riderCam.far = cur().kind === 'game' ? 16 : cur().storm ? 6100 : cur().ref?.summit ? 5200 : 2600
  riderCam.fov = cur().kind === 'game' ? (innerWidth / innerHeight < 0.95 ? 70 : 56) : 78
  riderCam.updateProjectionMatrix()
}
function selectAttraction(i, resume = null) {
  const a = ATTRACTIONS[i]
  stopWalking()
  benchSeat = null
  treats.reset()
  if (current !== i) returnSpot = null
  $('returnWalk').hidden = !returnSpot
  guide.enable(a.kind === 'walk')
  rally.enable(a.kind === 'walk')
  booths.enable(a.kind === 'walk')
  toys.enable(a.kind === 'walk')
  yaw = pitch = 0
  if (a.kind === 'walk') {
    const start = resume || stops[0]
    walkPos.set(start.x, 0, start.z)
    walkYaw = yaw = start.yaw
    pitch = start.pitch || 0
    if (resume) fade = 1
    setView('rider')
  }
  if (a.kind === 'flat') flatEpoch = t
  current = i
  rate = 1
  if (a.kind === 'storm') {
    a.storm ??= createStorm(scene, a, effect, pulse)
    a.storm.reset()
    setView('rider')
  }
  requestedShow = false
  displayShow.reset(a, $('skyfire').checked)
  $('salute').hidden = !displayShow.state().enabled
  $('salute').disabled = false
  hud.classList.toggle('stormRide', !!a.storm)
  $('stormHud').hidden = !a.storm
  if (a.kind === 'rhythm') {
    sound?.loadPulse()
    rhythm ??= createPulse(scene, effect, pulse)
    a.rhythm = rhythm
    rhythm.reset()
    setView('rider')
  }
  $('pulseHud').hidden = !a.rhythm
  hud.classList.toggle('drumming', !!a.rhythm)
  if (a.kind === 'flight') {
    flight ??= createFlight(scene, effect, pulse)
    a.flight = flight
    flight.reset()
    setView('rider')
  }
  hud.classList.toggle('flying', !!a.flight)
  $('flightAction').hidden = $('flightStats').hidden = !a.flight
  passport.reset()
  fright.enable(haunted && !a.ref?.race && !a.flight && !a.rhythm && !a.storm)
  $('raceHud').hidden = $('boost').hidden = !a.ref?.race
  const game = a.kind === 'game'
  heldBy = activeHand = drag = null
  midway.begin(game ? a.id : -1, inXR)
  frameCamera()
  if (game) {
    setView('rider')
    pitch = a.id === 2 ? 0.043 : -0.088
  }
  hud.classList.toggle('gaming', game)
  tView.hidden = game || !!a.rhythm || !!a.storm
  $('tComfort').hidden = game
  $('gameHelp').hidden = !game
  $('gameHelp').textContent =
    a.id === 3
      ? 'Tap to scoop'
      : a.id === 1
        ? 'Hold to throw harder · Release to throw'
        : 'Hold to preview · Release to throw'
  renderer.domElement.style.cursor = game ? 'crosshair' : ''
  selector.choose(i)
  $('rideName').textContent = a.name
  $('tSwitch').title = 'Next · ' + ATTRACTIONS[(i + 1) % ATTRACTIONS.length].name
  hintEl.hidden = a.kind !== 'walk'
  tSkip.hidden = !a.ref || a.ref.launch
  lastMsg = ''
  msgEl.classList.remove('on')
  hudSpeed = walkSpeed = 0
  hudG = 1
  if (a.kind === 'flat' && !inXR) pitch = a.pitch ?? -0.15
  if (i === 6 && !inXR) yaw = 0.43
  if (a.ref) {
    a.ref.reset(1.5)
    a.ref.laps = 0
    a.ref.place()
  }
  setPaused(false)
  if (inXR) {
    riderCam.far = a.storm ? 6100 : a.ref?.summit ? 5200 : 2600
    riderCam.updateProjectionMatrix()
    beginVRRide()
  }
  freeCam.far = a.ref?.summit ? 5200 : 2600
  freeCam.updateProjectionMatrix()
}

function initialStop() {
  const kind = new URLSearchParams(location.search).get('stop')
  if (kind && cur().kind === 'walk') travel(rally.guide(walkPos).findIndex((s) => s.kind === kind))
}
function startRide(i) {
  initSound()
  title.hidden = true
  hud.hidden = false
  selectAttraction(i)
  initialStop()
  setView('rider')
  clock.getDelta()
}
function showMenu() {
  midway.cancel()
  heldBy = null
  title.hidden = false
  hud.hidden = true
  selector.choose(current)
  sound?.play(false)
  setView('park')
}
function setMuted(m) {
  muted = m
  for (const id of ['sound', 'tSound']) {
    $(id).innerHTML = icon(m ? 'mute' : 'sound')
    $(id).title = m ? 'Enable sound (M)' : 'Mute (M)'
  }
  sound?.mute(m)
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
hintEl.onclick = () => playNearby()
$('returnWalk').onclick = backToPark
$('openGuide').onclick = () => guide.open(paused)
$('tMenu').onclick = showMenu
$('tSwitch').onclick = () => selectAttraction((current + 1) % ATTRACTIONS.length)
$('tPause').onclick = () => setPaused(!paused)
$('tSound').onclick = $('sound').onclick = () => setMuted(!muted)
$('tComfort').onclick = () => setComfort(!comfort)
$('tVR').onclick = () => enterVR(current)
tView.onclick = () => setView(view === 'rider' ? 'chase' : view === 'chase' ? 'park' : 'rider')
tSkip.onclick = skipLift
function skipLift() {
  const c = cur().ref
  if (!c) return
  if (inXR) onboard.reset(c, vr.stars)
  c.s = c.iCrest * c.ds
  c.hanging = false
  c.v = c.spd[c.iCrest]
  c.hold = 0
  c.place()
  setPaused(false)
}
$('port').onclick = () => {
  if (!paused) cur().storm?.trigger(-1)
}
$('starboard').onclick = () => {
  if (!paused) cur().storm?.trigger(1)
}
$('pulseStart').onclick = () => {
  if (!paused) cur().rhythm?.strike(0)
}
$('pulseLevel').onclick = () => {
  if (!paused) cur().rhythm?.switchLevel()
}
for (const [i, id] of ['pulseL', 'pulseR'].entries())
  $(id).onpointerdown = (e) => {
    e.preventDefault()
    if (!paused) cur().rhythm?.strike(i)
  }
$('flightAction').onclick = () => {
  if (!paused) cur().flight?.action([])
}
$('boost').onclick = () => {
  if (!paused) cur().ref?.race?.fire()
}
window.addEventListener('keydown', (e) => {
  if (panel.open || $('passport').open || $('guide').open || inXR) return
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
  if (e.key === 'Escape') {
    showMenu()
    return
  }
  if (cur().kind === 'walk' && !paused && nearby()?.kind === 'chimes' && /^[1-5]$/.test(e.key)) {
    booths.note(Number(e.key) - 1, t)
    return
  }
  if (cur().storm && !paused) {
    if (e.code === 'KeyD' || e.code === 'ArrowLeft') cur().storm.trigger(-1)
    if (e.code === 'KeyK' || e.code === 'ArrowRight') cur().storm.trigger(1)
  }
  if (cur().rhythm && !paused) {
    if (e.code === 'KeyD' || e.code === 'ArrowLeft') rhythm.strike(0)
    if (e.code === 'KeyK' || e.code === 'ArrowRight') rhythm.strike(1)
  }
  if (e.code === 'KeyG' && !paused) requestedShow = true
  if (e.code === 'KeyB' && !paused) cur().ref?.race?.fire()
  if (e.code === 'KeyE') playNearby()
  if (e.code === 'KeyH' && !paused && cur().kind === 'walk') {
    headBasis()
    guide.notify(
      people.greet(walkPos, fwd, t) ? 'A guest waved back!' : 'Face a guest nearby and wave again',
      t,
    )
  }
  if (e.code === 'KeyT' && cur().kind === 'walk') guide.open(paused)
  if (e.code === 'KeyT' && returnSpot) backToPark()
  if (e.key === '1') setView('rider')
  if (e.key === '2') setView('chase')
  if (e.key === '3') setView('park')
  if (e.code === 'KeyR') selectAttraction(current)
  if (e.code === 'Space') {
    e.preventDefault()
    if (cur().rhythm && !paused && rhythm.audioTime == null) rhythm.strike(0)
    else if (cur().flight && !paused) flight.action([])
    else setPaused(!paused)
  }
  if (e.code === 'KeyP') setPaused(!paused)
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
  guide.release()
  for (const k in keys) keys[k] = false
  if (!inXR) {
    drag = heldBy = null
    midway.cancel()
  }
})
let drag = null
function pointerAim(e) {
  if (cur().kind !== 'game' || inXR) return false
  if (!paused) {
    riderCam.updateWorldMatrix(true, false)
    raycaster.setFromCamera(
      { x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight },
      riderCam,
    )
    midway.aimRay(raycaster.ray)
  }
  return true
}
function walkRay(e) {
  riderCam.updateWorldMatrix(true, false)
  raycaster.setFromCamera(
    { x: (2 * e.clientX) / innerWidth - 1, y: 1 - (2 * e.clientY) / innerHeight },
    riderCam,
  )
  return raycaster.ray
}
renderer.domElement.addEventListener('pointerdown', (e) => {
  if (cur().storm) {
    if (!paused && !inXR) cur().storm.trigger(e.clientX < innerWidth / 2 ? -1 : 1)
    return
  }
  if (cur().rhythm) {
    if (!paused && !inXR) rhythm.strike(e.clientX < innerWidth / 2 ? 0 : 1)
    return
  }
  if ((!e.isPrimary && cur().kind !== 'walk') || e.button !== 0 || drag) return
  renderer.domElement.setPointerCapture(e.pointerId)
  if (pointerAim(e)) {
    if (!paused) {
      heldBy = e.pointerId
      midway.press()
      hudTick = 3
    }
    return
  }
  drag = { id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY }
  if (!inXR && !paused && view === 'rider' && cur().kind === 'walk') drag.toy = toys.press(null, walkRay(e))
})
renderer.domElement.addEventListener('pointermove', (e) => {
  if (e.isPrimary && pointerAim(e)) return
  if (!drag || drag.id !== e.pointerId || inXR) return
  if (drag.toy) {
    toys.move(walkRay(e))
    return
  }
  if (cur().flight) {
    if (!paused)
      flight.drag(
        (e.clientX - drag.x) / Math.min(200, innerWidth * 0.36),
        (drag.y - e.clientY) / Math.min(145, innerHeight * 0.28),
      )
    return
  }
  if (view !== 'rider') return
  yaw -= (e.clientX - drag.x) * 0.004
  pitch = clamp(pitch - (e.clientY - drag.y) * 0.004, -1.2, 1.2)
  drag.x = e.clientX
  drag.y = e.clientY
  if (Math.hypot(drag.startX - drag.x, drag.startY - drag.y) > 6) drag.moved = true
})
renderer.domElement.addEventListener('pointerup', (e) => {
  if (drag && drag.id !== e.pointerId) return
  if (drag?.toy) {
    toys.release(null, paused ? null : walkRay(e))
    drag = null
    return
  }
  if (drag && !drag.moved && cur().kind === 'walk' && view === 'rider' && !inXR && !paused) {
    walkRay(e)
    if (!rally.pop(raycaster.ray, t, null, comfort) && nearby()?.activity) playNearby(null, raycaster.ray)
  }
  if (heldBy === e.pointerId) {
    if (pointerAim(e) && !paused) midway.release()
    heldBy = null
  }
  drag = null
})
renderer.domElement.addEventListener('pointercancel', () => {
  toys.release(null, null)
  heldBy = null
  midway.cancel()
  drag = null
})
window.addEventListener('resize', () => {
  if (renderer.xr.isPresenting) return
  frameCamera()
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
  panelVR.load()
  let session
  try {
    session = await navigator.xr.requestSession('immersive-vr')
    renderer.xr.setReferenceSpaceType('local')
    renderer.xr.setFramebufferScaleFactor($('quality').value === 'lite' ? 0.75 : 1)
    const feet = benchSeat?.from || walkPos
    const location = i === 9 && title.hidden ? { x: feet.x, z: feet.z, yaw } : null
    selectAttraction(i, location)
    await renderer.xr.setSession(session)
  } catch (err) {
    if (session) await session.end().catch(() => {})
    $('vrNote').textContent = 'Unable to start VR. ' + err.message
    dialog(true)
  }
}
renderer.xr.addEventListener('sessionstart', () => {
  const fromTitle = !title.hidden
  inXR = title.hidden = hud.hidden = true
  riderCam.far = cur().storm ? 6100 : cur().ref?.summit ? 5200 : 2600
  riderCam.updateProjectionMatrix()
  if (cur().kind === 'game') midway.begin(cur().id, true)
  centering = true
  vr.stars = $('stars').checked
  renderer.xr.getSession()?.addEventListener('visibilitychange', headsetVisibility)
  renderer.xr.getReferenceSpace()?.addEventListener('reset', requestCenter)
  renderer.xr.setFoveation($('quality').value === 'lite' ? 0.85 : 0.45)
  beginVRRide()
  if (fromTitle) initialStop()
  setComfort(true)
  setView('rider')
  if (cur().ref) cur().ref.reset(4)
  clock.getDelta()
})
renderer.xr.addEventListener('sessionend', () => {
  toys.reset()
  inXR = false
  lookPivot.position.set(0, 0, 0)
  lookPivot.quaternion.identity()
  fade = vigK = 0
  hop.cancel()
  onboard.hide()
  rush.reset(null)
  wing.update(null, 0)
  heldBy = activeHand = null
  closeMenu()
  riderCam.position.set(0, 0, 0)
  riderCam.quaternion.identity()
  riderCam.far = 2600
  riderCam.fov = 78
  riderCam.aspect = innerWidth / innerHeight
  riderCam.updateProjectionMatrix()
  renderer.setSize(innerWidth, innerHeight)
  showMenu()
})
function syncStars() {
  vr.stars = $('stars').checked
  if (vr.stars) vr.handsUp = false
  $('handsToggle').setAttribute('aria-pressed', String(vr.handsUp))
  $('handsToggle').textContent = 'Hands up · ' + (vr.handsUp ? 'On' : 'Off')
  $('starToggle').setAttribute('aria-pressed', String($('stars').checked))
  $('starToggle').textContent = '★   Star Run   ' + ($('stars').checked ? 'on' : 'off')
}
function toggleHandsUp() {
  vr.handsUp = !vr.handsUp
  if (vr.handsUp) $('stars').checked = false
}
$('handsToggle').onclick = () => {
  toggleHandsUp()
  syncStars()
}
syncStars()
$('stars').onchange = syncStars
$('starToggle').onclick = () => {
  $('stars').checked = !$('stars').checked
  syncStars()
}
async function checkVR() {
  try {
    vrReady = !!(await navigator.xr?.isSessionSupported('immersive-vr'))
  } catch {}
  $('tVR').hidden = !vrReady
  if (vrReady) {
    $('vr').classList.add('primary')
    $('ride').classList.remove('primary')
    $('ride').before($('vr'))
    $('headsetLaunch').hidden = false
  }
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
    c = a.ref,
    row = c?.idxAt(c.rowAt(inXR ? vr.seat * 6 : 0))
  return JSON.stringify({
    mode: !title.hidden ? 'selector' : menu.open ? 'xr-menu' : paused ? 'paused' : 'playing',
    name: a.name,
    kind: a.kind,
    view,
    comfort,
    muted,
    recordings: sound?.loaded(),
    skyfire: title.hidden ? displayShow.state() : undefined,
    soundtrack: { enabled: $('music').checked, ...sound?.scoreStatus() },
    inXR,
    vr: inXR
      ? {
          seat: seats[vr.seat],
          wing: vr.wing > 0 ? 'Right' : vr.wing < 0 ? 'Left' : 'Off',
          pace: vr.pace,
          stars: vr.stars,
          handsUp: vr.handsUp,
          rush: rush.state(),
          haptics: vr.haptics,
          dash: vr.dash,
          onboard: onboard.state(),
          hop: hop.state(),
          menu: menu.open ? panelVR.state() : undefined,
          head: headLocal
            .copy(riderCam.position)
            .applyMatrix4(lookPivot.matrix)
            .toArray()
            .map((v) => +v.toFixed(3)),
          hands: hands.filter((h) => h.source).map((h) => ({ side: h.side, raised: !!h.raised })),
        }
      : undefined,
    fright: fright.state(),
    lighting: a.storm
      ? 'storm'
      : a.kind === 'rhythm'
        ? 'afterglow'
        : a.kind === 'flight'
          ? 'gold'
          : haunted
            ? 'fright'
            : $('lighting').value,
    coordinates:
      a.flight || a.rhythm || a.storm
        ? 'metres, Y up, flight along -Z'
        : 'metres, Y up, station departs along +Z',
    facing: a.storm
      ? a.storm.reverse
        ? 'backward'
        : 'forward'
      : c
        ? c.backwards
          ? 'backward'
          : 'forward'
        : undefined,
    hanging: c?.hanging,
    abyss: c?.cliff ? c.phaseAt(row) : undefined,
    eclipse: c?.swing ? c.phaseAt(row) : undefined,
    passport: passport.state(),
    walk:
      a.kind === 'walk' && title.hidden
        ? {
            ...rally.state(),
            activities: booths.state(),
            arcade: toys.state(),
            seated: !!benchSeat,
            steps: stride.steps,
            surface: stride.turf ? 'grass' : 'paving',
            yaw: inXR ? walkYaw : yaw,
            near: nearby()?.name,
            holding: treats.current,
            portions: treats.left,
            guide: $('guide').open,
            aiming:
              inXR && !menu.open
                ? hands.map((h) =>
                    typeof h.hover === 'string' || Number.isInteger(h.hover)
                      ? h.hover
                      : (h.hover?.id ?? null),
                  )
                : [],
          }
        : undefined,
    returnToPark: !!returnSpot,
    flight: a.flight?.state(),
    pulse: a.rhythm?.state(),
    storm: a.storm?.state(),
    music: a.rhythm ? sound?.songStatus() : undefined,
    slowMotion: slow,
    simulationRate: +rate.toFixed(3),
    race: c?.race?.state(),
    stratos: c?.summit ? c.phaseAt(row) : undefined,
    heightFt: c?.summit ? Math.round((c.P[row].y - 3) / 0.3048) : undefined,
    gForce: c ? c.loadAt(row) : a.kind === 'flat' ? hudG : undefined,
    zeroG: c ? c.floating(row) : a.motion?.pose(t - flatEpoch).phase === 'air' && hudG < 0.15,
    up:
      c || a.flight || a.rhythm || a.storm
        ? V3(0, 1, 0).applyQuaternion(rig.quaternion).toArray()
        : undefined,
    forward:
      c || a.motion || a.flight || a.rhythm || a.storm
        ? V3(0, 0, -1).applyQuaternion(rig.quaternion).toArray()
        : undefined,
    motion:
      a.motion && title.hidden
        ? { ...a.motion.pose(t - flatEpoch), seconds: (t - flatEpoch) % a.motion.period, g: hudG }
        : undefined,
    position: rig.position.toArray().map((v) => +v.toFixed(2)),
    kmh: Math.round((c ? c.v : a.kind === 'walk' ? walkSpeed : hudSpeed) * 3.6),
    game: a.kind === 'game' && title.hidden ? midway.state() : undefined,
    progress: c ? +Math.max(0, c.s / c.L).toFixed(4) : null,
    laps: c?.laps,
    message: c?.msg(row) ?? a.msg?.(t - flatEpoch),
    crowd: people.state(),
    draws: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  })
}
window.advanceTime = (ms, render = true) => {
  for (let i = 0; i < ms; i += 1000 / 60) tick(Math.min(1 / 60, (ms - i) / 1000))
  if (render) tick(0)
}
window.coaster = {
  seek(f) {
    const c = cur().ref
    if (!c) return
    c.s = (((f % 1) + 1) % 1) * c.L
    if (c.swing) c.swing.phase = ''
    c.hanging = false
    c.hold = 0
    c.v = c.arrAt(c.spd, c.s)
    passport.seek()
    c.race?.seek()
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
renderer.setAnimationLoop((time, frame) => {
  recenter(frame)
  tick()
})

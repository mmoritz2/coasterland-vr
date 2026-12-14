import * as T from './assets/three.module.min.js'
import { group, mesh, box, rod, oval, pipe, finish, label, weld, bulb, iron } from './models.js'

const navy = finish(0x152131),
  rubber = finish(0x232331),
  steel = finish(0x73838a),
  yellow = finish(0xffb724)
const ribs = finish(0x444349)
const round = (m, g, x, y, z, r) => oval(g, m, x, y, z, r, r, r)

// All the trim on one row travels with the chassis, including the restraint pivots.
function upholstery() {
  const g = group()
  for (const x of [-0.42, 0.42]) {
    oval(g, rubber, x, 1.44, 0.297, 0.296, 0.239, 0.126)
    for (const s of [-1, 1]) {
      oval(g, rubber, x + 0.306 * s, 0.97, 0.226, 0.068, 0.398, 0.115)
      oval(g, rubber, x + 0.304 * s, 0.562, 0.014, 0.061, 0.085, 0.292)
      rod(g, steel, [x + 0.248 * s, 0.865, -0.417], [x + 0.248 * s, 0.523, -0.39], 0.035)
      rod(g, navy, [x + 0.218 * s, 0.514, -0.39], [x + 0.309 * s, 0.514, -0.39], 0.072)
      rod(g, steel, [x + 0.206 * s, 0.514, -0.39], [x + 0.319 * s, 0.514, -0.39], 0.043)
      rod(g, yellow, [x + 0.181 * s, 0.865, -0.419], [x + 0.221 * s, 0.865, -0.419], 0.064)
      for (let j = 1; j <= 4; j++) {
        const z = -0.42 + 0.004 * j
        rod(g, ribs, [x + 0.034 * j * s, 0.865, z], [x + (0.034 * j + 0.009) * s, 0.865, z], 0.068)
      }
    }
    rod(g, rubber, [x - 0.184, 0.865, -0.42], [x + 0.184, 0.865, -0.42], 0.065, 0.065, 14)
    box(g, steel, x, 0.782, -0.42, 0.156, 0.083, 0.042)
    box(g, navy, x, 0.794, -0.396, 0.12, 0.025, 0.011)
    for (let i = -3; i <= 3; i++) box(g, rubber, x + 0.085 * i, 0.211, -0.961, 0.023, 0.022, 0.593)
  }
  for (const s of [-1, 1]) {
    pipe(
      g,
      steel,
      [
        [s * 0.805, 0.77, -1.354],
        [s * 0.805, 0.954, -1.224],
        [s * 0.805, 0.965, -0.92],
        [s * 0.805, 0.77, -0.82],
      ],
      0.021,
    )
    for (const z of [-1.37, -0.76, -0.06, 0.72]) round(steel, g, s * 0.845, 0.976, z, 0.023)
  }
  return weld(g)
}
const trim = upholstery()
export function buildStation(park, ox, oz, cfg, cars) {
  const root = group(park, ox, 0, oz - 10)
  const structure = group(root),
    moving = group(root),
    lamps = group(root)
  const accent = finish(cfg.mats.body)
  const signal = new T.MeshBasicMaterial()
  const facing = cfg.backwards ? -1 : 1
  const sign = group(structure, 0, 6.47, cfg.backwards ? -18.4 : 6.4)
  if (facing === 1) sign.rotation.y = Math.PI
  const display = label(1024, 200, () => {})
  mesh(sign, new T.PlaneGeometry(5.4, 1.06), display, 0, 0, 0.174)
  box(sign, navy, 0, 0, 0, 5.66, 1.32, 0.334)
  for (const s of [-1, 1]) {
    box(sign, accent, 0, s * 0.631, 0, 5.7, 0.084, 0.362)
    box(sign, iron, s * 2.12, 1.085, 0, 0.092, 1, 0.152)
    box(sign, steel, s * 2.12, 1.463, 0, 0.3, 0.072, 0.34)
    for (let i = -1; i <= 1; i++) oval(sign, signal, s * 2.982, i * 0.348, 0, 0.132, 0.132, 0.14)
    box(sign, navy, s * 2.985, 0, -0.07, 0.398, 1.16, 0.19)
    const x = s * 2.8
    for (let i = 0; i < 15; i++) {
      const z = -21 + 3 * i
      // The second leaf retracts behind the fixed half of each loading gate.
      const edge = x + s * 0.104
      box(moving, navy, edge, 3.816, z + 2.213, 0.07, 0.084, 1.447)
      box(moving, navy, edge, 3.091, z + 2.213, 0.07, 0.064, 1.447)
      for (let j = 0; j < 6; j++) box(moving, steel, edge, 3.448, z + 1.59 + j * 0.243, 0.041, 0.673, 0.039)
      box(moving, yellow, edge, 3.448, z + 2.94, 0.064, 0.82, 0.071)
      box(lamps, signal, x, 3.914, z, 0.138, 0.063, 0.14)
      box(structure, navy, x, 3.873, z, 0.173, 0.056, 0.166)
      box(structure, steel, s * 1.058, 2.603, z, 0.092, 0.045, 2.94)
      for (let j = -2; j <= 2; j++)
        box(structure, rubber, s * 1.527, 2.612, z + j * 0.57, 0.33, 0.016, 0.127).rotation.y = s * 0.55
    }
    for (let i = 0; i < 8; i++) {
      const z = -21 + 6 * i
      box(structure, accent, s * 4.2, 3.05, z, 0.292, 0.924, 0.3)
      for (const h of [3.48, 5.52, 5.66, 7.31]) box(structure, steel, s * 4.2, h, z, 0.287, 0.071, 0.291)
      for (let j = 0; j < 5; j++) {
        const a = 0.86 * j
        rod(structure, steel, [s * a, 7.66, z], [s * (a + 0.43), 7.15, z], 0.032)
        rod(structure, steel, [s * (a + 0.86), 7.66, z], [s * (a + 0.43), 7.15, z], 0.032)
      }
      box(structure, navy, s * 2.1, 7.131, z, 4.25, 0.088, 0.102)
      box(structure, bulb, s * 3.56, 7.681, z + 2.96, 0.173, 0.072, 4.84)
    }
    for (let i = 0; i < 5; i++) box(structure, steel, s * 4.27, 3.75 + i * 0.277, 0, 0.034, 0.043, 45.89)
  }
  weld(structure)
  weld(moving)
  weld(lamps)
  const seats = cars.map((car) => {
    const cushions = trim.clone()
    car.add(cushions)
    return cushions
  })
  let last
  return function update(eye, c) {
    root.visible = root.position.distanceToSquared(eye) < 88 ** 2
    for (let i = 0; i < cars.length; i++) seats[i].visible = eye.distanceToSquared(cars[i].position) < 23 ** 2
    if (!root.visible) return
    const hold = c.hanging ? 0 : c.hold
    moving.position.z = -1.477 * T.MathUtils.smoothstep(hold, 0.37, 1.36)
    const status = hold > 0 ? Math.ceil(hold) : Math.abs(c.s - c.sStop) < 42 ? 'GO' : 'ON COURSE'
    if (last === status) return
    last = status
    const color = hold ? '#ffc855' : status === 'GO' ? '#55ffbb' : '#ff7651'
    signal.color.set(color)
    display.write((ctx, w, h) => {
      ctx.fillStyle = '#08151d'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = color
      ctx.font = 'bold 33px Arial'
      ctx.fillText('C O A S T E R L A N D', 36, 54)
      ctx.fillStyle = '#fff6df'
      ctx.font = 'italic 900 110px Arial'
      ctx.fillText(cfg.name.toUpperCase(), 28, 165, 555)
      ctx.fillStyle = color
      ctx.fillRect(633, 18, 4, 164)
      ctx.textAlign = 'center'
      ctx.font = 'bold 35px Arial'
      ctx.fillText(hold ? 'DISPATCH IN' : 'TRAIN', 834, 61)
      ctx.font = 'bold 102px monospace'
      ctx.fillText(hold ? '0' + status : status, 834, 163, 324)
    })
  }
}

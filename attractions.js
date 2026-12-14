import * as T from './assets/three.module.min.js'
import { freeFall } from './thrill-motion.js'
import { buildSlingshot, buildHavoc, buildZeroPod, mountPanel, ringSeats } from './thrill-rides.js'
import {
  tau,
  group,
  mesh,
  finish,
  box,
  oval,
  drum,
  hoop,
  rod,
  pipe,
  photo,
  lights,
  shade,
  weld,
  gold,
  chrome,
  iron,
  leather,
  ivory,
  ruby,
  petrol,
  bulb,
} from './models.js'
const { sin, cos, PI } = Math
const colors = [ruby, petrol, finish(0xff9811), finish(0x185cc4)]
const concrete = finish(0xa5947e),
  oak = finish(0x7c3821),
  blue = finish(0x14285c)
const mural = photo('frieze', 12)
function fence(g, r, h, n) {
  for (let i = 1; i < n; i++) {
    const a = (tau * i) / n,
      b = (tau * (i + 1)) / n
    rod(g, iron, [r * cos(a), 0, r * sin(a)], [r * cos(a), h, r * sin(a)], 0.043)
    oval(g, gold, r * cos(a), h, r * sin(a), 0.065)
    if (i === n - 1) continue
    for (const y of [0.28, h]) rod(g, iron, [r * cos(a), y, r * sin(a)], [r * cos(b), y, r * sin(b)], 0.033)
  }
}
function wheel(scene) {
  const root = group(scene, -92, 0, 100),
    R = 22,
    H = 26
  for (const x of [-2.4, 2.4]) {
    for (const s of [-1, 1]) {
      rod(root, blue, [x * 1.6, 0, s * 11], [x, H, 0], 0.3, 0.64, 12)
      box(root, concrete, x * 1.6, 0.32, s * 11, 2.4, 0.64, 3)
    }
    rod(root, ivory, [x * 1.38, 10, -7], [x * 1.38, 10, 7], 0.19)
  }
  rod(root, iron, [-3, H, 0], [3, H, 0], 0.55)
  box(root, oak, 0, 0.65, 0, 10, 1.3, 9)
  for (let j = 0; j < 7; j++) box(root, oak, 5.22 + 0.37 * j, 1.1 - 0.17 * j, 0, 0.38, 0.2, 4)
  weld(root, true)
  const rotor = group(root, 0, H, 0)
  for (const x of [-1.46, 1.46]) {
    for (const r of [R, R - 0.98, 7.2, 2.5])
      hoop(rotor, ivory, x, 0, 0, r, 0.13, 96).rotation.set(0, PI / 2, 0)
    for (let j = 0; j < 64; j++) {
      const a = (tau * j) / 64,
        b = (tau * (j + 1)) / 64
      const p = (r, t) => [x, r * cos(t), r * sin(t)]
      if (j % 4 === 0) {
        rod(rotor, ivory, p(0, 0), p(R, a), 0.093)
        rod(rotor, ivory, [-x, R * cos(a), R * sin(a)], p(R, a), 0.075)
        for (const d of [-1, 1]) rod(rotor, chrome, p(2.5, a + (d * PI) / 4), p(R - 1, a), 0.038)
      }
      rod(rotor, ivory, p(R - 0.98 * (j % 2), a), p(R - 0.98 * ((j + 1) % 2), b), 0.055)
      oval(rotor, j % 2 ? bulb : ruby, ...p(R - 0.48, a), 0.135)
    }
    drum(rotor, ruby, x, 0, 0, 2.4, 0.42, 2.4, 36).rotation.z = PI / 2
    oval(rotor, gold, x * 1.22, 0, 0, 0.38, 1.2, 1.2)
  }
  weld(rotor)
  const cars = Array.from({ length: 16 }, (_, j) => {
    const cab = group(root),
      col = colors[j % 4]
    // The pin turns with the rim. The gondola hangs below it.
    rod(cab, iron, [-1.48, 0, 0], [1.48, 0, 0], 0.105)
    oval(cab, col, 0, -0.25, 0, 1.38, 0.255, 1.38)
    hoop(cab, ivory, 0, -0.28, 0, 1.31, 0.06)
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        rod(cab, chrome, [s * 0.83, -0.32, d * 0.83], [s * 0.83, -2.05, d * 0.83], 0.04)
    drum(cab, col, 0, -2.32, 0, 1.28, 0.67, 1.04, 16)
    drum(cab, iron, 0, -2.58, 0, 1.13, 0.13)
    hoop(cab, ivory, 0, -2.12, 0, 1.24, 0.062)
    hoop(cab, chrome, 0, -1.78, 0, 1.21, 0.035)
    for (let i = 0; i < 8; i++)
      rod(
        cab,
        chrome,
        [1.21 * cos((i * PI) / 4), -2.3, 1.21 * sin((i * PI) / 4)],
        [1.21 * cos((i * PI) / 4), -1.78, 1.21 * sin((i * PI) / 4)],
        0.028,
      )
    box(cab, leather, -0.48, -1.91, 0, 0.65, 0.18, 1.68)
    box(cab, col, -0.81, -1.63, 0, 0.15, 0.71, 1.67)
    box(cab, iron, -0.78, -1.22, 0, 0.15, 0.12, 1.7)
    if (j === 0) {
      // An inset timber deck, inner handrail and bolted door in the rider's cabin.
      drum(cab, iron, 0, -1.98, 0, 1.247, 0.016, 1.247, 48)
      for (let i = -7; i <= 7; i++) {
        const z = i * 0.156,
          span = Math.sqrt(1.21 ** 2 - (Math.abs(z) + 0.075) ** 2)
        box(cab, oak, 0, -1.953, z, span * 2, 0.035, 0.148)
        for (const s of [-1, 1]) oval(cab, chrome, s * (span - 0.049), -1.932, z, 0.014, 0.006, 0.014)
      }
      for (const r of [1.137, 1.248]) hoop(cab, ivory, 0, -1.935, 0, r, 0.024, 64)
      hoop(cab, col, 0, -1.887, 0, 1.203, 0.055, 64)
      for (const s of [-1, 1]) {
        rod(cab, chrome, [0.98, -1.94, s * 0.46], [0.98, -1.46, s * 0.46], 0.026)
        rod(cab, chrome, [0.83 * s, -1.46, 0.83], [0.83 * s, -1.46, -0.83], 0.03)
        rod(cab, chrome, [0.83, -1.46, s * 0.83], [0.98, -1.46, s * 0.46], 0.03)
        for (const x of [-0.83, 0.83]) drum(cab, iron, x, -1.46, s * 0.83, 0.063, 0.094)
      }
      rod(cab, chrome, [0.98, -1.46, -0.46], [0.98, -1.46, 0.46], 0.03)
      rod(cab, leather, [0.98, -1.46, -0.28], [0.98, -1.46, 0.28], 0.036)
      box(cab, iron, 0.956, -1.58, 0.446, 0.091, 0.127, 0.189)
      box(cab, ivory, 0.895, -1.58, 0.446, 0.041, 0.04, 0.142)
    }
    return weld(cab)
  })
  const seat = group(cars[0], -0.31, -1.09, 0)
  seat.rotation.y = -PI / 2
  const low = group(root)
  const cabins = cars.map((c, i) => drum(low, colors[i % 4], 0, 0, 0, 1.23, 1.46, 1.08, 8))
  return {
    root,
    seat,
    rotor,
    guests: cars.slice(1).map((c) => [c, -0.42, -1.72, 0, PI / 2]),
    detail(eye) {
      const near = eye.distanceToSquared(root.position) < 95 ** 2
      low.visible = !near
      cars.forEach((c) => (c.visible = near))
    },
    animate(t) {
      const a = PI - t * 0.12
      rotor.rotation.x = a
      cars.forEach((cab, i) => {
        const q = a + (tau * i) / 16
        cab.position.set(0, H + R * cos(q), R * sin(q))
        cabins[i].position.copy(cab.position)
        cabins[i].position.y -= 1.68
        cab.rotation.x = 0.031 * sin(q) + 0.012 * sin(t * 1.8 + i)
      })
    },
  }
}

function pony(coat, mane, blanket) {
  const h = group()
  // Carved galloping pose, travelling towards local -Z.
  oval(h, coat, 0, 0, 0, 0.27, 0.29, 0.67)
  oval(h, coat, 0, 0.025, 0.43, 0.256, 0.285, 0.31)
  oval(h, coat, 0, 0.035, -0.41, 0.245, 0.305, 0.288)
  rod(h, coat, [0, 0.035, -0.38], [0, 0.686, -0.635], 0.148, 0.256, 14)
  oval(h, coat, 0, 0.653, -0.695, 0.153, 0.19, 0.217)
  oval(h, coat, 0, 0.51, -0.86, 0.122, 0.131, 0.24).rotation.x = -0.78
  oval(h, coat, 0, 0.403, -0.987, 0.123, 0.096, 0.124)
  oval(h, mane, 0, 0.81, -0.687, 0.101, 0.065, 0.13)
  for (let j = 0; j < 8; j++) {
    const f = j / 8
    oval(h, mane, 0, 0.765 - 0.505 * f, -0.561 + 0.305 * f, 0.1 + 0.03 * f, 0.127, 0.12).rotation.x = -0.7
  }
  for (let j = -2; j <= 2; j++)
    pipe(
      h,
      mane,
      [
        [0, 0.14, 0.57],
        [0.035 * j, 0.12 + 0.025 * j, 0.79],
        [0.045 * j, -0.13, 0.96],
        [0.035 * j, -0.21 + 0.032 * j, 1.24],
      ],
      0.06,
    )
  for (const s of [-1, 1]) {
    rod(h, coat, [s * 0.089, 0.75, -0.65], [s * 0.127, 0.963, -0.64], 0.012, 0.057)
    oval(h, leather, s * 0.139, 0.686, -0.773, 0.021, 0.032, 0.035)
    oval(h, bulb, s * 0.157, 0.697, -0.776, 0.007)
    oval(h, leather, s * 0.083, 0.431, -1.067, 0.016, 0.017, 0.028)
    pipe(
      h,
      blanket,
      [
        [s * 0.045, 0.813, -0.652],
        [s * 0.168, 0.641, -0.701],
        [s * 0.122, 0.45, -0.954],
        [0, 0.47, -1.071],
      ],
      0.018,
    )
    oval(h, gold, s * 0.165, 0.632, -0.69, 0.032)
    pipe(
      h,
      oak,
      [
        [s * 0.124, 0.45, -0.954],
        [s * 0.22, 0.284, -0.56],
        [s * 0.228, 0.326, -0.12],
      ],
      0.012,
    )
    const joints =
      s > 0
        ? [
            [0.16, 0.03, -0.44],
            [0.18, -0.155, -0.89],
            [0.19, -0.44, -0.78],
            [0.2, -0.52, -0.85],
          ]
        : [
            [0, 0.01, -0.42],
            [-0.18, -0.265, -0.71],
            [-0.18, -0.41, -1.012],
            [-0.18, -0.48, -1.07],
          ]
    const hind = [
      [0.155 * s, 0.04, 0.43],
      [0.18 * s, -0.21, 0.378],
      [0.175 * s, -0.38, 0.6 + s * 0.12],
      [0.17 * s, -0.63, 0.425 + s * 0.34],
    ]
    for (const leg of [joints, hind]) {
      for (let j = 0; j < 3; j++) {
        rod(h, coat, leg[j], leg[j + 1], [0.087, 0.051, 0.047][j], [0.135, 0.076, 0.068][j])
        oval(h, coat, ...leg[j + 1], [0.09, 0.067, 0.052][j])
      }
      const [x, y, z] = leg[3]
      drum(h, gold, x, y, z, 0.062, 0.045)
      drum(h, leather, x, y - 0.061, z - 0.012, 0.059, 0.082, 0.085, 10)
    }
    oval(h, blanket, s * 0.183, 0.13, 0.068, 0.109, 0.248, 0.341)
    oval(h, gold, s * 0.283, 0.11, 0.15, 0.023, 0.061, 0.061)
    pipe(
      h,
      oak,
      [
        [s * 0.145, 0.265, -0.01],
        [s * 0.282, 0.093, -0.058],
        [s * 0.294, -0.19, -0.056],
      ],
      0.027,
    )
    hoop(h, gold, s * 0.295, -0.261, -0.054, 0.086, 0.014, 14).rotation.set(0, PI / 2, 0)
  }
  oval(h, leather, 0, 0.276, 0.06, 0.262, 0.077, 0.341)
  oval(h, oak, 0, 0.32, 0.306, 0.26, 0.125, 0.075)
  rod(h, gold, [-0.29, 0.457, -0.256], [0.29, 0.457, -0.256], 0.025)
  rod(h, gold, [0, 0.236, -0.256], [0, 0.46, -0.256], 0.027)
  return weld(h)
}
function carousel(scene) {
  const root = group(scene, 55, 0, 110)
  drum(root, oak, 0, 0.28, 0, 8.34, 0.56, 8.65, 56)
  fence(root, 9.05, 1.05, 48)
  weld(root, true)
  const spin = group(root, 0, 0.56, 0)
  drum(spin, oak, 0, 0.12, 0, 7.88, 0.24, 7.88, 56)
  for (const r of [2.55, 3, 4.7, 6.76, 7.82]) hoop(spin, gold, 0, 0.237, 0, r, 0.042, 64)
  shade(spin, 8.5, 4.88, 3.18, 24, ruby, ivory)
  mesh(spin, new T.CylinderGeometry(8.43, 8.43, 1.02, 72, 1, true), photo('frieze', 24), 0, 4.34, 0)
  mesh(spin, new T.CylinderGeometry(2.54, 2.54, 3.68, 48, 1, true), photo('frieze', 4), 0, 2.15, 0)
  for (const y of [0.38, 0.62, 3.61, 3.8]) hoop(spin, gold, 0, y, 0, 2.58, 0.085, 48)
  for (let j = 0; j < 24; j++) {
    const a = (j * tau) / 24
    rod(spin, gold, [2.61 * cos(a), 0.57, 2.61 * sin(a)], [2.61 * cos(a), 3.9, 2.61 * sin(a)], 0.042)
    rod(spin, ruby, [2.53 * cos(a), 4.48, 2.53 * sin(a)], [8.38 * cos(a), 3.85, 8.38 * sin(a)], 0.067)
    for (let k = 0; k < 7; k++) oval(spin, bulb, 2.66 * cos(a), 0.83 + k * 0.414, 2.66 * sin(a), 0.047)
  }
  for (const r of [8.43, 7.25, 5.12, 3.22]) {
    hoop(spin, gold, 0, 3.81, 0, r, 0.068, 64)
    lights(spin, r, 3.74, 72, 0.065)
  }
  oval(spin, gold, 0, 8.25, 0, 0.48)
  const horses = []
  const patterns = [
    pony(ivory, oak, ruby),
    pony(oak, leather, petrol),
    pony(ivory, gold, blue),
    pony(leather, oak, ruby),
  ]
  for (let j = 0; j < 20; j++) {
    const inner = j >= 12,
      r = inner ? 3.86 : 5.91,
      a = tau * (inner ? (j - 11.5) / 8 : j / 12)
    const x = r * cos(a),
      z = r * sin(a)
    drum(spin, gold, x, 2.4, z, 0.037, 4.47, 0.037, 10)
    for (const y of [0.34, 3.72]) drum(spin, ruby, x, y, z, 0.086, 0.18)
    const h = patterns[j % 4].clone()
    h.position.set(x, 1.45, z)
    h.rotation.y = -a
    horses.push(h)
  }
  weld(spin)
  for (const h of horses) spin.add(h)
  const seat = group(horses[0], 0, 1.12, -0.19)
  return {
    root,
    seat,
    guests: horses.filter((h, i) => i % 2 === 1).map((h) => [h, 0, 0.37, -0.05, PI, { saddle: true }]),
    detail(eye) {
      const near = eye.distanceToSquared(root.position) < 58 ** 2
      horses.forEach((h) => (h.visible = near))
    },
    animate(t) {
      spin.rotation.y = t * 0.45
      horses.forEach((h, i) => {
        const a = t * 1.78 + i * PI
        h.position.y = 1.38 + 0.269 * sin(a)
        h.rotation.x = 0.047 * cos(a)
      })
    },
  }
}
function tower(scene) {
  const root = group(scene, 152, 0, 122)
  drum(root, concrete, 0, 0.28, 0, 6, 0.56)
  fence(root, 6.2, 1.16, 32)
  const towerLight = new T.MeshBasicMaterial({ color: 0xff4e1d })
  for (const x of [-1, 1])
    for (const z of [-1, 1]) {
      box(root, ivory, x, 69, z, 0.28, 138, 0.28)
      box(root, towerLight, x * 1.145, 69, z, 0.045, 138, 0.144)
      for (let j = 0; j < 45; j++) {
        const y = 3 * j + 0.5
        rod(root, j % 4 < 2 ? ruby : ivory, [x, y, z], [j % 2 ? -x : x, y + 3, j % 2 ? z : -z], 0.096)
        if (x === 1) rod(root, iron, [x, y, z], [-x, y, z], 0.08)
        if (z === 1) rod(root, iron, [x, y, z], [x, y, -z], 0.08)
      }
    }
  drum(root, iron, 0, 136, 0, 2.28, 2)
  drum(root, ruby, 0, 137.7, 0, 2.43, 1.45)
  lights(root, 2.42, 138, 32, 0.12)
  for (let i = 0; i < 4; i++) {
    const a = (i * PI) / 2
    box(root, iron, 5.55 * cos(a), 0.72, 5.55 * sin(a), 0.44, 1.4, 0.44)
    oval(root, towerLight, 5.55 * cos(a), 1.45, 5.55 * sin(a), 0.21)
  }
  weld(root, true)
  const car = group(root)
  drum(car, iron, 0, 1.1, 0, 2.64, 2.2)
  for (const y of [0.15, 2]) hoop(car, ruby, 0, y, 0, 2.68, 0.17)
  weld(car)
  const bank = ringSeats(car, rideSeat(ruby, towerLight), 16, 3.38, PI / 2, ruby)
  const readout = mountPanel(bank.seat, towerLight)
  let pose
  return {
    root,
    seat: bank.seat,
    guests: bank.guests,
    car,
    motion: freeFall,
    animate(t) {
      pose = freeFall.pose(t)
      car.position.y = pose.y
      car.rotation.y = pose.yaw
      bank.tilt(pose.tilt)
    },
    detail(eye) {
      bank.detail(eye)
      readout(eye, pose)
    },
  }
}

function rideSeat(color, lamp) {
  const pod = group()
  box(pod, iron, 0, 0.11, 0, 1.14, 0.28, 1.45)
  box(pod, leather, 0, 1, 0.24, 0.77, 1.54, 0.24)
  oval(pod, color, 0, 1.64, 0.25, 0.45, 0.46, 0.19)
  oval(pod, leather, 0, 1.62, 0.125, 0.305, 0.3, 0.12)
  box(pod, leather, 0, 0.62, -0.11, 0.71, 0.24, 0.64)
  for (const s of [-1, 1]) {
    pipe(
      pod,
      color,
      [
        [s * 0.35, 0.15, -0.41],
        [s * 0.43, 0.72, 0.21],
        [s * 0.37, 1.58, 0.3],
      ],
      0.111,
    )
    pipe(
      pod,
      leather,
      [
        [s * 0.279, 1.421, 0.19],
        [s * 0.266, 1.418, -0.28],
        [s * 0.267, 1.16, -0.45],
        [s * 0.13, 0.86, -0.46],
      ],
      0.069,
    )
    rod(pod, leather, [s * 0.25, 1.072, -0.584], [s * 0.25, 1.197, -0.584], 0.033)
    for (const h of [1.06, 1.204]) drum(pod, color, s * 0.25, h, -0.584, 0.037, 0.014, 0.037, 10)
    rod(pod, chrome, [s * 0.312, 1.387, 0.155], [s * 0.414, 1.387, 0.155], 0.069)
    box(pod, leather, s * 0.128, 0.802, -0.476, 0.04, 0.158, 0.037)
    pipe(
      pod,
      chrome,
      [
        [s * 0.25, 1.29, -0.394],
        [s * 0.25, 1.21, -0.58],
        [s * 0.241, 1.04, -0.58],
        [s * 0.21, 0.96, -0.441],
      ],
      0.023,
    )
  }
  box(pod, color, 0, 0.84, -0.46, 0.49, 0.19, 0.195)
  box(pod, iron, 0, 0.85, -0.57, 0.23, 0.12, 0.05)
  box(pod, lamp, 0, 0.87, -0.598, 0.125, 0.019, 0.01)
  return weld(pod)
}

function swing(scene) {
  const root = group(scene, 152, 0, 40)
  drum(root, oak, 0, 0.35, 0, 7.25, 0.7, 7.5, 48)
  fence(root, 11.2, 1.1, 48)
  drum(root, petrol, 0, 6.6, 0, 1.04, 13.2, 1.37)
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10
    rod(root, gold, [1.36 * cos(a), 0, 1.36 * sin(a)], [1.05 * cos(a), 13, 1.05 * sin(a)], 0.046)
  }
  for (let y = 1; y <= 12; y += 2) hoop(root, gold, 0, y, 0, 1.39 - y * 0.026, 0.09)
  weld(root, true)
  const top = group(root, 0, 10.1, 0)
  shade(top, 4.9, 1.26, 2.56, 20, petrol, ivory)
  mesh(top, new T.CylinderGeometry(4.85, 4.85, 1.04, 48, 1, true), mural, 0, 0.66, 0)
  hoop(top, gold, 0, 0.1, 0, 4.87, 0.094, 64)
  lights(top, 4.8, 0, 64, 0.079)
  oval(top, gold, 0, 3.95, 0, 0.32)
  weld(top)
  const pivots = []
  for (let j = 0; j < 14; j++) {
    const a = (j * tau) / 14
    const pivot = group(top, 4.18 * cos(a), 0, 4.18 * sin(a))
    pivot.rotation.y = -a
    const chair = group(pivot)
    const mat = colors[j % 4]
    box(chair, mat, 0, -8.14, 0, 0.77, 0.14, 0.68)
    box(chair, leather, 0, -8.052, 0, 0.653, 0.098, 0.58)
    box(chair, mat, 0, -7.78, 0.32, 0.76, 0.77, 0.117).rotation.x = 0.12
    oval(chair, mat, 0, -7.46, 0.354, 0.38, 0.209, 0.066)
    oval(chair, gold, 0, -7.61, 0.419, 0.14, 0.144, 0.024)
    oval(chair, mat, 0, -7.61, 0.44, 0.107, 0.108, 0.024)
    for (const s of [-1, 1]) {
      pipe(
        chair,
        chrome,
        [
          [s * 0.375, -8.1, 0.28],
          [s * 0.375, -7.46, 0.354],
          [s * 0.22, -7.291, 0.386],
          [0, -7.279, 0.388],
        ],
        0.025,
        8,
      )
      for (const y of [-7.94, -7.7, -7.5]) oval(chair, chrome, s * 0.291, y, 0.42, 0.021)
      for (let j = 0; j < (a === 0 ? 20 : 4); j++) {
        const link = hoop(chair, chrome, s * 0.37, -7.1 + j * 0.087, 0.076 - j * 0.001, 0.036, 0.007, 8)
        link.rotation.set(0, j % 2 ? PI / 2 : 0, 0)
        link.scale.y = 1.76
      }
    }
    for (const s of [-1, 1]) {
      rod(chair, chrome, [s * 0.33, 0, 0], [s * 0.37, -7.19, 0.076], 0.019)
      for (const d of [-1, 1])
        rod(chair, chrome, [s * 0.37, -7.19, 0.076], [s * 0.37, -8.1, d * 0.293], 0.018)
      rod(chair, gold, [s * 0.37, -7.77, 0.32], [s * 0.37, -7.77, -0.285], 0.026)
      hoop(chair, iron, s * 0.37, -7.19, 0.076, 0.055, 0.014, 10).rotation.x = 0
    }
    rod(chair, iron, [-0.389, -7.75, -0.34], [0.389, -7.75, -0.34], 0.042)
    weld(chair)
    pivots.push(chair)
  }
  const seat = group(pivots[0], 0, -7.13, -0.06)
  // Integrate a smooth start, cruise, and coast to rest. The suspension leans into the turn.
  return {
    root,
    seat,
    top,
    pivots,
    guests: pivots.filter((p, i) => i % 3 !== 0).map((p) => [p, 0, -7.905, 0]),
    animate(t) {
      const u = t % 40
      const ramp = (x) => x * x * x * (1 - x * 0.5)
      const angle = u < 10 ? 10 * ramp(u / 10) : u < 30 ? u - 5 : 30 - 10 * ramp((40 - u) / 10)
      const rate = T.MathUtils.smoothstep(Math.min(u, 40 - u), 0, 10)
      top.rotation.y = (angle * tau * 4) / 30
      top.position.y = 10.1 + 2.6 * rate
      pivots.forEach((chair, j) => {
        chair.rotation.z = 0.676 * rate * rate + 0.014 * sin(t * 1.72 + j)
        chair.rotation.x = 0.035 * sin(t * 1.24 + j * 2) * rate
      })
    },
  }
}

// From across the park, draw the moving silhouettes. No chair links, tiny
// bulbs or internal bracing, but keep each phase lined up with the real ride.
function skyline(scene, rides) {
  const roots = rides.map((r) => r.root)
  const simple = roots.map((r) => group(scene, r.position.x, 0, r.position.z))
  const [wheel, carousel, tower, swing] = simple
  tower.scale.y = 138 / 64
  for (const s of [-1, 1]) {
    for (const end of [-1, 1]) rod(wheel, blue, [s * 3, 0, 11 * end], [s * 2, 26, 0], 0.4, 0.58)
    for (const r of [21, 22]) hoop(wheel, ivory, s * 1.42, 26, 0, r, 0.155, 48).rotation.set(0, PI / 2, 0)
  }
  weld(wheel)
  const rim = group(wheel, 0, 26, 0)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16,
      y = 22 * cos(a),
      z = 22 * sin(a)
    rod(rim, ivory, [0, 0, 0], [0, y, z], 0.12)
    rod(rim, ivory, [-1.55, y, z], [1.55, y, z], 0.13)
    oval(rim, colors[i % 4], 0, y * 1.045, z * 1.045, 1.32)
  }
  weld(rim)
  drum(carousel, oak, 0, 0.37, 0, 8.5, 0.74, 8.65)
  drum(carousel, ruby, 0, 2.6, 0, 2.6, 4)
  drum(carousel, gold, 0, 4.9, 0, 8.47, 1.03)
  for (let j = 0; j < 24; j++) {
    mesh(
      carousel,
      new T.CylinderGeometry(0.22, 8.5, 3.18, 1, 1, true, (j * tau) / 24, tau / 24),
      j % 2 ? ivory : ruby,
      0,
      7.03,
      0,
    )
    rod(
      carousel,
      ivory,
      [5.9 * cos((j * tau) / 24), 0.71, 5.9 * sin((j * tau) / 24)],
      [5.9 * cos((j * tau) / 24), 4.5, 5.9 * sin((j * tau) / 24)],
      0.06,
    )
  }
  weld(carousel)
  for (const x of [-1, 1]) for (const z of [-1, 1]) box(tower, ruby, x * 1.1, 32, z * 1.1, 0.32, 64, 0.32)
  for (let k = 0; k <= 16; k++) box(tower, ivory, 0, 1 + 3.85 * k, 0, 2.65, 0.22, 2.65)
  box(tower, ruby, 0, 64, 0, 3.7, 2, 3.7)
  weld(tower)
  const lift = drum(tower, blue, 0, 2, 0, 3.3, 1.8, 3.6, 12)
  drum(swing, petrol, 0, 6, 0, 1.17, 12, 1.37, 12)
  const top = group(swing)
  drum(top, gold, 0, 0.6, 0, 4.86, 1.2)
  drum(top, ivory, 0, 2.55, 0, 0.3, 2.64, 4.86)
  weld(top)
  const chairs = group(top)
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    rod(chairs, iron, [4.18 * cos(a), 0, 4.18 * sin(a)], [4.18 * cos(a), -8, 4.18 * sin(a)], 0.043)
    box(chairs, colors[i % 4], 4.18 * cos(a), -7.85, 4.18 * sin(a), 0.78, 0.76, 0.72)
  }
  weld(chairs)
  const rotor = rides[0].rotor,
    realChair = rides[3].pivots[0],
    realTop = rides[3].top
  const ranges = [145, 84, 154, 99]
  return (eye, xr) => {
    for (let i = 0; i < 4; i++) {
      const far = xr && eye.distanceToSquared(roots[i].position) > ranges[i] ** 2
      simple[i].visible = far
      roots[i].visible = !far
    }
    if (wheel.visible) rim.rotation.x = rotor.rotation.x
    if (tower.visible) lift.position.y = rides[2].car.position.y / tower.scale.y
    if (swing.visible) {
      top.position.y = realTop.position.y
      top.rotation.y = realTop.rotation.y
      const angle = realChair.rotation.z
      chairs.scale.set(1 + 1.9 * sin(angle), cos(angle), 1 + 1.9 * sin(angle))
    }
  }
}

export function buildRides(scene) {
  const rides = [wheel(scene), carousel(scene), tower(scene), swing(scene)]
  const updateSkyline = skyline(scene, rides)
  rides.push(buildSlingshot(scene, rideSeat), buildHavoc(scene, rideSeat), buildZeroPod(scene, rideSeat))
  updateSkyline(null, false)
  return {
    rides,
    detail(eye, xr) {
      updateSkyline(eye, xr)
      for (const r of rides) r.detail?.(eye)
    },
    update(t) {
      for (const r of rides) r.animate?.(t)
    },
  }
}

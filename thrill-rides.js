import * as T from './assets/three.module.min.js'
import {
  tau,
  V,
  group,
  mesh,
  box,
  oval,
  rod,
  drum,
  hoop,
  finish,
  label,
  weld,
  lights,
  iron,
  leather,
  chrome,
  petrol,
  ivory,
  bulb,
} from './models.js'
import { slingshot, havoc, zeroPod } from './thrill-motion.js'

const magenta = finish(0xdb1668),
  amber = finish(0xff9c11)
const mint = new T.MeshBasicMaterial({ color: 0x6cffe5 })
const pink = new T.MeshBasicMaterial({ color: 0xff3c97 })
const sides = [-1, 1]

// The restraint and its display rotate with the rider, including during a flip.
export function mountPanel(seat, light) {
  const panel = group(seat, 0, -0.628, -0.94)
  panel.rotation.x = -0.59
  panel.scale.setScalar(0.89)
  box(panel, iron, 0, 0, -0.025, 0.604, 0.152, 0.07)
  box(panel, leather, 0, 0, 0.01, 0.584, 0.134, 0.012)
  for (const s of sides) {
    rod(panel, chrome, [s * 0.228, -0.069, 0], [s * 0.24, -0.416, 0.454], 0.019)
    box(panel, light, s * 0.278, 0, 0.019, 0.008, 0.091, 0.007)
  }
  weld(panel)
  const screen = label(640, 130, () => {})
  mesh(panel, new T.PlaneGeometry(0.52, 0.107), screen, 0, 0, 0.019)
  const pos = V()
  let last
  return (eye, pose) => {
    panel.visible = panel.getWorldPosition(pos).distanceToSquared(eye) < 14 ** 2
    if (!panel.visible) return
    const altitude = Math.round(pose.y ?? seat.getWorldPosition(pos).y)
    const key = pose.message + altitude
    if (last === key) return
    last = key
    screen.write((ctx, w, h) => {
      ctx.fillStyle = '#061523'
      ctx.fillRect(0, 0, w, h)
      ctx.textBaseline = 'middle'
      ctx.textAlign = 'center'
      ctx.font = 'bold 64px Inter, Arial'
      ctx.fillStyle = '#cefffc'
      ctx.fillText(altitude + ' M', 103, 67, 185)
      ctx.fillStyle = ['locked', 'drop', 'launch'].includes(pose.phase) ? '#ff9560' : '#66ffcf'
      ctx.fillRect(215, 22, 5, 86)
      ctx.fillText(pose.message.toUpperCase(), 430, 67, 385)
      if (pose.phase === 'locked') {
        const count = Number(pose.message.at(-1))
        for (let i = 0; i < count; i++) ctx.fillRect(246 + i * 93, 113, 83, 9)
      }
    })
  }
}

export function ringSeats(car, pod, count, radius, start, paint = amber) {
  const mount = group(car, -radius * Math.sin(start), 0.67, -radius * Math.cos(start))
  mount.rotation.y = start
  const pivot = group(mount)
  pod.position.y = -0.67
  pivot.add(pod)
  // The other seats share one set of meshes, even as the entire ring tips.
  const batch = pod.children.map(({ geometry, material }) => {
    const mesh = new T.InstancedMesh(geometry, material, count - 1)
    mesh.boundingSphere = new T.Sphere(V(0, 1, 0), radius + 3)
    car.add(mesh)
    return mesh
  })
  const pose = new T.Object3D(),
    offset = new T.Matrix4().makeTranslation(0, -0.67, 0)
  const guests = []
  for (let i = 1; i < count; i++) {
    if (i % 3 === 0) continue
    const visitor = group(car)
    visitor.matrixAutoUpdate = false
    guests.push([visitor, 0, 0.83, -0.145, Math.PI, { slot: i }])
  }
  let last
  function tilt(angle) {
    if (angle === last) return
    last = angle
    pivot.rotation.x = angle
    for (let i = 1; i < count; i++) {
      const a = start + (i * tau) / count
      pose.rotation.set(angle, a, 0, 'YXZ')
      pose.position.set(-radius * Math.sin(a), 0.67, -radius * Math.cos(a))
      pose.updateMatrix()
      pose.matrix.multiply(offset)
      for (const mesh of batch) mesh.setMatrixAt(i - 1, pose.matrix)
    }
    for (const [frame, , , , , info] of guests) {
      batch[0].getMatrixAt(info.slot - 1, frame.matrix)
      frame.matrixWorldNeedsUpdate = true
    }
    for (const mesh of batch) mesh.instanceMatrix.needsUpdate = true
  }
  tilt(0)
  const proxy = group(car)
  for (let i = 0; i < count; i++) {
    const a = start + (i * tau) / count
    const stub = group(proxy, -radius * Math.sin(a), 0, -radius * Math.cos(a))
    stub.rotation.y = a
    box(stub, paint, 0, 0.96, 0.22, 0.8, 1.82, 0.35)
    box(stub, iron, 0, 0.42, -0.16, 0.79, 0.31, 0.63)
  }
  weld(proxy)
  const pos = V()
  return {
    seat: group(pivot, 0, 0.97, -0.22),
    tilt,
    guests,
    detail(eye) {
      const near = car.getWorldPosition(pos).distanceToSquared(eye) < 72 ** 2
      proxy.visible = !near
      mount.visible = near
      for (const mesh of batch) mesh.visible = near
    },
  }
}

// Both ends of the cables stay on the axle, independently of capsule pitch.
function cable(root, sign) {
  const link = group(root)
  const vertical = V(0, 1, 0),
    direction = V()
  for (const z of [-0.13, 0, 0.13]) drum(link, z ? iron : pink, 0, 0.5, z, z ? 0.051 : 0.034, 1, undefined, 6)
  weld(link)
  return (y) => {
    link.position.set(2.35 * sign, y, 0)
    direction.set(sign * (27 - 2.35), 106 - y, 0)
    link.scale.y = direction.length()
    link.quaternion.setFromUnitVectors(vertical, direction.normalize())
  }
}

export function buildSlingshot(scene, rideSeat) {
  const root = group(scene, -59, 0, 165)
  const base = group(root)
  drum(base, iron, 0, 0.47, 0, 5.25, 0.94, 5.64, 36)
  for (const r of [3.2, 4.9]) hoop(base, pink, 0, 0.95, 0, r, 0.068, 48)
  for (const s of sides) {
    const mast = group(base, 27 * s, 0, 0)
    drum(mast, iron, 0, 0.8, 0, 4.2, 1.6, 4.75, 8)
    for (const x of sides)
      for (const z of sides) {
        rod(mast, magenta, [1.7 * x, 0, 1.7 * z], [x, 106, z], 0.2, 0.33)
        rod(mast, pink, [1.7 * x, 0, 1.95 * z], [x, 106, 1.195 * z], 0.067)
        for (let i = 0; i < 21; i++) {
          const w = 1.7 - (0.7 * i) / 21,
            v = w - 0.7 / 21
          rod(
            mast,
            i % 3 ? iron : ivory,
            [x * w, i * 5, w * z],
            [x * v * (i % 2 ? 1 : -1), i * 5 + 5, z * v * (i % 2 ? -1 : 1)],
            0.102,
          )
        }
      }
    for (let i = 0; i <= 7; i++)
      box(mast, magenta, 0, 1.6 + i * 14.8, 0, 3.8 - i * 0.19, 0.46, 3.8 - i * 0.19)
    drum(mast, iron, 0, 106, 0, 1.79, 2.2)
    for (const y of [105.04, 106.98]) hoop(mast, mint, 0, y, 0, 1.8, 0.13)
    oval(mast, pink, 0, 107.5, 0, 0.47)
  }
  weld(base, true)
  const capsule = group(root)
  const cage = group(capsule)
  for (const angle of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
    const ring = hoop(cage, magenta, 0, 0, 0, 2.11, 0.079, 48)
    ring.rotation.set(angle, 0, 0)
    const stripe = hoop(cage, pink, 0, 0, 0, 2.18, 0.021, 48)
    stripe.rotation.copy(ring.rotation)
  }
  for (const x of [-1.24, 0, 1.24]) {
    const r = Math.sqrt(2.11 ** 2 - x * x)
    hoop(cage, magenta, x, 0, 0, r, 0.068, 44).rotation.set(0, Math.PI / 2, 0)
    hoop(cage, mint, x, 0, 0, r - 0.06, 0.018, 44).rotation.set(0, Math.PI / 2, 0)
  }
  for (const s of sides) {
    rod(cage, iron, [s * 1.16, 0, 0], [s * 2.4, 0, 0], 0.21, 0.295)
    rod(cage, chrome, [s * 0.85, -1.09, 0], [s * 1.32, 0, 0], 0.084)
    box(cage, magenta, s * 0.58, -1.1, 0, 1.14, 0.14, 1.44)
  }
  weld(cage)
  const chair = rideSeat(magenta, mint)
  chair.position.set(-0.58, -1.06, 0)
  const other = chair.clone()
  other.position.x = 0.58
  capsule.add(chair, other)
  const seat = group(capsule, -0.58, 0.58, -0.22)
  const readout = mountPanel(seat, mint)
  const links = sides.map((s) => cable(root, s))
  let pose
  return {
    root,
    seat,
    guests: [[other, 0, 0.83, -0.145]],
    motion: slingshot,
    animate(t) {
      pose = slingshot.pose(t)
      capsule.position.y = pose.y
      capsule.rotation.x = pose.tilt
      for (const move of links) move(pose.y)
    },
    detail(eye) {
      readout(eye, pose)
      chair.visible = other.visible = eye.distanceToSquared(root.position) < 165 ** 2
    },
  }
}

export function buildZeroPod(scene, rideSeat) {
  const root = group(scene, 42, 0, -152)
  root.rotation.y = Math.PI
  const frame = group(root)
  const white = finish(0xe5f2fc)
  const cyan = new T.MeshBasicMaterial({ color: 0x24efff })
  drum(frame, iron, 0, 0.55, 0, 6.7, 1.1, 7.1, 48)
  for (const r of [4.2, 5.4, 6.55]) hoop(frame, cyan, 0, 1.1, 0, r, 0.065, 48)
  for (const s of sides) {
    box(frame, white, s * 2.17, 91, 4.8, 1.94, 182, 2.82)
    for (const dx of [-0.58, 0.58]) {
      box(frame, iron, s * 2.17 + dx, 91, 3.37, 0.5, 182, 0.37)
      box(frame, cyan, s * 2.17 + dx, 91, 3.16, 0.082, 182, 0.07)
    }
    oval(frame, cyan, 2.17 * s, 182.2, 4.8, 0.45)
  }
  for (let i = 0; i < 20; i++) box(frame, iron, 0, 3 + 9 * i, 4.8, 5, 0.42, 1.72)
  box(frame, white, 0, 180.5, 4.8, 6.74, 2.7, 3)
  weld(frame, true)
  const pod = group(root)
  const shell = group(pod)
  for (const y of [0, 2.97]) {
    drum(shell, white, 0, y, 0, 3.68, 0.46, 3.68, 48)
    hoop(shell, cyan, 0, y, 0, 3.69, 0.095, 48)
    hoop(shell, iron, 0, y + (y ? -0.28 : 0.28), 0, 3.53, 0.11, 48)
  }
  drum(shell, petrol, 0, 0.241, 0, 3.52, 0.025, 3.52, 48)
  hoop(shell, mint, 0, 0.263, 0, 3.22, 0.026, 48)
  hoop(shell, mint, 0, 2.71, 0, 2.94, 0.053, 48)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * tau) / 8
    drum(shell, iron, 3.51 * Math.sin(a), 1.49, 3.51 * Math.cos(a), 0.084, 2.7)
  }
  for (const s of sides) {
    box(shell, iron, s * 2.17, 1.49, 2.83, 1.74, 3.16, 0.67)
  }
  weld(shell)
  const glass = new T.MeshBasicMaterial({
    color: 0xace6ff,
    transparent: true,
    opacity: 0.07,
    side: T.DoubleSide,
    depthWrite: false,
  })
  mesh(pod, new T.CylinderGeometry(3.52, 3.52, 2.6, 48, 1, true), glass, 0, 1.5, 0)
  const row = ringSeats(group(pod, 0, 0.26, 0), rideSeat(white, cyan), 8, 1.66, 0, white)
  const seat = row.seat
  const readout = mountPanel(seat, cyan)
  // Two spring-loaded indicators drift up inside the tubes during free flight.
  const floats = sides.map((s) => {
    const tube = group(pod, s * 0.77, 1.36, -2.95)
    for (const y of [-0.73, 0.73]) {
      drum(tube, iron, 0, y, 0, 0.118, 0.16)
      hoop(tube, cyan, 0, y, 0, 0.122, 0.012)
    }
    for (let i = -3; i <= 3; i++) hoop(tube, chrome, 0, i * 0.19, 0, 0.091, 0.004, 16)
    weld(tube)
    mesh(tube, new T.CylinderGeometry(0.09, 0.09, 1.42, 12, 1, true), glass)
    return oval(tube, s === 1 ? pink : mint, 0, -0.56, 0, 0.073)
  })
  let pose
  return {
    root,
    seat,
    guests: row.guests,
    motion: zeroPod,
    animate(t) {
      pose = zeroPod.pose(t)
      pod.position.y = pose.y
      for (const [j, f] of floats.entries()) {
        const u = pose.float
        f.position.y = -0.56 + 1.11 * Math.sin(Math.PI * (u + 0.06 * j * Math.sin(tau * u)))
      }
    },
    detail(eye) {
      row.detail(eye)
      readout(eye, pose)
    },
  }
}

export function buildHavoc(scene, rideSeat) {
  const root = group(scene, 112, 0, -44)
  const frame = group(root)
  drum(frame, iron, 0, 0.27, 0, 8.45, 0.54, 8.6, 48)
  for (const r of [5.5, 7.1, 8.2]) hoop(frame, bulb, 0, 0.56, 0, r, 0.038, 56)
  for (const s of sides) {
    const x = s * 10
    for (const d of sides) {
      const foot = [s * 14, 0, d * 23]
      rod(frame, petrol, foot, [x, 48, 0], 0.95, 1.37, 10)
      rod(frame, amber, [s * 12.7, 0, d * 23], [s * 9.1, 48, 0], 0.2, 0.31)
      box(frame, iron, ...foot, 4.35, 2.45, 4.35)
      for (let j = 0; j < 12; j++) {
        const h = j * 3.7 + 1
        oval(frame, bulb, s * (12.63 - 0.073 * h), h, d * (23 - (23 * h) / 48), 0.17)
      }
    }
    rod(frame, petrol, [s * 12.8, 14, -16.5], [s * 12.8, 14, 16.5], 0.65)
    rod(frame, amber, [x - s * 1.4, 48, 0], [x + s * 1.35, 48, 0], 2.3, 2.3, 20)
    hoop(frame, bulb, x + s * 1.39, 48, 0, 1.79, 0.081).rotation.set(0, Math.PI / 2, 0)
  }
  rod(frame, iron, [-12, 48, 0], [12, 48, 0], 1.11, 1.11, 14)
  weld(frame, true)
  const arm = group(root, 0, 48, 0)
  box(arm, petrol, 0, -21, 0, 2.48, 44, 2.9)
  for (const s of sides) {
    box(arm, amber, s * 1.25, -21, 0, 0.22, 44, 2.97)
    for (const d of sides) box(arm, bulb, s * 1.28, -21, d * 1.49, 0.17, 43, 0.052)
  }
  for (let i = 0; i < 9; i++) box(arm, iron, 0, -3 - i * 4.7, 0, 2.85, 0.29, 3.15)
  rod(arm, amber, [-2.4, 0, 0], [2.4, 0, 0], 2.78, 2.78, 24)
  drum(arm, iron, 0, -42.5, 0, 2.23, 2.37)
  weld(arm)
  const disc = group(arm, 0, -44, 0)
  drum(disc, petrol, 0, 0.27, 0, 5.28, 1.28, 4.71, 48)
  for (const h of [-0.23, 0.93]) {
    hoop(disc, amber, 0, h, 0, 5.12, 0.25, 48)
    lights(disc, 5.36, h, 36, 0.097)
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    rod(disc, mint, [0, -0.55, 0], [4.9 * Math.cos(a), -0.54, 4.9 * Math.sin(a)], 0.064)
  }
  weld(disc)
  const bank = ringSeats(disc, rideSeat(amber, bulb), 24, 5.58, Math.PI)
  const readout = mountPanel(bank.seat, bulb)
  let pose
  return {
    root,
    seat: bank.seat,
    guests: bank.guests,
    motion: havoc,
    animate(t) {
      pose = havoc.pose(t)
      arm.rotation.x = pose.tilt
      disc.rotation.y = pose.yaw
    },
    detail(eye) {
      bank.detail(eye)
      readout(eye, pose)
    },
  }
}

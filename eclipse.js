import * as T from './assets/three.module.min.js'
import { V, tau, group, mesh, box, hoop, finish, weld, label } from './models.js'

// Negative arc distances wrap onto the final brake run. The train keeps
// facing the station throughout the rollback, including at the turnaround.
export function swingLaunch(exitSpeed) {
  const distance = 160,
    reverse = 7.5,
    hold = 1.35
  const forward = (2 * distance) / exitSpeed
  const tangent = V(),
    curvature = V()
  let time = 0,
    acceleration = 0
  return {
    phase: 'reverse',
    messages: {
      reverse: 'Reverse launch!',
      hang: 'Hold on…',
      boost: 'Full power!',
      ascent: 'Solar ascent',
      spiral: 'Spiral dive',
      corona: 'Through the corona',
      roll: 'Zero-G roll',
      stall: 'Midnight stall',
    },
    reset() {
      time = acceleration = 0
      this.phase = 'reverse'
    },
    advance(c, dt) {
      if (!this.phase) return false
      time += dt
      if (time < reverse) {
        const omega = Math.PI / reverse,
          angle = omega * time
        c.s = c.sStop - distance * 0.5 * (1 - Math.cos(angle))
        c.v = distance * 0.5 * omega * Math.sin(angle)
        acceleration = -distance * 0.5 * omega ** 2 * Math.cos(angle)
      } else if (time < reverse + hold) {
        this.phase = 'hang'
        c.s = c.sStop - distance
        c.v = acceleration = 0
      } else {
        const u = Math.min(1, (time - reverse - hold) / forward)
        this.phase = u < 1 ? 'boost' : ''
        c.s = c.sStop - distance * (1 - u * u)
        c.v = exitSpeed * u
        acceleration = exitSpeed / forward
      }
      return true
    },
    // The regular speed table describes the final braking pass, so use
    // the current launch velocity and the curvature at the rider's seat.
    load(c, i) {
      const step = 6,
        ds = step * c.ds
      const a = c.P[(i + c.M - step) % c.M],
        b = c.P[(i + step) % c.M]
      tangent.subVectors(b, a).normalize()
      curvature
        .addVectors(a, b)
        .addScaledVector(c.P[i], -2)
        .multiplyScalar((c.v / ds) ** 2)
      curvature.addScaledVector(tangent, acceleration)
      curvature.y += 9.81
      return curvature.length() / 9.81
    },
  }
}

// Paint the sun's edge once. Reuse the transparent corona around the
// physical rings, where the open centre lets the track pass through.
function corona(sky) {
  const mat = label(1024, 1024, (ctx) => {
    ctx.translate(512, 512)
    const glow = ctx.createRadialGradient(0, 0, 200, 0, 0, 510)
    for (const [offset, color] of [
      [0, '#ffc65100'],
      [0.1, '#fa4b12a8'],
      [0.148, '#fffad8'],
      [0.17, '#ffdb75'],
      [0.22, '#ff7711ce'],
      [0.45, '#fd43054a'],
      [1, '#f62d0000'],
    ])
      glow.addColorStop(offset, color)
    ctx.fillStyle = glow
    ctx.fillRect(-512, -512, 1024, 1024)
    ctx.globalCompositeOperation = 'lighter'
    for (let i = 0; i < 1700; i++) {
      ctx.rotate(tau / 1700)
      const length =
        15 + Math.pow(Math.abs(Math.sin(i * 0.047) * Math.cos(i * 0.019)), 2) * 122 + 22 * Math.cos(i * 1.47)
      ctx.beginPath()
      ctx.moveTo(244, 0)
      ctx.quadraticCurveTo(245 + length, 8, 245 + length * 0.7, 22)
      ctx.strokeStyle = i % 8 ? '#ff852316' : '#ffe3974f'
      ctx.lineWidth = i % 5 ? 1.4 : 4
      ctx.stroke()
    }
    if (sky) {
      ctx.globalCompositeOperation = 'source-over'
      ctx.fillStyle = '#10091b'
      ctx.beginPath()
      ctx.arc(0, 0, 243, 0, tau)
      ctx.fill()
    }
  })
  Object.assign(mat, { transparent: true, depthWrite: false, fog: false, side: T.DoubleSide })
  return mat
}

export function buildEclipse(scene, sampleAt, zones, ds, sStop) {
  const root = group(scene)
  const sun = mesh(scene, new T.PlaneGeometry(1220, 1220), corona(true))
  const skyOffset = V(-440, 540, 1500)
  const gold = new T.MeshBasicMaterial({ color: 0xffaa2a })
  const hot = new T.MeshBasicMaterial({ color: 0xfff5c5 })
  const steel = finish(0x201a2c),
    copper = finish(0xb9570c)
  const flare = corona(false)
  const p = V(),
    q = new T.Quaternion()
  function frame(parent, d) {
    sampleAt(d, p, q)
    const section = group(parent)
    section.quaternion.copy(q)
    section.position.copy(p).add(V(0, 1.3, 0).applyQuaternion(q))
    return section
  }
  const ring = (g, r, t, mat) => {
    hoop(g, mat, 0, 0, 0, r, t, 48).rotation.x = 0
  }
  // Magnetic stators either side of the station straight.
  for (let j = 0; j < 30; j++) {
    const section = frame(root, sStop + 29 + j * 8)
    for (const sign of [-1, 1]) {
      box(section, steel, sign * 2.75, -0.49, 0, 0.52, 1.7, 7.95)
      box(section, gold, sign * 2.46, -0.82, 0, 0.085, 0.1, 7.72)
      box(section, copper, sign * 2.77, -0.43, 0, 0.59, 1.9, 0.38)
      for (const s of [-1, 1])
        box(section, hot, sign * 2.45, s * 0.24 - 0.13, -1.4, 0.08, 0.11, 1.18).rotation.x = s * 0.46
      if (j % 3 === 0) {
        box(section, steel, sign * 3.1, 0.25, 0, 0.65, 6.4, 0.63).rotation.z = sign * 0.22
        box(section, gold, sign * 3.1, 0.25, 0.33, 0.16, 6.15, 0.12).rotation.z = sign * 0.22
      }
    }
  }
  const wheels = []
  for (const [d, r] of [
    [sStop - 82, 5],
    [sStop + 92, 6],
    [sStop + 263, 9],
    [zones[2].i0 * ds + 56, 14],
    [zones[2].i1 * ds - 34, 7],
    [zones[5].i1 * ds + 32, 9],
  ]) {
    const hub = frame(root, d)
    ring(hub, r, 0.84, steel)
    ring(hub, r - 0.8, 0.14, hot)
    ring(hub, r + 0.94, 0.15, gold)
    const disk = mesh(hub, new T.PlaneGeometry(r * 4.05, r * 4.05), flare)
    disk.position.z = 0.97
    const wheel = group(hub)
    wheels.push({ hub, wheel, distance: d })
    ring(wheel, r * 1.45, 0.24, copper)
    ring(wheel, r * 1.47, 0.082, gold)
    for (let j = 0; j < 36; j++) {
      const spoke = group(wheel)
      spoke.rotation.z = (tau * j) / 36
      const long = j % 3 === 0
      const size = long ? 0.84 : 0.42
      box(spoke, steel, 0, r * (1 + size / 2), 0, 0.65, r * size, 0.55)
      box(spoke, long ? hot : gold, 0, r * (1.02 + size / 2), 0.3, 0.19, r * size * 0.85, 0.08)
      box(spoke, gold, 0, r * (1 + size), 0, 0.69, 0.24, 0.58)
    }
    weld(wheel)
    wheel.removeFromParent()
  }
  weld(root)
  for (const { hub, wheel } of wheels) hub.add(wheel)
  return {
    root,
    ringAt(distance) {
      for (let j = 0; j < wheels.length; j++) if (Math.abs(wheels[j].distance - distance) < 7) return j
      return -1
    },
    light(active, time, eye) {
      sun.visible = active
      if (active) {
        sun.position.copy(eye).add(skyOffset)
        sun.lookAt(eye)
      }
      if (root.visible)
        for (let j = 0; j < wheels.length; j++) wheels[j].wheel.rotation.z = time * (j % 2 ? 0.29 : -0.23)
    },
  }
}

import * as T from './assets/three.module.min.js'
import { V, label, tau } from './models.js'

const { sin, cos, PI } = Math
import { wardrobeBatches, accessories, stride, capacity } from './guest-models.js?v=play'
const torso = new T.Matrix4(),
  upper = new T.Matrix4(),
  lower = new T.Matrix4(),
  joint = new T.Matrix4()
const euler = new T.Euler()
function turn(out, parent, x, y, z, rx, ry = 0, rz = 0) {
  out.makeRotationFromEuler(euler.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
  if (parent) out.premultiply(parent)
  return out
}
function animate(batch, p, t) {
  const at = batch.mesh.count * stride * 4,
    buffer = batch.values
  const moving = p.speed > 0,
    seated = !!p.mount,
    step = ((p.distance || 0) / (1.24 * p.height) + p.id * 0.413) % 1
  const phase = t * 1.8 + p.id,
    idle = sin(phase),
    gait = moving ? cos(tau * step) : 0
  const bounce = moving ? 0.018 * cos(2 * tau * step) : 0
  const reply = p.greeted == null ? 0 : t - p.greeted
  // Partners alternate between gesturing and listening on the same clock.
  const dialogue = p.pair ? sin(t * 0.94 + p.pair.seed) * p.pair.turn : sin(phase * 0.61)
  const speak = p.chat ? T.MathUtils.smoothstep(dialogue, 0.04, 0.45) : 0
  const listen = p.pair ? T.MathUtils.smoothstep(-dialogue, 0.55, 0.85) : 0
  const stance = moving || seated ? 0 : 0.032 * sin(phase * 0.34)
  const reading =
    p.prop === 'phone'
      ? T.MathUtils.smoothstep(sin(0.88 * t + p.id), -0.42, 0.29) * (1 - (p.attention || 0))
      : 0
  const wave =
    reply > 0 && reply < 2.6
      ? T.MathUtils.smoothstep(reply, 0, 0.34) * (1 - T.MathUtils.smoothstep(reply, 2, 2.6))
      : p.wave && !moving && !seated
        ? T.MathUtils.smoothstep(sin(0.79 * t + p.id), 0.32, 0.84)
        : 0
  turn(
    torso,
    null,
    stance,
    bounce,
    0,
    seated ? -0.075 + 0.014 * idle : 0.055 + 0.013 * idle,
    gait * 0.106 + 0.047 * idle,
    -0.037 * gait + 0.52 * stance,
  )
  torso.toArray(buffer, at)
  const neck = turn(
    joint,
    torso,
    0,
    0.581,
    -0.013,
    (p.nod || 0) - 0.045 + 0.033 * sin(phase * 1.31) + listen * 0.085 * sin(phase * 3) + reading * 0.49,
    (p.glance || 0) + (0.135 - 0.11 * (p.attention || 0)) * sin(0.57 * phase) - gait * 0.08 - 0.24 * reading,
    0.039 * idle + 0.051 * listen,
  )
  neck.toArray(buffer, at + 16)
  for (let side = 0; side < 2; side++) {
    const s = side ? 1 : -1,
      index = at + (side * 5 + 2) * 16
    let knee = 0.135,
      hip = -0.076 + s * 0.078,
      ankle = 0
    if (moving) {
      const u = (step + 0.5 * side) % 1
      const swing = Math.max(0, (u - 0.5) * 2)
      const forward = u < 0.5 ? 0.31 - 1.24 * u : -0.31 * cos(PI * swing)
      const down = 0.812 + bounce - 0.114 * sin(PI * swing)
      // Two-link inverse kinematics. The stance foot travels opposite the hip
      // at path speed so its shoe stays planted until the heel lifts.
      knee = Math.acos(
        T.MathUtils.clamp(
          (forward * forward + down * down - 0.43 ** 2 - 0.41 ** 2) / (2 * 0.43 * 0.41),
          -1,
          1,
        ),
      )
      hip = -Math.atan2(forward, down) - Math.atan2(0.41 * sin(knee), 0.43 + 0.41 * cos(knee))
      ankle = 0.31 * sin(2 * PI * swing)
    } else if (seated) {
      hip = p.saddle ? -1.12 : -1.512 + 0.044 * idle
      knee = p.saddle ? 1.33 : 1.33 + 0.084 * cos(phase + s)
      ankle = 0.12
    }
    turn(upper, null, s * 0.087 + stance, bounce, 0, hip, 0, s * (p.saddle ? 0.41 : 0.052) - stance / 0.84)
    turn(lower, upper, 0, -0.43, 0, knee)
    turn(joint, lower, 0, -0.41, 0, ankle - knee - hip, s * 0.069)
    upper.toArray(buffer, index)
    lower.toArray(buffer, index + 16)
    joint.toArray(buffer, index + 32)
    const up = seated ? p.up : side ? wave : 0
    const carrying = side === 0 && p.prop
    const talking = p.chat && side === (p.prop ? 1 : p.id % 2) ? speak : 0
    const arm = carrying
      ? -0.11 - reading * 0.39 + 0.05 * idle
      : seated
        ? -0.39
        : moving
          ? 0.075 - s * 0.39 * gait
          : 0.053 + 0.09 * sin(phase + s) - 0.2 * talking
    const flex = carrying
      ? -1.39 - 0.33 * reading
      : seated
        ? -1.18
        : -0.26 - 0.12 * cos(phase * 0.73 + s) - talking * (0.79 + 0.29 * sin(phase * 2.5))
    turn(upper, torso, s * 0.179, 0.438, 0, arm - up * 2.38, 0, s * (0.109 + up * 0.18 + talking * 0.17))
    turn(
      lower,
      upper,
      0,
      -0.287,
      0,
      flex * (1 - up) - up * 0.76,
      s * (seated ? -0.15 : carrying ? -0.05 : -0.24 - talking * 0.23),
      s *
        (up * (seated ? 0.15 : 0.38) * sin(phase * (seated ? 2.7 : 5.4)) -
          0.07 -
          (carrying ? 0.14 + 0.15 * reading : 0)),
    )
    upper.toArray(buffer, index + 48)
    lower.toArray(buffer, index + 64)
  }
  buffer.set(p.palette, at + 192)
  const beat = (t + p.id * 1.731) % (2.95 + (p.id % 9) * 0.264)
  buffer[at + 199] = 1 - T.MathUtils.smoothstep(Math.abs(beat - 0.107), 0.019, 0.106)
  buffer[at + 203] = speak * (0.54 + 0.29 * sin(phase * 11.4) + 0.17 * sin(phase * 16.2))
  buffer[at + 207] = p.glance || 0
}

// Stable identities across the park, seats and all three viewing distances.
const skin = [
  0xca9482, 0x855340, 0xd9a68c, 0xe0a48c, 0xc48c79, 0x875846, 0xc38e73, 0xc38a73, 0xa26c55, 0xe1a88f,
  0x764b3c, 0xc98e78, 0xd58e76, 0x895740, 0xb27760, 0xc4826a, 0xd8977b, 0xd59c81, 0x82503c, 0xd39479,
  0xc47e61, 0xc48668, 0xcc886d, 0xa76d54,
]
const hair = [
  0xd5ccc3, 0x1b1314, 0x1e1414, 0xbb5123, 0x271c1a, 0x201818, 0xb9ae9e, 0xb77c47, 0x21191c, 0xeac18a,
  0xc1bcad, 0x211619, 0x9d4821, 0xaba398, 0x241619, 0x342123, 0x533329, 0x201a1b, 0x241c19, 0xc59154,
  0x251a1a, 0x412722, 0x763123, 0x181416,
]
const men = [16, 5, 2, 14, 21, 18, 8, 7, 23, 12, 0, 10]
const women = [17, 9, 13, 3, 15, 20, 4, 1, 22, 6, 11, 19]
const tops = [
  0x147584, 0xdb423e, 0xf6f1db, 0xffb124, 0x284766, 0xa86a9c, 0x27313a, 0x62b8b0, 0xed7e52, 0x9cba66,
  0x294fba, 0xe24c7c, 0x542b52, 0x33785c,
]
const jeans = [0x192849, 0x557397, 0xad895e, 0x232632, 0x416497, 0x444637]
function outfit(id, staff) {
  const variant = (id * 5 + Math.floor(id / 12) * 3) % 12
  const style = staff ? (id % 2 ? 1 : 2) : variant
  const list = style % 2 ? women : men
  const face = list[(id * 7 + Math.floor(id / 12) * 3 + Math.floor(id / 24)) % list.length]
  const colors = [
    skin[face],
    staff ? 0x009a92 : tops[(id * 3 + Math.floor(id / 5)) % tops.length],
    staff ? 0x18243f : jeans[(id * 7 + Math.floor(id / 4)) % jeans.length],
    hair[face],
    id % 4 ? 0x413c39 : 0xe5e1d6,
    id % 3 ? 0xbb8755 : 0x613831,
  ]
  const palette = new Float32Array(24)
  colors.forEach((color, i) => new T.Color(color).toArray(palette, i * 4))
  palette[3] = face
  const print = (id * 7 + Math.floor(id / 4)) % 6
  palette[19] = staff ? 4 : print < 4 && ![0, 6, 8].includes(style) ? print : 5
  return {
    id,
    style,
    face,
    staff,
    palette,
    speed: 0,
    up: 0,
    height: (style % 2 ? 0.96 : 1.014) + (((id * 43) % 27) - 13) * 0.004,
    width: 0.91 + ((id * 17) % 21) * 0.009,
  }
}

// A continuous loop with semicircular turns keeps the same walkers on the
// avenue. A companion walks on a wider radius at the same pace.
function boulevard(p, t) {
  const r = p.outer ? 2.53 : 1.4,
    h = 138,
    turn = PI * r,
    length = 2 * (turn + h)
  // Vary the pace without letting a faster walker catch a slower one.
  // Drive the foot cycle with distance so the stance foot stays planted.
  p.distance = t * p.speed + 0.68 * sin(0.37 * t + p.id * 2.35)
  const s = (((p.along + p.distance) % length) + length) % length
  if (s < h) {
    p.x = 42 - r
    p.z = -68 + s
    p.yaw = 0
  } else if (s < h + turn) {
    p.yaw = (s - h) / r
    p.x = 42 - r * cos(p.yaw)
    p.z = 70 + r * sin(p.yaw)
  } else if (s < 2 * h + turn) {
    p.x = 42 + r
    p.z = 70 - (s - h - turn)
    p.yaw = PI
  } else {
    p.yaw = PI + (s - 2 * h - turn) / r
    p.x = 42 - r * cos(p.yaw)
    p.z = -68 + r * sin(p.yaw)
  }
}
export function createVisitors(scene, coasters, rides, shops) {
  const tiers = wardrobeBatches(scene)
  const extras = accessories(scene)
  const guests = []
  function add(x, z, yaw, props = {}, staff = false) {
    const p = { ...outfit(guests.length + 1, staff), x, y: 0.083, z, yaw, ...props }
    if (!p.mount && !staff) p.prop = ['cone', null, 'phone', null, 'soda', null, null][p.id % 7]
    p.palette[23] = p.prop ? 1 : 0
    guests.push(p)
    return p
  }
  for (let i = 0; i < 48; i++) {
    const outer = i >= 26
    add(0, 0, 0, {
      outer,
      along: outer ? (i - 26) * 13.24 + 9.3 : i * 10.96 + 2.4,
      speed: outer ? 1.14 : 1.28,
      pack: i % 3 === 0,
    })
  }
  for (const z of [-53, -39])
    for (const side of [-1, 1]) {
      add(42 + side * 3.34, z - 0.93, (side * PI) / 2, { pack: true })
      add(42 + side * 3.27, z + 0.91, (side * PI) / 2 + 0.27, { chat: true })
    }
  for (const z of [-23, -7, 12, 29, 44, 61])
    for (const s of [-1, 1]) {
      add(42 + s * 3.68, z, -s * 0.38, { chat: true, pair: { seed: z + s, turn: 1 } })
      add(42 + s * 3.46, z + 1.13, PI + s * 0.13, { pack: true, chat: true, pair: { seed: z + s, turn: -1 } })
    }
  for (let i = 0; i < 30; i++) {
    const a = (i * tau) / 30,
      r = 11 + ((i * 17) % 9)
    const x = 55 + cos(a) * r,
      z = 110 + sin(a) * r
    if (Math.hypot(x - 71, z - 110) > 6.4) add(x, z, -a - PI / 2, { chat: i % 2 === 0, pack: i % 3 === 1 })
  }
  for (const [x, z, yaw] of shops) {
    const at = (side, forward) => [
      x + cos(yaw) * side + sin(yaw) * forward,
      z - sin(yaw) * side + cos(yaw) * forward,
    ]
    add(...at(0.36, 0.41), yaw, { chat: true }, true)
    for (const s of [-1, 1]) add(...at(0.76 * s, 2.47), yaw + PI, { pack: s < 0, chat: s > 0 })
  }
  for (const [x, z, a] of [
    [-79, 102, -PI / 2],
    // Leave the central approach to Free Fall clear for pedestrians.
    [154.02, 108, 0],
    [140, 50, 1.87],
    [-60, 151, 0],
    [94, -32, 1.22],
    [42, -137, PI],
  ]) {
    for (let i = 0; i < 8; i++)
      add(
        x + cos(a) * ((i % 2) - 0.5) - sin(a) * Math.floor(i / 2) * 1.06,
        z - sin(a) * ((i % 2) - 0.5) - cos(a) * Math.floor(i / 2) * 1.06,
        a,
        { pack: i % 3 === 0, chat: i % 2 === 0 },
      )
  }
  function rideGuest(mount, x, y, z, yaw = PI, extra = {}) {
    const p = add(0, 0, 0, {
      mount,
      offset: new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z),
      ...extra,
    })
    // High-backed swing chairs and shoulder restraints sit above the lap-bar seats.
    p.height = p.train || p.saddle ? 0.94 + (p.height - 1) * 0.6 : 1.082 + (p.height - 1) * 0.45
    p.width = Math.min(p.width, 0.93)
  }
  for (const c of coasters) {
    const { x, z } = c.P[c.idxAt(c.sStop)]
    const offshore = !!c.summit
    for (const s of [-1, 1]) {
      // Offset the two queues to avoid identical outfits and poses on opposite gates.
      const shift = s > 0 ? 3 : 0
      for (let k = 0; k < 8; k++)
        add(
          x + s * (3.44 + 0.12 * sin(k + s)),
          z + 2.2 - 2.28 * ((k + shift) % 8),
          (-s * PI) / 2 + 0.18 * sin(k * 4 + s),
          {
            y: 2.62,
            offshore,
            chat: k % 3 === 0,
            pack: k % 2 === 0,
          },
        )
      add(x + s * 2.28, z + 5.9, PI + s * 0.35, { offshore, y: 2.62, wave: true }, true)
    }
    c.rivalCars?.forEach((car, i) => {
      for (const side of [-1, 1])
        rideGuest(car, side * 0.42, 0.7, -0.046, PI, {
          offshore,
          train: c,
          cheer: (i + (side > 0 ? 1 : 0)) % 3 !== 2,
        })
    })
    c.cars.forEach((car, i) => {
      rideGuest(car, -0.42, 0.661, 0.024, PI, { offshore, train: c, cheer: i % 2 === 0 })
      if (i % 2 === 1) rideGuest(car, 0.42, 0.661, 0.024, PI, { offshore, train: c })
    })
  }
  for (const r of rides) for (const guest of r.guests || []) rideGuest(...guest)
  const shade = label(96, 96, (g) => {
    const glow = g.createRadialGradient(48, 48, 0, 48, 48, 47)
    glow.addColorStop(0, '#130b09ad')
    glow.addColorStop(0.52, '#1d100e50')
    glow.addColorStop(1, '#15080b00')
    g.fillStyle = glow
    g.fillRect(0, 0, 96, 96)
  })
  shade.transparent = true
  shade.depthWrite = false
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1.32, 0.78).rotateX(-PI / 2), shade, capacity)
  shadows.frustumCulled = false
  scene.add(shadows)
  // Project the moving joints onto the pavement along the park's sunlight.
  // All the soft shadows share one transparent draw, including the two feet.
  const penumbra = shade.clone()
  const cast = new T.InstancedMesh(new T.PlaneGeometry().rotateX(-PI / 2), penumbra, 48 * 7)
  cast.frustumCulled = false
  scene.add(cast)
  const shadowTransform = new T.Matrix4(),
    scale = V(),
    hip = V(),
    ankle = V(),
    knee = V(),
    shoulder = V(),
    head = V()
  function segment(a, b, width) {
    const x = b.x - a.x,
      z = b.z - a.z
    shadowTransform
      .makeRotationY(-Math.atan2(z, x))
      .scale(scale.set(Math.hypot(x, z) * 1.37 + width * 0.73, 1, width))
    shadowTransform.setPosition((a.x + b.x) * 0.5, 0.103, (a.z + b.z) * 0.5)
    cast.setMatrixAt(cast.count++, shadowTransform)
  }
  function silhouette(b) {
    const start = b.mesh.count * stride * 4
    function project(v, j, height = 0) {
      v.fromArray(b.values, start + j * 16 + 12)
      v.y += height
      v.applyMatrix4(matrix)
      v.x += 0.768 * (v.y - 0.08)
      v.z -= 0.493 * (v.y - 0.08)
    }
    project(hip, 0)
    project(shoulder, 1, -0.136)
    project(head, 1, 0.128)
    segment(hip, shoulder, 0.61)
    segment(shoulder, shoulder, 0.74)
    segment(head, head, 0.403)
    for (const j of [3, 8]) {
      project(knee, j)
      project(ankle, j + 1)
      segment(hip, knee, 0.327)
      segment(knee, ankle, 0.234)
    }
  }
  const matrix = new T.Matrix4(),
    size = V(),
    here = V()
  const nearby = [],
    facing = V(),
    relative = V()
  let passengers = 0,
    close = 0,
    medium = 0
  const models = new Set(),
    portraits = new Set()
  let replies = 0
  function greet(eye, dir, t) {
    let best,
      score = 0.52
    for (const p of nearby) {
      if (p.mount || p.d > 9 ** 2 || p.d < 0.8 || t - p.greeted < 2.6) continue
      const dx = eye.x - p.x,
        dz = eye.z - p.z
      const d = Math.hypot(dx, dz)
      if (dx * sin(p.yaw) + dz * cos(p.yaw) < -0.15 * d) continue
      const s = -(dx * dir.x + dz * dir.z) / d - 0.029 * d
      if (s > score) {
        best = p
        score = s
      }
    }
    if (!best) return false
    best.greeted = t
    replies++
    return true
  }
  function update(eye, t, offshore, inXR, game, camera, walking) {
    camera.getWorldDirection(facing)
    extras.reset()
    models.clear()
    portraits.clear()
    for (const b of tiers) b.mesh.count = 0
    close = medium = passengers = shadows.count = cast.count = nearby.length = 0
    penumbra.opacity = 0.35 * Math.min(1, scene.backgroundIntensity)
    for (const p of guests) {
      if (game || !!p.offshore !== offshore) continue
      if (p.mount) {
        if (!p.mount.visible) continue
        p.mount.updateWorldMatrix(true, false)
        here.setFromMatrixPosition(p.mount.matrixWorld)
        if (eye.distanceToSquared(here) > 70 ** 2) continue
        here.setFromMatrixPosition(matrix.multiplyMatrices(p.mount.matrixWorld, p.offset))
        if (p.train && p.cheer) p.up = T.MathUtils.smoothstep(p.train.v, 14, 28)
      } else {
        if (p.speed) boulevard(p, t)
        here.set(p.x, p.y + (p.speed ? 0.895 : 0.91) * p.height, p.z)
      }
      p.d = here.distanceToSquared(eye)
      if (p.d > (inXR ? 83 : 113) ** 2 || p.d < 0.36) continue
      if (p.d > 25 && relative.subVectors(here, eye).dot(facing) < -0.38 * Math.sqrt(p.d)) continue
      nearby.push(p)
    }
    nearby.sort((a, b) => a.d - b.d)
    for (const p of nearby) {
      const tier = p.d < 6.5 ** 2 && close < 10 ? 2 : p.d < 21 ** 2 && medium < 34 ? 1 : 0
      const b = tiers[3 * p.style + tier]
      if (b.mesh.count >= b.limit) continue
      models.add(p.style)
      portraits.add(p.face)
      if (tier === 2) close++
      if (tier === 1) medium++
      if (p.mount) {
        matrix.multiplyMatrices(p.mount.matrixWorld, p.offset)
        passengers++
      } else {
        let x = p.x
        p.glance = p.attention = p.nod = 0
        if (walking && p.d < 10 ** 2) {
          const dz = eye.z - p.z,
            dx = eye.x - x
          const turn = Math.atan2(dx * cos(p.yaw) - dz * sin(p.yaw), dx * sin(p.yaw) + dz * cos(p.yaw))
          const noticing = t - p.greeted < 2.6
          const interest =
            (1 - T.MathUtils.smoothstep(p.d, 3, noticing ? 98 : 29)) *
            (1 - T.MathUtils.smoothstep(Math.abs(turn), 1.1, 1.93))
          p.attention = interest * (noticing ? 1 : p.pair ? 0.52 : 0.86)
          p.glance = T.MathUtils.clamp(turn, -0.95, 0.95) * p.attention
          p.nod =
            T.MathUtils.clamp(Math.atan2(p.y + 1.57 * p.height - eye.y, Math.hypot(dx, dz)), -0.39, 0.39) *
            p.attention
          if (p.speed && Math.abs(dx) < 1.1) {
            const away = Math.sign(x - 42)
            x += away * (1.1 - Math.abs(dx)) * (1 - T.MathUtils.smoothstep(Math.abs(dz), 0.27, 2.8))
          }
        }
        if (shadows.count < capacity) {
          matrix.makeRotationY(0.45).setPosition(x + 0.084, p.y + 0.024, p.z - 0.08)
          shadows.setMatrixAt(shadows.count++, matrix)
        }
        matrix.makeRotationY(p.yaw).setPosition(x, p.y + (p.speed ? 0.895 : 0.91) * p.height, p.z)
      }
      matrix.scale(size.set(p.width, p.height, p.height))
      animate(b, p, t)
      if (tier > 0) extras.attach(p, matrix, b)
      if (!p.mount && p.y < 0.1 && p.d < 24 ** 2 && cast.count < 48 * 7) silhouette(b)
      b.mesh.setMatrixAt(b.mesh.count++, matrix)
    }
    shadows.visible = !!shadows.count
    extras.upload()
    shadows.instanceMatrix.needsUpdate = true
    cast.visible = cast.count > 0
    cast.instanceMatrix.needsUpdate = true
    for (const b of tiers) {
      b.mesh.visible = b.mesh.count > 0
      if (!b.mesh.visible) continue
      b.mesh.instanceMatrix.needsUpdate = true
      b.poses.needsUpdate = true
    }
  }
  return {
    update,
    greet,
    cheer(x, z, t) {
      for (const p of nearby) {
        if (p.mount || p.staff || Math.hypot(x - p.x, z - p.z) > 8.5) continue
        if ((x - p.x) * sin(p.yaw) + (z - p.z) * cos(p.yaw) > 0) p.greeted = t - 0.16 * (p.id % 3)
      }
    },
    state: () => ({
      replies,
      visitors: shadows.count,
      passengers,
      close,
      models: models.size,
      portraits: portraits.size,
    }),
  }
}

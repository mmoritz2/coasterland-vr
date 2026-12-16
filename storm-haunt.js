import * as T from './assets/three.module.min.js'
import { V, group, mesh, oval, rod, photo, weld, tau } from './models.js'
import { lit } from './storm-world.js?v=surge'

const black = lit(0x090314),
  mouth = lit(0x4a0d1d),
  bone = lit(0xe7ba8b)
const { smootherstep: ease } = T.MathUtils
// A curved, tapering limb with a line of raised suckers. Rotate linked
// joints from the base outwards to send a travelling wave along it.
function tentacle(parent, x, skin, seed) {
  // Batch all eight links of each material. Only update their transforms on each frame.
  const template = group(null)
  const thick = 0.21
  rod(template, skin, [0, 0, 0], [0, 0.355, 0], thick - 0.021, thick, 10)
  mesh(template, new T.SphereGeometry(thick, 9, 6), skin)
  for (const s of [-1, 1]) {
    const r = thick * 0.29
    mesh(template, new T.TorusGeometry(r, r * 0.32, 5, 9), bone, s * r, 0.16, thick * 0.91)
  }
  weld(template)
  const parts = template.children.map((o) => {
    const part = new T.InstancedMesh(o.geometry, o.material, 8)
    part.frustumCulled = false
    part.instanceMatrix.setUsage(T.DynamicDrawUsage)
    parent.add(part)
    return part
  })
  const frame = new T.Matrix4(),
    rotation = new T.Matrix4(),
    local = new T.Matrix4(),
    angles = new T.Euler(),
    scale = V()
  return (t) => {
    frame.makeTranslation(x, 0, 0)
    for (let j = 0; j < 8; j++) {
      const z = (0.18 * Math.sin(t * 2.6 + seed - j * 0.63) + 0.041 * j) * (x > 0 ? 1 : -1)
      angles.set(0.095 * Math.cos(t * 1.8 + j * 0.5 + seed), 0, z)
      frame.multiply(rotation.makeRotationFromEuler(angles))
      const r = 1 - 0.109 * j
      local.copy(frame).scale(scale.set(r, 1, r))
      for (const part of parts) part.setMatrixAt(j, local)
      frame.multiply(rotation.makeTranslation(0, 0.35, 0))
    }
    for (const part of parts) part.instanceMatrix.needsUpdate = true
  }
}
function wing(parent, s, skin) {
  const pivot = group(parent, s * 0.78, 0.22, -0.76)
  const tips = [
    [0.09, -0.5],
    [0.9, -1.14],
    [1.25, -0.58],
    [1.86, -0.72],
    [2.22, -0.17],
    [2.87, -0.01],
    [3.11, 0.42],
    [3.8, 0.78],
    [2.21, 1.26],
    [1.18, 1.1],
    [0, 0.22],
  ]
  const vertices = []
  const start = [s * 1.33, 0.97, 0.12]
  for (let i = 0; i < tips.length; i++) {
    const vertex = (j) => [tips[j][0] * s, tips[j][1], -0.32 * Math.sin(j * 0.84)]
    vertices.push(...start, ...vertex(i), ...vertex((i + 1) % tips.length))
    if (i % 2 || i === 8) rod(pivot, skin, start, vertex(i), 0.024, 0.074)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  const membrane = lit(0x44122a)
  membrane.side = T.DoubleSide
  mesh(pivot, geo, membrane)
  rod(pivot, skin, [0, 0, 0], start, 0.13, 0.22)
  rod(pivot, bone, start, [s * 1.55, 1.61, 0.12], 0.004, 0.11)
  weld(pivot)
  return pivot
}
let atlas
// Project one quadrant of the skin atlas onto a rounded brow, recessed
// sockets, cheeks and a projecting snout. Jaw, fangs and limbs articulate separately.
function cranium(head, key) {
  atlas ??= photo('monsters')
  const tile = ['rift', 'howl', 'blackout', 'kraken'].indexOf(key)
  const geo = new T.PlaneGeometry(2, 2, 48, 40)
  const { position, uv } = geo.attributes
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i)
    const a = Math.abs(u),
      width = 1.12 - 0.27 * v * v + 0.09 * v
    const ridge = 0.2 * Math.exp(-14 * (v - 0.1) ** 2) * Math.sin(3 * a)
    const socket = 0.15 * Math.exp(-18 * (v + 0.145) ** 2 - 28 * (a - 0.59) ** 2)
    const muzzle = 0.37 * Math.exp(-5 * u * u - 3 * (v + 0.84) ** 2)
    const z =
      0.19 +
      0.68 * Math.sqrt(Math.max(0, 1 - u * u)) -
      0.14 * v * v +
      ridge -
      socket +
      muzzle -
      0.53 * v ** 6 * Number(v > 0)
    position.setXYZ(i, u * width, 0.4 + 0.79 * v, z)
    uv.setXY(
      i,
      ((tile % 2) + 0.01 + 0.98 * uv.getX(i)) * 0.5,
      (1 - (tile >> 1) + 0.01 + 0.98 * uv.getY(i)) * 0.5,
    )
  }
  geo.computeVertexNormals()
  mesh(head, geo, atlas)
}
function specter(root, card) {
  const squid = card.key === 'kraken'
  const dragon = card.key === 'dreadfall'
  const skin = new T.MeshStandardMaterial({
    color: dragon ? 0x59768c : squid ? 0x20636e : card.key === 'blackout' ? 0xb69b95 : 0x4d354e,
    emissive: dragon ? 0x0b1a26 : squid ? 0x052a32 : 0x291324,
    roughness: 0.63,
  })
  const head = group(root),
    jaw = group(root, 0, -0.32, -0.05),
    wings = [],
    arms = []
  oval(head, skin, 0, 0.22, -0.18, 1.03, 0.89, 0.89)
  cranium(head, dragon ? 'blackout' : card.key)
  oval(jaw, skin, 0, -0.46, 0.42, 0.81, 0.27, 0.71)
  oval(jaw, mouth, 0, -0.32, 0.53, 0.71, 0.18, 0.58)
  oval(head, black, 0, -0.51, 0.12, 0.72, 0.56, 0.55)
  for (const s of [-1, 1]) {
    if (dragon) {
      // A sweeping pair of ribbed horns with a receding row of cheek spines.
      let prev = [s * 0.66, 0.72, -0.2]
      for (let j = 1; j <= 18; j++) {
        const u = j / 18,
          a = u * 3.25
        const next = [
          s * (0.66 + 0.89 * Math.sin(a * 0.78)),
          0.72 + 0.48 * (1 - Math.cos(a)) - 0.27 * u,
          -0.2 - 1.03 * u,
        ]
        const r = 0.296 * (1 - u) ** 0.81
        rod(head, j % 3 ? skin : ironHorn, prev, next, r + 0.007, r + 0.065, 9)
        prev = next
      }
      for (let j = 0; j < 6; j++) {
        const y = 0.73 - 0.17 * j
        rod(
          head,
          skin,
          [s * 0.75, y, 0.04],
          [s * (1.26 + 0.05 * j), y + 0.48 - j * 0.06, -0.71],
          0.003,
          0.23,
          8,
        )
      }
      wings.push(wing(root, s, skin))
    } else if (!squid && card.key !== 'blackout') {
      rod(head, skin, [s * 0.72, 0.68, -0.32], [s * 1.34, 1.25, -0.46], 0.2, 0.39, 12)
      rod(head, bone, [s * 1.34, 1.25, -0.46], [s * 1.17, 2.04, -0.13], 0.008, 0.203, 12)
      if (card.key === 'rift') wings.push(wing(root, s, skin))
    } else if (squid) {
      for (let i = 0; i < 3; i++) {
        const a = group(root, s * 0.75, -0.32, -0.29)
        a.rotation.z = s * (1.21 + 1.04 * i)
        arms.push(tentacle(a, s * 0.1, skin, i))
      }
    }
  }
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.127,
      z = 1.042 - x * x * 1.1
    rod(
      head,
      bone,
      [x, -0.35, z],
      [x, -0.59 - (Math.abs(i) === 4 ? (dragon ? 0.44 : 0.22) : 0), z + 0.066],
      0.005,
      0.078,
    )
    rod(jaw, bone, [x, -0.31, z], [x, -0.079, z + 0.04], 0.004, 0.07)
  }
  weld(head)
  weld(jaw)
  return (t, attack) => {
    jaw.rotation.x = 0.22 + 0.12 * Math.sin(9 * t) + 0.69 * attack
    wings.forEach((w, i) => (w.rotation.z = (i ? 1 : -1) * 0.6 * Math.sin(t * 7)))
    arms.forEach((move) => move(t))
  }
}
const ironHorn = lit(0x263e57)

// The guardian waits beyond the physical end of the track. Its apparent
// size changes naturally as the car accelerates away from the open jaws.
function guardian(root, card, track) {
  const spike = track.frame(track.length)
  const perch = group(root)
  perch.position.copy(spike.p)
  perch.quaternion.copy(spike.q)
  const beast = group(perch)
  beast.scale.setScalar(13)
  const animate = specter(beast, card)
  return (time, haunted, comfort, escape) => {
    perch.visible = haunted && time > 79 && time < 143
    if (!perch.visible) return
    const since = Math.max(0, time - 115)
    const jawTime = (escape ?? Math.min(time, 115)) + since
    const attack = ease(jawTime, 109, 114.75)
    const swoop = escape ? 1 - ease(since, 0, 1.1) : 1 - ease(since, 0.16, 1.8)
    const dive = attack * swoop
    const retreat = ease(since, 0.15, 5)
    beast.position.set(
      11 * Math.sin(time * 0.87) * (1 - dive) + 72 * retreat,
      8 + 3 * Math.cos(time * 1.4) - 4 * dive,
      -85 + (comfort ? 45 : 59) * dive - 80 * retreat,
    )
    beast.rotation.set(0.055, 0.23 * Math.sin(time) * (1 - dive), 0.163 * Math.sin(time * 1.61))
    animate(time * 0.55, dive * (1 - ease(jawTime, 114.64, 114.85)))
  }
}
export function haunting(seat, root, card, track) {
  const boss = card.key === 'dreadfall' ? guardian(root, card, track) : null
  const monster = group(seat),
    animate = specter(monster, card)
  const marker = group(seat)
  const rim = lit(0xffbd42)
  for (let i = 0; i < 4; i++) {
    const c = group(marker)
    c.rotation.z = (tau * i) / 4 + 0.51
    rod(c, rim, [-0.27, 1.46, 0.33], [0.27, 1.46, 0.33], 0.035)
    rod(c, rim, [0, 1.46, 0.33], [0, 1.24, 0.33], 0.03)
  }
  weld(marker)
  const arms = [],
    nest = group(root)
  if (card.key === 'kraken') {
    for (const s of [-1, 1])
      for (let i = 0; i < 4; i++) {
        const anchor = group(nest, s * (30 + i * 8), -5, (-1) ** i * (95 + Math.floor(i / 2) * 95))
        anchor.scale.setScalar(26 + i * 8)
        arms.push(tentacle(anchor, s * 0.25, lit(i % 2 ? 0x2f6567 : 0x325166), i))
      }
  }
  return (t, target, haunted, comfort, xr, escape) => {
    boss?.(t, haunted, comfort, escape)
    nest.visible = haunted
    if (haunted) arms.forEach((move) => move(t * 0.55))
    monster.visible = false
    marker.visible = false
    if (!target) return
    const { age, side, locked, cleared } = target
    const lunge = cleared ? 0 : ease(age, 3.15, 3.96) * (1 - ease(age, 4, 4.55))
    const vanish = cleared ? ease(age, cleared, cleared + 0.47) : ease(age, 4, 4.58)
    const d = 10 - 3 * ease(age, 0, 3) - (comfort ? 3.2 : 4.95) * lunge
    const spread = xr ? 0.415 : Math.min(0.415, (innerWidth / innerHeight) * 0.4)
    const x = side * spread * (1 - lunge) * d,
      y = d * (0.107 + 0.05 * Math.sin(age * 2))
    const size = ease(age, 0, 0.34) * (1 - vanish)
    monster.visible = haunted
    monster.position.set(x, y, -d)
    monster.scale.setScalar(size)
    monster.rotation.set(0.086, -side * 0.35 * (1 - lunge), 0.12 * Math.sin(3 * age) + vanish * 2)
    animate(t, lunge)
    marker.visible = age < 3.5 || !!cleared
    marker.position.copy(monster.position)
    marker.scale.setScalar(size * (1 + vanish * 1.9))
    rim.color.setHex(cleared ? 0xffcc33 : locked ? 0x48ffb5 : 0xffac42)
  }
}

import * as T from './assets/three.module.min.js'
import { guideGames as playStops } from './boardwalk.js?v=play'
import { group, mesh, box, drum, rod, oval, weld, label, gold, iron, bulb, tau, V } from './models.js'

// Each landing is on foot, looking down a clear sightline. Balloon positions
// are measured right, forward and up from the landing, in metres.
const pi = Math.PI
export const stops = [
  {
    name: 'Midway',
    art: 'park10',
    x: 42,
    z: -62,
    yaw: pi,
    color: '#ff5480',
    targets: [
      [-1.72, 6.5, 2.5],
      [0.42, 10, 3.45],
      [2.2, 8, 2.18],
    ],
  },
  {
    name: 'Inferno',
    art: 'inferno',
    x: 42,
    z: -25,
    yaw: pi,
    color: '#ff6826',
    targets: [
      [-1.9, 6, 2.2],
      [0, 7, 2.8],
      [1.8, 5.8, 1.65],
    ],
  },
  {
    name: 'Carousel',
    art: 'park6',
    id: 6,
    x: 41,
    z: 101,
    yaw: Math.atan2(-14, -9),
    color: '#fb487b',
    targets: [
      [-1.48, 5.4, 2.22],
      [0.08, 4.8, 1.61],
      [1.55, 5.69, 2.32],
    ],
  },
  {
    name: 'Sky Wheel',
    art: 'park5',
    id: 5,
    x: -71,
    z: 103,
    yaw: 1.43,
    color: '#28c2ff',
    targets: [
      [-2.1, 7.8, 4.82],
      [0.4, 6, 2.18],
      [1.95, 7, 2.09],
    ],
  },
  {
    name: 'Sky Swing',
    art: 'park8',
    id: 8,
    x: 152,
    z: 62,
    yaw: 0,
    color: '#26e4c1',
    targets: [
      [-1.89, 6.8, 2],
      [0, 6.4, 4.39],
      [1.58, 6, 1.87],
    ],
  },
  {
    name: 'Free Fall',
    art: 'park7',
    id: 7,
    x: 152,
    z: 104,
    yaw: pi,
    color: '#ff7933',
    targets: [
      [-1.81, 7, 2.17],
      [-0.06, 5.4, 2.18],
      [1.78, 7.4, 4.77],
    ],
  },
]
const palette = [0xff245e, 0xffbe0c, 0x00c9ef, 0xac54ff, 0x06dda1, 0xff6324]
const key = 'coasterland.balloonRally.v1'
const total = stops.length * 3

function offset(s, right, forward) {
  return [
    s.x + right * Math.cos(s.yaw) - forward * Math.sin(s.yaw),
    s.z - right * Math.sin(s.yaw) - forward * Math.cos(s.yaw),
  ]
}

function boardingGate(parent, s, poles) {
  const d = s.id === 6 ? 5.35 : 8
  const [x, z] = offset(s, 0, d)
  const g = group(parent, x, 0, z)
  g.rotation.y = s.yaw
  const glow = new T.MeshBasicMaterial({ color: s.color })
  const sign = label(1024, 176, (c, w, h) => {
    c.fillStyle = '#0a1b32'
    c.fillRect(0, 0, w, h)
    c.fillStyle = s.color
    c.fillRect(0, 0, 268, h)
    c.fillStyle = '#091323'
    c.textAlign = 'center'
    c.font = '900 55px Arial'
    c.fillText('BOARD', 132, 78)
    c.font = '900 46px Arial'
    c.fillText('HERE', 132, 132)
    c.fillStyle = '#fff7dc'
    c.font = 'italic 900 103px Arial'
    c.fillText(s.name.toUpperCase(), 641, 125, 682)
  })
  for (const side of [-1, 1]) {
    const u = side * 2.82
    poles.push(offset(s, u, d))
    drum(g, iron, u, 1.73, 0, 0.139, 3.4, 0.18, 12)
    drum(g, gold, u, 0.4, 0, 0.22, 0.8, 0.3, 12)
    drum(g, glow, u, 1.78, 0, 0.18, 1.65, 0.19, 12)
    for (const y of [0.88, 2.64, 2.87]) drum(g, gold, u, y, 0, 0.21, 0.12)
    oval(g, bulb, u, 4.15, 0, 0.18)
    mesh(g, new T.PlaneGeometry(5.62, 0.965), sign, 0, 3.4, side * 0.197).rotation.y = side < 0 ? pi : 0
    for (let i = -12; i <= 12; i++) oval(g, bulb, i * 0.23, 3.4 + side * 0.58, 0, 0.066)
  }
  box(g, iron, 0, 3.4, 0, 5.95, 1.06, 0.38)
  for (const y of [2.87, 3.93]) box(g, glow, 0, y, 0, 5.98, 0.07, 0.41)
  weld(g)
  return g
}

// A run of lanterns connects the original midway to the carousel square.
function lanternWalk(root, poles) {
  const g = group(root, 42, 0, 33)
  const lights = palette.map((color) => new T.MeshBasicMaterial({ color }))
  for (let row = 0; row < 6; row++) {
    const z = row * 14 - 36
    for (const u of [-4.36, 4.36]) {
      poles.push([42 + u, 33 + z])
      drum(g, iron, u, 2.81, z, 0.061, 5.6, 0.105, 8)
      drum(g, gold, u, 0.42, z, 0.13, 0.75, 0.18, 8)
      oval(g, bulb, u, 5.65, z, 0.145)
    }
    const sag = (x) => 5.55 - 0.87 * (1 - (x / 4.36) ** 2)
    let prev = -4.36
    for (let i = 0; i <= 12; i++) {
      const x = -4.36 + (8.72 * i) / 12,
        y = sag(x)
      if (i) rod(g, iron, [prev, sag(prev), z], [x, y, z], 0.018, 0.018, 4)
      prev = x
      if (i % 2 === 0) {
        if (i && i !== 12) oval(g, bulb, x, y - 0.075, z, 0.085)
        continue
      }
      rod(g, iron, [x, y, z], [x, y - 0.31, z], 0.015)
      oval(g, lights[(row + (i - 1) / 2) % 6], x, y - 0.46, z, 0.238, 0.3, 0.238)
      for (const off of [0.19, 0.73]) drum(g, gold, x, y - off, z, 0.117, 0.072, 0.117, 8)
      drum(g, bulb, x, y - 0.48, z, 0.244, 0.047, 0.244, 12)
      drum(g, lights[1], x, y - 0.866, z, 0.017, 0.2, 0.038, 6)
    }
  }
  weld(g)
  return g
}

function directions(root, poles) {
  // Face the approaching walker. From the midway, east is on the left.
  const boards = [
    [38, 67, pi, ['↑   CAROUSEL', '↖   SKY SWING', '↗   SKY WHEEL']],
    [81, 84, -0.68, ['↖   SKY SWING', '↗   FREE FALL', '↓   CAROUSEL']],
    [156, 71, 0, ['↑   SKY SWING', '←   MIDWAY', '↓   FREE FALL']],
    [148, 75, pi, ['↑   FREE FALL', '→   MIDWAY', '↓   SKY SWING']],
    [-21, 102, 1.52, ['↑   SKY WHEEL', '↓   CAROUSEL', '↓   MIDWAY']],
  ]
  return boards.map(([x, z, yaw, lines]) => {
    const g = group(root, x, 0, z)
    g.rotation.y = yaw
    poles.push([x, z])
    drum(g, iron, 0, 1.74, 0, 0.073, 3.44, 0.12, 9)
    drum(g, gold, 0, 0.36, 0, 0.14, 0.72, 0.22, 10)
    oval(g, bulb, 0, 3.58, 0, 0.14)
    const sign = label(640, 384, (ctx, w, h) => {
      ctx.fillStyle = '#10253c'
      ctx.fillRect(0, 0, w, h)
      ctx.font = 'bold 74px Arial'
      ctx.textBaseline = 'middle'
      lines.forEach((line, i) => {
        ctx.fillStyle = ['#ffe49c', '#9df6f7', '#ffc4df'][i]
        ctx.fillText(line, 28, 69 + i * 128, w - 56)
        ctx.fillRect(20, 124 + 128 * i, 600, 3)
      })
    })
    box(g, gold, 0, 2.65, 0, 2.46, 1.51, 0.2)
    mesh(g, new T.PlaneGeometry(2.38, 1.43), sign, 0, 2.65, 0.106)
    weld(g)
    return g
  })
}

// Bulged fabric panels, alternating gores and a warm burner skirt. Use
// vertex colours so all the envelopes, including the prize fleet, batch.
function skyParade(parent) {
  const geo = new T.BufferGeometry(),
    xyz = [],
    colors = [],
    indices = []
  const profile = [
    [1.9, -12],
    [2.3, -11],
    [5.1, -8],
    [7.72, -4],
    [8.7, 0],
    [8.48, 3],
    [7.24, 5.65],
    [5.2, 7.6],
    [2.1, 8.7],
    [0, 8.9],
  ]
  for (let j = 0; j < 16; j++) {
    for (let r = 0; r < profile.length; r++) {
      const [radius, y] = profile[r]
      for (let i = 0; i <= 4; i++) {
        const a = ((j + i / 4) * tau) / 16,
          lobe = Math.sin((i * pi) / 4),
          n = xyz.length / 3
        const rad = radius * (1 + 0.042 * lobe)
        xyz.push(rad * Math.sin(a), y, rad * Math.cos(a))
        const color = new T.Color(
          r < 2 ? 0xff982d : j % 2 === Number(r === 2 || r === 6) ? 0xfff1be : 0xff2456,
        )
        color.multiplyScalar((0.72 + 0.28 * lobe) * (0.84 + 0.16 * Math.sin(a)))
        colors.push(color.r, color.g, color.b)
        if (i && r) indices.push(n - 6, n - 5, n, n, n - 1, n - 6)
      }
    }
  }
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  const fleet = [
    [92, 56, 208],
    [-58, 65, 244],
    [244, 78, 225],
    [-214, 76, 48],
    [63, 69, -174],
    [132, 61, 258],
    [198, 85, 219],
    [38, 91, 301],
    [-32, 81, 209],
    [-233, 87, 160],
    [282, 78, -29],
    [185, 88, -190],
  ]
  const skin = new T.InstancedMesh(geo, new T.MeshBasicMaterial({ vertexColors: true }), fleet.length)
  const basket = new T.InstancedMesh(new T.CylinderGeometry(1.52, 1.31, 1.99, 8), iron, fleet.length)
  const cords = new T.InstancedMesh(new T.CylinderGeometry(0.058, 0.058, 4.6, 4), iron, fleet.length * 4)
  const burner = new T.InstancedMesh(new T.SphereGeometry(1, 8, 6), bulb, fleet.length)
  for (const part of [skin, basket, cords, burner]) {
    part.frustumCulled = false
    parent.add(part)
  }
  fleet.forEach((_, i) =>
    skin.setColorAt(i, new T.Color([0xffd17a, 0x56dbff, 0xff88bc, 0xc9eaff, 0xfff3af][i % 5])),
  )
  const m = new T.Matrix4()
  return (t, won) => {
    const n = (skin.count = basket.count = burner.count = won ? fleet.length : 5)
    cords.count = n * 4
    for (let i = 0; i < n; i++) {
      const [cx, cy, z] = fleet[i],
        x = cx + Math.sin(0.031 * t + i) * 30,
        y = cy + 4 * Math.sin(t * 0.18 + i)
      skin.setMatrixAt(i, m.makeTranslation(x, y, z))
      basket.setMatrixAt(i, m.makeTranslation(x, y - 17, z))
      for (let j = 0; j < 4; j++)
        cords.setMatrixAt(
          i * 4 + j,
          m.makeTranslation(x + Math.cos((j * pi) / 2) * 1.57, y - 13.96, z + Math.sin((j * pi) / 2) * 1.57),
        )
      burner.setMatrixAt(i, m.makeScale(0.5, 1 + 0.8 * Math.sin(t * 1.6 + i), 0.5).setPosition(x, y - 13, z))
    }
    for (const part of [skin, basket, cords, burner]) part.instanceMatrix.needsUpdate = true
  }
}

function makeBalloon(index) {
  const g = group(null)
  const hue = palette[index]
  const skin = new T.MeshStandardMaterial({
    color: hue,
    emissive: hue,
    emissiveIntensity: 0.38,
    roughness: 0.18,
    metalness: 0.18,
  })
  const geo = new T.SphereGeometry(1, 24, 18)
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i),
      k = 0.445 * (1 + 0.17 * y)
    p.setXYZ(i, p.getX(i) * k, y * 0.55, p.getZ(i) * k)
  }
  geo.computeVertexNormals()
  mesh(g, geo, skin)
  drum(g, skin, 0, -0.56, 0, 0.022, 0.091, 0.068, 10)
  // A foil star and two specular flecks stay legible against bright skies.
  // Three concentric rings follow the curvature of the inflated surface.
  const v = [],
    indices = []
  for (let ring = 0; ring <= 3; ring++)
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10,
        r = (ring / 3) * (i % 2 ? 0.107 : 0.232)
      const x = Math.sin(a) * r,
        y = Math.cos(a) * r
      v.push(x, y, Math.sqrt((1 - (y / 0.55) ** 2) * (0.445 * (1 + (0.17 * y) / 0.55)) ** 2 - x * x) + 0.013)
      if (!ring) continue
      const j = ring * 10 + i,
        k = ring * 10 + ((i + 1) % 10)
      indices.push(j - 10, k, j, k, j - 10, k - 10)
    }
  const emblem = new T.BufferGeometry()
  emblem.setAttribute('position', new T.Float32BufferAttribute(v, 3))
  emblem.setIndex(indices)
  emblem.computeVertexNormals()
  mesh(g, emblem, bulb)
  oval(g, bulb, -0.215, 0.325, 0.283, 0.045, 0.11, 0.043).rotation.z = -0.56
  oval(g, bulb, -0.12, 0.423, 0.254, 0.03)
  for (let i = 0; i < 8; i++) {
    const tip = (j) => [0.064 * Math.sin(j * 0.9), -0.61 - j * 0.101, 0.05 * Math.cos(j * 0.9)]
    rod(g, bulb, tip(i), tip(i + 1), 0.008, 0.008, 4)
  }
  return weld(g)
}

// One shared instance buffer covers simultaneous bursts, including a
// whole canopy of falling foil on the final hit.
function confetti(root) {
  const cap = 600
  const paper = new T.InstancedMesh(
    new T.PlaneGeometry(0.072, 0.128),
    new T.MeshBasicMaterial({ side: T.DoubleSide }),
    cap,
  )
  paper.frustumCulled = false
  paper.visible = false
  root.add(paper)
  const bits = [],
    m = new T.Matrix4(),
    euler = new T.Euler()
  let cursor = 0
  for (let i = 0; i < cap; i++) paper.setColorAt(i, new T.Color(palette[i % 6]))
  return {
    burst(origin, time, n) {
      for (let i = 0; i < n; i++) {
        const a = tau * Math.random(),
          r = 0.8 + Math.random() * 3
        bits[cursor] = { origin, time, dx: r * Math.cos(a), dz: r * Math.sin(a), dy: 1 + Math.random() * 4 }
        cursor = (cursor + 1) % cap
      }
    },
    update(t) {
      let k = 0
      for (const b of bits) {
        const u = t - b.time
        if (u < 0 || u > 2.35) continue
        const y = b.origin.y + b.dy * u - 4 * u * u
        if (y < 0.13) continue
        m.makeRotationFromEuler(euler.set(u * 6 + b.dx, u * 9 + b.dy, u * 5 + b.dz))
        m.setPosition(b.origin.x + b.dx * u, y, b.origin.z + b.dz * u)
        paper.setMatrixAt(k++, m)
      }
      paper.visible = k > 0
      paper.count = k
      if (k) paper.instanceMatrix.needsUpdate = true
      else bits.length = cursor = 0
    },
    clear() {
      bits.length = cursor = 0
      paper.visible = false
    },
  }
}

export function festival(park, fx, pulse, announce) {
  const root = group(park),
    poles = [],
    targets = [],
    gates = [],
    found = new Set()
  root.visible = false
  let party,
    avenue,
    parade,
    boards,
    wins = 0
  try {
    const data = JSON.parse(localStorage.getItem(key))
    if (Number.isSafeInteger(data?.wins) && data.wins > 0) wins = data.wins
    if (Array.isArray(data?.found))
      for (const n of data.found) if (Number.isInteger(n) && n >= 0 && n < total) found.add(n)
  } catch {}
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ found: [...found], wins }))
    } catch {}
  }
  function init() {
    const models = palette.map((_, i) => makeBalloon(i))
    stops.forEach((s, i) => {
      if (s.id) gates.push({ id: s.id, arch: boardingGate(root, s, poles) })
      for (const [j, [r, d, h]] of s.targets.entries()) {
        const [x, z] = offset(s, r, d)
        const balloon = models[(i + j) % models.length].clone()
        root.add(balloon)
        targets.push({ balloon, x, z, h, id: i * 3 + j, stop: i })
      }
    })
    avenue = lanternWalk(root, poles)
    boards = directions(root, poles)
    parade = skyParade(root)
    party = confetti(root)
  }
  function near(pos) {
    for (const { id, arch } of gates) if (pos.distanceToSquared(arch.position) < 5.4 ** 2) return id
  }
  function clear(x, z) {
    if (poles.some(([a, b]) => (x - a) ** 2 + (z - b) ** 2 < 0.49 ** 2)) return false
    return (
      Math.hypot(x - 55, z - 110) > 10 &&
      Math.hypot(x - 152, z - 40) > 11.8 &&
      Math.hypot(x - 152, z - 122) > 7 &&
      Math.hypot(x + 92, z - 100) > 8.5
    )
  }
  function update(pos, t) {
    for (const { arch } of gates) arch.visible = pos.distanceToSquared(arch.position) < 95 ** 2
    for (const board of boards) board.visible = pos.distanceToSquared(board.position) < 58 ** 2
    avenue.visible = pos.distanceToSquared(avenue.position) < 132 ** 2
    for (const { balloon, x, z, h, id } of targets) {
      balloon.visible = !found.has(id) && (pos.x - x) ** 2 + (pos.z - z) ** 2 < 48 ** 2
      if (!balloon.visible) continue
      balloon.position.set(
        x + 0.21 * Math.sin(t * 1.3 + id),
        h + 0.14 * Math.cos(t * 2 + id),
        z + 0.18 * Math.cos(t * 1.18 + id),
      )
      balloon.rotation.y = Math.atan2(pos.x - x, pos.z - z)
      balloon.rotation.z = 0.12 * Math.sin(t * 1.8 + id)
    }
    party.update(t)
    parade(t, wins > 0)
  }
  function hit(ray) {
    let pick,
      best = Infinity
    for (const a of targets) {
      if (!a.balloon.visible) continue
      const p = a.balloon.position,
        d = p.distanceTo(ray.origin)
      const error = ray.distanceSqToPoint(p)
      if (d < 16 && error < (0.55 + 0.014 * d) ** 2 && error < best) {
        pick = a
        best = error
      }
    }
    return pick
  }
  const count = (i) => [0, 1, 2].filter((j) => found.has(i * 3 + j)).length
  function pop(ray, t, side, comfort) {
    const a = hit(ray)
    if (!a) return false
    a.balloon.visible = false
    found.add(a.id)
    const complete = found.size === total,
      n = count(a.stop)
    const at = a.balloon.position
    party.burst(at.clone(), t, comfort ? 30 : 85)
    const pan = side === 'left' ? -0.35 : side === 'right' ? 0.35 : 0
    fx('balloon', pan, n)
    pulse(0.34, 64, side)
    if (complete) {
      wins++
      fx('prize')
      for (let i = 0; i < 6; i++)
        party.burst(
          V(at.x + 3 * Math.cos(i), at.y + 2, at.z + 3 * Math.sin(i)),
          t + i * 0.24,
          comfort ? 25 : 75,
        )
    } else if (n === 3) fx('score')
    announce(
      complete
        ? '★   Rally won!   •   Sky parade unlocked'
        : stops[a.stop].name + '   ' + n + '/3     •     ' + found.size + ' / ' + total + ' balloons',
    )
    save()
    return true
  }
  return {
    enable(active) {
      if (active && !party) init()
      root.visible = active
      party?.clear()
    },
    near,
    clear,
    update,
    hit,
    pop,
    replay() {
      if (found.size !== total) return
      found.clear()
      save()
    },
    guide(pos) {
      return [...stops, ...playStops].map((s, i) => ({
        ...s,
        distance: Math.round(Math.hypot(pos.x - s.x, pos.z - s.z)),
        popped: s.activity ? null : count(i),
      }))
    },
    get score() {
      return found.size
    },
    state: () => ({
      popped: found.size,
      total,
      wins,
      counts: stops.map((_, i) => count(i)),
      balloons: targets
        .filter((a) => a.balloon.visible)
        .map((a) => ({ id: a.id, at: a.balloon.position.toArray() })),
    }),
  }
}

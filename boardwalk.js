import * as T from './assets/three.module.min.js'
import { stop as arcade } from './toy-stand.js'
import {
  group,
  mesh,
  box,
  drum,
  rod,
  hoop,
  oval,
  weld,
  label,
  gold,
  iron,
  ivory,
  chrome,
  ruby,
  bulb,
  finish,
  V,
  tau,
} from './models.js'

export const playStops = [
  {
    name: 'High Striker',
    art: 'striker',
    x: 36.69,
    z: 22,
    yaw: Math.PI / 2,
    color: '#ff7551',
    activity: 'Ring the bell',
    kind: 'striker',
  },
  {
    name: 'Echo Chimes',
    art: 'chimes',
    x: 47.45,
    z: 9.5,
    yaw: -Math.PI / 2,
    color: '#7fffe5',
    activity: 'Play a melody',
    kind: 'chimes',
  },
  {
    name: 'Wish Fountain',
    art: 'wishes',
    x: 71,
    z: 101.6,
    yaw: Math.PI,
    color: '#ffe17c',
    activity: 'Toss a coin',
    kind: 'wishes',
  },
]
export const guideGames = [...playStops, arcade]
const teal = finish(0x057980),
  navy = finish(0x10273a),
  oak = finish(0x9c4825)
const lit = (color) => new T.MeshBasicMaterial({ color })
const digits = (g, x, y, z, w, h) => {
  const mat = label(768, 144, () => {})
  mesh(g, new T.PlaneGeometry(w, h), mat, x, y, z)
  let previous = ''
  return (str, color = '#ffdf70') => {
    if (previous === str + color) return
    previous = str + color
    mat.write((c, w, h) => {
      c.fillStyle = '#081628'
      c.fillRect(0, 0, w, h)
      c.strokeStyle = color
      c.lineWidth = 6
      c.strokeRect(6, 6, w - 12, h - 12)
      c.textAlign = 'center'
      c.fillStyle = color
      c.font = '900 86px Arial'
      c.fillText(str, w / 2, 103, w - 42)
    })
  }
}
function marquee(g, s, z) {
  const body = group(g)
  const m = s.kind === 'striker' ? ruby : teal
  box(body, iron, 0, 0.085, -1.18, 3.22, 0.055, 3.12)
  for (const dir of [-1, 1]) {
    const x = dir * 1.32
    drum(body, navy, x, 1.31, z, 0.071, 2.62, 0.132)
    for (let j = 0; j < 7; j++) drum(body, j % 2 ? m : ivory, x, 0.32 + j * 0.296, z, 0.13, 0.296, 0.13)
    oval(body, bulb, x, 2.66, z, 0.117)
  }
  box(body, m, 0, 2.37, z, 2.85, 0.61, 0.26)
  box(body, gold, 0, 2.36, z + 0.08, 2.71, 0.52, 0.147)
  for (const y of [2.083, 2.65])
    for (let i = -10; i <= 10; i++) oval(body, bulb, i * 0.13, y, z + 0.17, 0.031)
  digits(body, 0, 2.37, z + 0.16, 2.54, 0.452)(s.name.toUpperCase(), s.color)
  weld(body)
}

function highStriker(g, fx, pulse, notice) {
  const body = group(g)
  marquee(g, playStops[0], -1.98)
  box(body, navy, 0, 2.6, -2.42, 0.68, 5, 0.21)
  for (const side of [-1, 1]) {
    rod(body, gold, [side * 0.33, 0.14, -2.29], [side * 0.33, 5.13, -2.29], 0.057)
    rod(body, iron, [side * 1.28, 0.15, -2.15], [side * 0.28, 3.9, -2.36], 0.053)
  }
  for (let i = 0; i < 21; i++) box(body, ivory, 0, 0.64 + i * 0.199, -2.3, i % 5 ? 0.25 : 0.54, 0.035, 0.039)
  drum(body, gold, 0, 5.14, -2.33, 0.17, 0.47, 0.49)
  hoop(body, gold, 0, 4.91, -2.33, 0.478, 0.049)
  oval(body, ruby, 0, 4.89, -2.33, 0.123)
  box(body, ruby, 0, 0.37, -1.25, 1.21, 0.52, 1.31)
  box(body, iron, 0, 0.67, -1.25, 1.3, 0.09, 1.38)
  drum(body, gold, 0, 0.799, -0.916, 0.295, 0.21, 0.334)
  hoop(body, bulb, 0, 0.901, -0.916, 0.292, 0.023)
  box(body, navy, 0, 1.39, -1.82, 1.41, 1.25, 0.23)
  for (const s of [-1, 1]) box(body, gold, s * 0.737, 1.39, -1.82, 0.082, 1.28, 0.28)
  const bands = [lit(0xda4930), lit(0xffb638), lit(0x4fffa9)]
  for (let i = 0; i < 16; i++)
    box(body, bands[i >= 13 ? 2 : i >= 8 ? 1 : 0], 0, 1.127 + i * 0.036, -1.696, 0.61, 0.025, 0.015)
  // Merge the fixed cabinet without rebuilding any geometry when it scores.
  weld(body)
  const pad = group(g)
  drum(pad, ruby, 0, 0.961, -0.916, 0.276, 0.119)
  drum(pad, lit(0xff4930), 0, 1.024, -0.916, 0.212, 0.012)
  const slider = box(g, bulb, 0, 1.13, -1.676, 0.84, 0.042, 0.035)
  const puck = drum(g, lit(0xffc029), 0, 0.73, -2.14, 0.23, 0.17)
  const read = digits(g, 0, 1.84, -1.689, 1.27, 0.258)
  const hammer = group(null)
  rod(hammer, oak, [0, 0, 0.09], [0, 0, -0.41], 0.024)
  for (let j = -1; j <= 5; j++)
    rod(hammer, j % 2 ? iron : ruby, [0, 0, j * 0.025 - 0.07], [0, 0, j * 0.025 - 0.045], 0.029)
  rod(hammer, iron, [-0.12, 0, -0.4], [0.12, 0, -0.4], 0.088, 0.088, 16)
  for (const dir of [-1, 1]) rod(hammer, gold, [dir * 0.066, 0, -0.4], [dir * 0.092, 0, -0.4], 0.09, 0.09, 16)
  weld(hammer)
  const inverse = new T.Matrix4()
  g.updateWorldMatrix(true, false)
  inverse.copy(g.matrixWorld).invert()
  const tip = V(),
    previous = V()
  const gripRotation = new T.Quaternion()
  let hand = null,
    side = null,
    armed = false,
    last = -5,
    charge = 0,
    score = 0,
    best = 0,
    physical = false,
    swings = 0,
    ready = false
  try {
    best = Number(localStorage.getItem('coasterland.striker')) || 0
  } catch {}
  function reset() {
    hammer.removeFromParent()
    hand = null
    armed = ready = false
    side = null
    last = -5
    read('PICK UP MALLET')
  }
  reset()
  function hit(t, power, manual) {
    if (!armed || t - last < 1.16) return
    last = t
    swings++
    physical = manual
    score = Math.min(100, Math.round(power * 100))
    ready = false
    if (score > best) {
      best = score
      try {
        localStorage.setItem('coasterland.striker', String(best))
      } catch {}
    }
    fx('mallet', 0, 0.45 + score / 140)
    pulse(0.29 + score * 0.005, 89, side)
    read(score + '   /   100', score >= 90 ? '#6affba' : '#ffdb86')
  }
  let rang = false
  function press(t, h) {
    if (!armed) {
      armed = true
      side = h?.side
      charge = 0
      if (h) {
        hand = h
        h.grip.add(hammer)
      }
      fx('latch')
      notice(h ? 'Tap the red pad or trigger on green' : 'Strike when the bar reaches green')
      return
    }
    hit(t, charge, false)
  }
  function tick(t, dt, active) {
    const age = t - last
    if (!active && armed) reset()
    if (!armed) {
      slider.position.y = 1.13
      pad.position.y = 0
      puck.position.y = 0.73
      return
    }
    if (age < 0.4) rang = false
    if (!rang && age >= 0.4 && age < 1.16 && score >= 90) {
      rang = true
      fx('bell')
      pulse(0.41, 120, side)
      notice('Bell ringer!   ★   ' + score + ' / 100')
    }
    charge = 0.5 - 0.5 * Math.cos(t * 4.04)
    if (age > 1.16) read('BEST   ' + best + '    •    STRIKE')
    slider.position.y = 1.124 + 0.55 * (age < 1.16 ? score / 100 : charge)
    puck.position.y = 0.73 + Math.min(1, score / 90) * 4.04 * Math.max(0, 1 - ((age - 0.4) / 0.4) ** 2)
    pad.position.y = -0.09 * Math.max(0, 1 - age * 6)
    if (hand?.grip.visible && hand.c.visible && dt > 0) {
      // Keep the handle in the palm, but follow the calibrated pointing
      // axis. Grip angles vary between controller models.
      gripRotation.copy(hand.grip.quaternion).invert()
      hammer.quaternion.multiplyQuaternions(gripRotation, hand.c.quaternion)
      hammer.updateWorldMatrix(true, false)
      tip.set(0, 0, -0.4).applyMatrix4(hammer.matrixWorld).applyMatrix4(inverse)
      if (tip.y > 1.22) ready = true
      // Sweep across the pad between poses to catch short, quick taps.
      if (ready && age > 1.16 && previous.y > 1.111 && tip.y <= 1.111) {
        const speed = (previous.y - tip.y) / dt
        const u = (previous.y - 1.111) / (previous.y - tip.y)
        if (
          Math.hypot(previous.x + (tip.x - previous.x) * u, previous.z + (tip.z - previous.z) * u + 0.916) <
          0.375
        )
          hit(t, 0.48 + Math.min(0.52, speed * 0.39), true)
      }
      previous.copy(tip)
    }
  }
  return {
    tick,
    press,
    reset,
    action: () => (armed ? 'Strike on green' : 'Pick up mallet'),
    state: () => ({ armed, score, best, swings, physical, charge, side, tip: hand ? tip.toArray() : null }),
  }
}

function chimes(g, fx, pulse, notice) {
  marquee(g, playStops[1], -1.24)
  const body = group(g),
    bars = [],
    glow = [],
    last = Array(5).fill(-10)
  const colors = [0xff4764, 0xff9c28, 0xffdc34, 0x37ebb1, 0x45baff]
  box(body, teal, 0, 0.52, -1.075, 2, 0.84, 0.77)
  for (const y of [0.2, 0.86]) box(body, gold, 0, y, -1.075, 2.028, 0.052, 0.793)
  box(body, navy, 0, 0.97, -1.075, 2.12, 0.095, 0.898)
  box(body, navy, 0, 1.53, -1.252, 1.98, 1.13, 0.14)
  const read = digits(g, 0, 1.88, -1.17, 1.68, 0.289)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.265
    const bar = group(g, x, 1.305, -0.78)
    bars.push(bar)
    const light = lit(colors[i])
    glow.push(light)
    const h = 0.54 - i * 0.039
    rod(bar, chrome, [0, -h / 2, 0], [0, h / 2, 0], 0.047, 0.047, 14)
    for (const y of [-h / 2, h / 2]) drum(bar, gold, 0, y, 0, 0.079, 0.065)
    oval(bar, light, 0, 0, 0.036, 0.103, 0.102, 0.078)
    rod(body, gold, [x, 1.68, -0.78], [x, 1.32, -0.78], 0.009)
    box(body, light, x, 1.63, -1.162, 0.2, 0.053, 0.04)
  }
  box(body, gold, 0, 1.69, -0.78, 1.71, 0.05, 0.066)
  for (const s of [-1, 1]) rod(body, gold, [0.8 * s, 1.69, -0.78], [0.8 * s, 1, -0.78], 0.041)
  weld(body)
  const inv = new T.Matrix4(),
    v = V(),
    ray = new T.Ray()
  g.updateWorldMatrix(true, false)
  inv.copy(g.matrixWorld).invert()
  const palms = new Map()
  let pattern = [],
    next = 0,
    demo = 0,
    when = 0,
    wins = 0,
    notes = 0,
    lastNote = -1
  function reset() {
    pattern = []
    next = demo = 0
    palms.clear()
    read('FREE PLAY  •  TRY ECHO', '#74ffe3')
  }
  reset()
  function sound(i, t, side) {
    notes++
    lastNote = i
    last[i] = t
    fx('gardenNote', (i - 2) * 0.29, i)
    if (side) pulse(0.21, 46, side)
  }
  function start(t) {
    pattern = Array.from({ length: Math.min(6, 3 + wins) }, () => Math.floor(Math.random() * 5))
    demo = next = 0
    when = t + 0.41
    read('LISTEN   •   ' + pattern.length + ' NOTES')
  }
  function play(i, t, side) {
    if (when || t - last[i] < 0.14) return
    sound(i, t, side)
    if (!pattern.length) return
    if (i !== pattern[next]) {
      demo = next = 0
      when = t + 0.8
      read('LISTEN AGAIN', '#ffa489')
    } else if (++next === pattern.length) {
      wins++
      fx('prize')
      notice('Echo matched!   ★   ' + pattern.length + ' notes')
      reset()
      read('★  PERFECT  ★')
    } else read('YOUR TURN   ' + next + ' / ' + pattern.length)
  }
  function aim(worldRay) {
    ray.copy(worldRay).applyMatrix4(inv)
    if (ray.direction.z >= -0.01) return -1
    const d = (-0.744 - ray.origin.z) / ray.direction.z
    if (d < 0 || d > 3.5) return -1
    ray.at(d, v)
    const i = Math.round(v.x / 0.265) + 2
    if (i < 0 || i > 4 || Math.abs(v.y - 1.305) > 0.31) return -1
    return i
  }
  function press(t, h, ray) {
    const i = ray ? aim(ray) : -1
    if (i >= 0) play(i, t, h?.side)
    else start(t)
  }
  function tick(t, dt, active, hands) {
    if (!active && (pattern.length || when || palms.size)) {
      when = 0
      reset()
    }
    if (active && when && t >= when) {
      if (demo < pattern.length) {
        sound(pattern[demo++], t)
        when = t + 0.59
      } else {
        when = 0
        read('YOUR TURN  0 / ' + pattern.length)
      }
    }
    for (let i = 0; i < 5; i++) {
      const age = t - last[i]
      const power = age < 0 ? 0 : Math.max(0, 1 - age / 0.39)
      bars[i].rotation.x = power * 0.52 * Math.sin(age * 13)
      glow[i].color.setHex(colors[i]).lerp(white, power)
      glow[i].color.multiplyScalar(0.62 + power * 1.8)
    }
    if (active)
      for (const h of hands) {
        if (!h.grip.visible) {
          palms.delete(h)
          continue
        }
        h.grip.updateWorldMatrix(true, false)
        v.set(0, 0, -0.123).applyMatrix4(h.grip.matrixWorld).applyMatrix4(inv)
        const i = Math.round(v.x / 0.265) + 2
        const key = i >= 0 && i < 5 && Math.abs(v.y - 1.305) < 0.26 && Math.abs(v.z + 0.74) < 0.169 ? i : -1
        if (key >= 0 && palms.has(h) && palms.get(h) !== key) play(key, t, h.side)
        palms.set(h, key)
      }
  }
  const white = new T.Color(0xffffff)
  return {
    tick,
    press,
    reset() {
      when = 0
      reset()
    },
    aim,
    play,
    action: () => (pattern.length ? 'Hear it again' : 'Start echo game'),
    state: () => ({ pattern, next, listening: !!when, wins, notes, lastNote }),
  }
}

function wishFountain(root, fx, pulse, notice) {
  const rings = [],
    colors = [0x5ef9ff, 0xffbd37, 0xff5e9a]
  for (let i = 0; i < 3; i++) {
    const g = group(root, 71 + (i - 1) * 2.42, 1.136, i === 1 ? 106.71 : 107.98)
    const glow = lit(colors[i])
    hoop(g, gold, 0, 0, 0, 0.57, 0.067)
    hoop(g, glow, 0, -0.05, 0, 0.541, 0.042)
    for (let k = 0; k < 8; k++) {
      const a = (tau * k) / 8
      oval(g, glow, Math.sin(a) * 0.596, -0.05, Math.cos(a) * 0.596, 0.066)
    }
    weld(g)
    rings.push({ g, glow, done: false })
  }
  const coin = group(root)
  drum(coin, gold, 0, 0, 0, 0.086, 0.023)
  for (const s of [-1, 1]) drum(coin, bulb, 0, 0.013 * s, 0, 0.055, 0.002)
  weld(coin)
  // The glints follow the same parabola as each continuous stream.
  const curve = new T.CatmullRomCurve3(
    Array.from({ length: 17 }, (_, i) => V(4.39 - (i * 1.74) / 16, (i * (16 - i)) / 64, 0)),
  )
  const streams = new T.InstancedMesh(
    new T.TubeGeometry(curve, 28, 0.04, 6),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.66, depthWrite: false }),
    16,
  )
  streams.frustumCulled = false
  root.add(streams)
  const water = new T.InstancedMesh(new T.SphereGeometry(0.046, 6, 4), new T.MeshBasicMaterial(), 16 * 19)
  water.frustumCulled = false
  root.add(water)
  const m = new T.Matrix4(),
    color = new T.Color()
  const white = new T.Color(0xffffff)
  for (let j = 0; j < water.count; j++) {
    color.setHex(colors[Math.floor(j / 19) % 3])
    if (j % 19 === 0) streams.setColorAt(j / 19, color)
    water.setColorAt(j, color.lerp(white, 0.56))
  }
  const splash = hoop(root, lit(0xc0fcff), 0, 1, 0, 1, 0.022)
  const from = V(),
    end = V(),
    cursor = V()
  let flight = -1,
    landed = -10,
    goal = -1,
    wins = 0,
    throws = 0,
    show = -30,
    side
  function reset() {
    coin.visible = water.visible = streams.visible = splash.visible = false
    flight = -1
    show = landed = -30
    if (rings.every((r) => r.done)) for (const r of rings) r.done = false
  }
  reset()
  function aim(ray) {
    let pick = -1,
      dist = 0.77
    for (const [i, r] of rings.entries()) {
      const p = r.g.position
      const delta = ray.distanceToPoint(p)
      if (delta < dist && p.distanceTo(ray.origin) < 13) {
        pick = i
        dist = delta
      }
    }
    return pick
  }
  function press(t, h, ray) {
    if (flight >= 0 || t - show < 7) return
    const i = ray ? aim(ray) : rings.findIndex((r) => !r.done)
    if (i < 0) {
      notice('Aim at a glowing ring on the water')
      return
    }
    if (rings[i].done) {
      notice('Try one of the colored rings')
      return
    }
    goal = i
    side = h?.side
    if (h) from.copy(ray.origin)
    else from.copy(player).add(cursor.set(0.17, 1.3, 0.27))
    end.copy(rings[i].g.position)
    flight = t
    throws++
    pulse(0.16, 41, side)
    fx('throw')
  }
  let player
  function tick(t, dt, active, hands, pos) {
    player = pos
    for (const [i, r] of rings.entries()) {
      r.g.position.y = r.done ? 1.13 : 1.69 + 0.052 * Math.sin(3 * t + i)
      r.g.rotation.x = r.done ? 0 : 1.19 + 0.075 * Math.cos(3 * t + i)
      r.glow.color.setHex(r.done ? 0x3e7168 : colors[i])
    }
    if (flight >= 0) {
      const u = Math.min(1, (t - flight) / 0.9)
      coin.visible = true
      coin.position.lerpVectors(from, end, u)
      coin.position.y += 4.905 * 0.9 * 0.9 * u * (1 - u)
      coin.rotation.set(19 * u, 11 * u, 4 * u)
      if (u >= 1) {
        flight = -1
        coin.visible = false
        landed = t
        rings[goal].done = true
        splash.position.copy(end)
        splash.position.y = 1.07
        fx('water', (goal - 1) * 0.42)
        pulse(0.27, 64, side)
        const hit = rings.filter((r) => r.done).length
        if (hit === 3) {
          show = t
          wins++
          fx('prize')
          notice('Wish granted!  ★  Fountain show')
        } else {
          fx('score')
          notice('Wish coins   ' + hit + ' / 3')
        }
      }
    }
    const age = t - landed
    splash.visible = age >= 0 && age < 0.56
    if (splash.visible) splash.scale.setScalar(0.18 + age * 1.63)
    const time = t - show
    streams.visible = water.visible = time >= 0 && time < 7
    if (water.visible) {
      const height = Math.min(1, time * 1.6, (7 - time) * 1.3)
      for (let i = 0; i < 16; i++) {
        const a = (i * tau) / 16
        const h = height * (4.1 + 2.4 * Math.sin(3.79 * time + i * 0.784))
        m.makeRotationY(-a)
          .scale(cursor.set(1, Math.max(0.02, h), 1))
          .setPosition(71, 1.14, 110)
        streams.setMatrixAt(i, m)
        for (let j = 0; j < 19; j++) {
          const u = (j / 19 + time * 0.66) % 1
          const r = 4.39 - 1.74 * u
          m.makeScale(0.87, 1.16 + 0.83 * Math.abs(1 - 2 * u), 0.87)
          m.setPosition(71 + r * Math.cos(a), 1.14 + 4 * u * (1 - u) * h, 110 + r * Math.sin(a))
          water.setMatrixAt(i * 19 + j, m)
        }
      }
      water.instanceMatrix.needsUpdate = true
      streams.instanceMatrix.needsUpdate = true
    } else if (time >= 7 && rings.every((r) => r.done)) for (const r of rings) r.done = false
  }
  return {
    tick,
    press,
    reset,
    aim,
    range: (ray, i) => ray.origin.distanceTo(rings[i].g.position),
    action: () => (water.visible ? 'Wish granted!' : 'Toss a coin'),
    state: () => ({
      wins,
      throws,
      show: water.visible,
      hit: rings.map((r) => r.done),
      inFlight: flight >= 0,
    }),
  }
}

export function boardwalk(parent, fx, pulse, notice) {
  const root = group(parent),
    groups = [],
    games = []
  root.visible = false
  let active
  function init() {
    for (const [i, stop] of playStops.entries()) {
      const g = group(root)
      if (i !== 2) {
        g.position.set(stop.x, 0, stop.z)
        g.rotation.y = stop.yaw
      }
      groups.push(g)
      games.push([highStriker, chimes, wishFountain][i](g, fx, pulse, notice))
    }
  }
  function near(pos) {
    return playStops.find((s) => Math.hypot(pos.x - s.x, pos.z - s.z) < (s.kind === 'wishes' ? 3.3 : 1.82))
  }
  const hints = [
    'Trigger for mallet  •  Tap pad or time the green',
    'Touch the chimes  •  Trigger the sign to play Echo',
    'Aim at each floating ring  •  Trigger to toss',
  ]
  function index(s) {
    return playStops.indexOf(s)
  }
  return {
    enable(value) {
      if (value && !games.length) init()
      root.visible = value
      active = null
      for (const game of games) game.reset()
    },
    clear(x, z) {
      for (let i = 0; i < 2; i++) {
        const s = playStops[i]
        const forward = (i === 0 ? -1 : 1) * (x - s.x)
        if (forward > 0.37 && forward < 2.94 && Math.abs(z - s.z) < 1.59) return false
      }
      return true
    },
    near,
    disconnected(side) {
      if (games[0]?.state().side === side) games[0].reset()
    },
    hint: (s) => hints[index(s)],
    action: (s) => games[index(s)].action(),
    press(s, t, h, ray) {
      games[index(s)].press(t, h, ray)
    },
    note(i, t) {
      if (active === playStops[1]) games[1].play(i, t)
    },
    tick(pos, t, dt, hands) {
      active = near(pos)
      for (const [i, s] of playStops.entries()) {
        const visible = (s.x - pos.x) ** 2 + (s.z - pos.z) ** 2 < 58 ** 2
        if (visible || groups[i].visible) games[i].tick(t, dt, active === s, hands, pos)
        groups[i].visible = visible
      }
    },
    pointer(ray) {
      const k = index(active)
      if (k === 1 || k === 2) {
        const target = games[k].aim(ray)
        if (target >= 0)
          return {
            id: k * 10 + target,
            range:
              k === 1
                ? Math.max(0.02, (48.11 - ray.origin.x) / ray.direction.x)
                : games[k].range(ray, target),
          }
      }
    },
    state: () => games.map((g) => g.state()),
  }
}

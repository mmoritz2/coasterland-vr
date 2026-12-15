import * as T from './assets/three.module.min.js'

const { clamp, lerp, smootherstep: ease } = T.MathUtils
const v = (...a) => new T.Vector3(...a),
  tau = Math.PI * 2
export const stormCards = [
  {
    key: 'rift',
    name: 'Rift',
    sub: 'Choose your dive',
    drop: 2400,
    length: 66,
    rail: true,
    tint: 0xff512d,
    theme: 'gold',
    mode: 'Forked dive',
  },
  {
    key: 'howl',
    name: 'Howl',
    sub: 'Reverse shuttle',
    drop: 1100,
    length: 72,
    rail: true,
    tint: 0x4addff,
    theme: 'night',
    mode: 'Reverse shuttle',
  },
  {
    key: 'blackout',
    name: 'Blackout',
    sub: 'Release the cage',
    drop: 900,
    length: 48,
    tint: 0xffb02e,
    theme: 'gold',
    mode: 'Haunted tower',
  },
  {
    key: 'kraken',
    name: 'Kraken',
    sub: 'Power the swing',
    drop: 396,
    length: 60,
    tint: 0x33f9c7,
    theme: 'night',
    mode: 'Giant pendulum',
  },
].map((c) => ({ ...c, kind: 'storm' }))

// Hermite travel law with a speed at either end. Stalls, launches and
// reversals travel the same physical rails and can be sampled in either direction.
function distance(t, keys) {
  for (let i = 1; i < keys.length; i++) {
    const [a, x, m = 0] = keys[i - 1],
      [b, y, n = 0] = keys[i]
    if (t > b) continue
    const u = clamp((t - a) / (b - a), 0, 1)
    return lerp(x, y, u * u * (3 - 2 * u)) + u * (u - 1) * (b - a) * ((u - 1) * m + u * n)
  }
  return keys.at(-1)[1]
}
export function stormTrack(rift, side = 1) {
  // Start on the lip, pitch into a near-vertical drop and pull out
  // gradually. The two Rift exits are separated by a basalt ridge.
  const h = rift ? 2416 : 1116,
    span = rift ? 1070 : 710
  const points = [],
    arc = []
  let length = 0
  function add(p) {
    if (points.length) length += p.distanceTo(points.at(-1))
    points.push(p)
    arc.push(length)
  }
  function bez(a, b, c, d, n) {
    const curve = new T.CubicBezierCurve3(v(...a), v(...b), v(...c), v(...d))
    for (let j = points.length ? 1 : 0; j <= n; j++) add(curve.getPoint(j / n))
  }
  bez([0, h + 27, 103], [0, h + 27, 42], [0, h + 27, 5], [0, h, 0], 90)
  const lip = length
  bez([0, h, 0], [0, h - 120, -22], [0, h - 194, -32], [0, h - 270, -44], 80)
  const split = length
  const shift = rift ? side * 195 : 0
  bez([0, h - 270, -44], [0, h - 520, -84], [shift, 16, -span * 0.37], [shift, 16, -span], 610)
  const valley = length
  const radius = rift ? 181 : 116
  // Separate the entry and exit laterally so there is no rail crossing.
  function loop(x, z, r, up) {
    for (let i = 1; i <= 430; i++) {
      const u = i / 430
      add(
        v(x + up * 49 * ease(u, 0, 1), 16 + r * (1 - Math.cos(tau * u)), z - r * Math.sin(tau * u) - 22 * u),
      )
    }
  }
  loop(shift, -span, radius, 1)
  const apexExit = length
  let x = shift + 49,
    z = -span - 22
  bez([x, 16, z], [x, 16, z - 220], [x + 96, 224, z - 396], [x + 96, 224, z - 608], 230)
  bez([x + 96, 224, z - 608], [x + 96, 224, z - 809], [x + 12, 16, z - 956], [x + 12, 16, z - 1190], 230)
  const second = length
  x += 12
  z -= 1190
  if (!rift) {
    loop(x, z, 85, -1)
    x -= 49
    z -= 22
  }
  const exit = length
  bez(
    [x, 16, z],
    [x, 16, z - 390],
    [x - 137, rift ? 84 : 16, z - 585],
    [x - 137, rift ? 84 : 394, z - 820],
    300,
  )
  function center(d) {
    d = clamp(d, 0, length)
    let lo = 0,
      hi = arc.length - 1
    while (hi - lo > 1) {
      const i = (hi + lo) >> 1
      if (arc[i] < d) lo = i
      else hi = i
    }
    return points[lo].clone().lerp(points[hi], (d - arc[lo]) / (arc[hi] - arc[lo]))
  }
  function frame(d, comfort = false) {
    const p = center(d)
    const f = center(d + 3)
      .sub(center(d - 3))
      .normalize()
    const x = v(1, 0, 0).addScaledVector(f, -f.x).normalize()
    const up = v().crossVectors(x, f)
    const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(x, up, f.negate()))
    const bank = -0.54 * Math.sin(tau * clamp((d - apexExit) / (second - apexExit), 0, 1))
    const roll = rift && side === 1 ? tau * ease(d, split + 460, valley - 330) : 0
    q.multiply(new T.Quaternion().setFromAxisAngle(v(0, 0, 1), comfort ? bank * 0.26 : bank + roll))
    return { p, q }
  }
  function travel(t, charge) {
    if (rift)
      return distance(t, [
        [0, 0],
        [4, lip * 0.74, 22],
        [7, lip],
        [12, lip],
        [26, lip + 1020, 144],
        [37, valley, 157],
        [46, apexExit, 117],
        [52, (apexExit + second) / 2, 96],
        [58, second, 135],
        [66, length],
      ])
    // 8 alternating pulls unlock the full height of the shuttle spike.
    const top = lip + 245 * (1 - charge / 8)
    return distance(t, [
      [0, valley],
      [6, valley],
      [11, valley - 480, -162],
      [21, top],
      [25, top],
      [40, valley, 137],
      [47, apexExit, 95],
      [53, (second + apexExit) / 2, 100],
      [59, second, 124],
      [64, exit, 110],
      [72, length],
    ])
  }
  return { frame, travel, length, lip, split, valley, apexExit, second, exit }
}

export function tower(t) {
  // A false release, a winch recovery and a long free fall into the brakes.
  return distance(t, [
    [0, 12],
    [4, 330, 162],
    [10, 912],
    [12, 912],
    [13.5, 836, -78],
    [14.1, 814],
    [17, 912],
    [24, 912],
    [34, 422, -98],
    [37, 105, -105],
    [38.7, 12],
    [41, 124],
    [44, 12],
    [45, 32],
    [47, 12],
  ])
}
export function arm(t, boost) {
  // Interpolate amplitudes only between the bottom and the next apex.
  // Loading a new boost at the crossing never changes the current position.
  const cycle = Math.min(5, Math.floor(t / 10))
  const height =
    [0.92, 1.63, 2.08, 2.46, 2.82, 1.43][cycle] + (boost[cycle] ? 0.4 * ease(t - boost[cycle], 0, 1.8) : 0)
  const u = (t - cycle * 10) / 10
  const last = cycle ? [0.92, 1.63, 2.08, 2.46, 2.82][cycle - 1] + (boost[cycle - 1] ? 0.4 : 0) : 0
  const amp = lerp(last, height, ease(u, 0, 0.39)) * (1 - ease(t, 58, 60))
  return Math.sin((Math.PI * t) / 10) * amp
}
export function stormPose(key, track, t, control, comfort) {
  if (track) {
    const d = track.travel(t, control.charge)
    const { p, q } = track.frame(d, comfort)
    return { p, q, d }
  }
  if (key === 'blackout') {
    const tilt =
      -(0.79 * ease(t, 8, 10) - 0.79 * ease(t, 12, 14) + 1.16 * ease(t, 15, 18) - 1.16 * ease(t, 34, 38)) *
      (comfort ? 0.69 : 1)
    return { p: v(0, tower(t), 0), q: new T.Quaternion().setFromEuler(new T.Euler(tilt, 0, 0)) }
  }
  const angle = arm(t, control.swing)
  const a = comfort ? -0.94 * ease(Math.abs(angle), 0.3, 2.6) : angle
  const spin = comfort ? 0 : tau * (ease(t, 21, 29) - ease(t, 41, 49))
  return {
    angle,
    p: v(0, 207 - 198 * Math.cos(angle), -198 * Math.sin(angle)),
    q: new T.Quaternion().setFromEuler(new T.Euler(a, 0, spin, 'XYZ')),
  }
}

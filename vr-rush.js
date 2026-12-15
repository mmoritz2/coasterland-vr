import * as T from './assets/three.module.min.js'
import { label, mesh } from './models.js'

// Stereo depth cues in the air beside the train. Short translucent wisps move in car
// space, never on a screen plane. Crossing the rider fades them before they reach the eye.
function slipstream(rig) {
  const count = 64
  const geometry = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(12 * count), 3).setUsage(T.DynamicDrawUsage)
  const colors = new T.BufferAttribute(new Float32Array(16 * count), 4).setUsage(T.DynamicDrawUsage)
  const indices = []
  const paths = Array.from({ length: count }, (_, i) => {
    const j = i * 4
    indices.push(j, j + 1, j + 2, j, j + 2, j + 3)
    return {
      x: (i % 2 ? 1 : -1) * (1.35 + ((i * 41) % 53) / 19),
      y: ((i * 17) % 61) / 10 - 2.6,
      z: i / count,
      rate: 0.79 + (i % 7) * 0.053,
    }
  })
  geometry.setIndex(indices)
  geometry.setAttribute('position', positions)
  geometry.setAttribute('color', colors)
  const air = mesh(
    rig,
    geometry,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexColors: true,
      forceSinglePass: true,
    }),
  )
  air.frustumCulled = false
  air.visible = false
  return (dt, speed, reverse, comfort, spray) => {
    const power = T.MathUtils.smoothstep(speed, 19, 68)
    air.visible = power > 0
    if (!air.visible) return
    const length = 0.46 + power * 1.6
    const alpha = power * (comfort ? 0.29 : 0.54)
    for (let i = 0; i < count; i++) {
      const path = paths[i]
      path.z = (path.z + ((reverse ? -1 : 1) * Math.min(speed, 88) * path.rate * dt) / 22 + 1) % 1
      const u = path.z,
        x = path.x,
        y = path.y,
        z = -22 + u * 22
      const a = alpha * T.MathUtils.smoothstep(u, 0.18, 0.63) * (1 - T.MathUtils.smoothstep(u, 0.88, 1))
      const j = i * 4
      positions.setXYZ(j, x, y, z - length)
      positions.setXYZ(j + 1, x, y + 0.013, z)
      positions.setXYZ(j + 2, x, y, z + length * 0.28)
      positions.setXYZ(j + 3, x, y - 0.013, z)
      for (let k = 0; k < 4; k++) colors.setXYZW(j + k, spray ? 0.75 : 0.51, 0.88, 1, k % 2 ? a : 0)
    }
    positions.needsUpdate = colors.needsUpdate = true
  }
}

const thresholds = [2, 5, 10]
const levels = ['HANDS UP', 'BRONZE', 'SILVER', 'GOLD']
const inks = ['#79fdec', '#ffa46c', '#d5e7ff', '#ffda60']

// Time in the simulation keeps the challenge consistent at all three playback speeds.
export function createRush(rig, fx, pulse) {
  const wind = slipstream(rig)
  const material = label(768, 124, () => {})
  material.transparent = true
  const board = mesh(rig, new T.PlaneGeometry(0.93, 0.15), material, 0, 0.36, -1.78)
  board.visible = false
  let key = '',
    best = 0,
    streak = 0,
    active = false,
    lost = 0,
    result = 0,
    last = '',
    level = 0,
    saved = 0,
    eligible = false
  function save() {
    if (best <= saved || !key) return
    saved = best
    try {
      localStorage.setItem(key, String(best))
    } catch {}
  }
  function reset(ride) {
    save()
    key = ride?.ref || ride?.motion ? 'coasterland.hands.' + (ride.ref?.key || ride.name) : ''
    streak = best = lost = result = level = 0
    active = board.visible = eligible = false
    last = ''
    wind(0, 0)
    if (key)
      try {
        best = Number(localStorage.getItem(key)) || 0
      } catch {}
    saved = best
  }
  function paint() {
    const seconds = (Math.floor(streak * 10) / 10).toFixed(1)
    const id = seconds + '-' + active + '-' + level
    if (id === last) return
    last = id
    const ink = inks[level]
    material.write((g, w, h) => {
      g.clearRect(0, 0, w, h)
      g.fillStyle = '#051426ef'
      g.beginPath()
      g.roundRect(0, 0, w, h, 24)
      g.fill()
      g.fillStyle = ink
      g.font = 'italic 54px Display, Impact, sans-serif'
      g.textBaseline = 'middle'
      g.fillText(levels[level], 26, 53, 220)
      g.font = '800 57px Inter, Arial'
      g.fillStyle = '#fff'
      g.textAlign = 'center'
      g.fillText(seconds + ' s', 384, 55, 190)
      g.textAlign = 'right'
      g.fillStyle = ink
      g.font = 'bold 37px Inter, Arial'
      g.fillText(
        !active && streak >= best ? 'NEW BEST' : 'BEST ' + (Math.floor(best * 10) / 10).toFixed(1),
        w - 26,
        54,
        218,
      )
      for (let j = 0; j < 10; j++) {
        const x = 26 + 72 * j
        g.fillStyle = '#30435c'
        g.fillRect(x, 94, 67, 10)
        g.fillStyle = ink
        g.fillRect(x, 94, 67 * T.MathUtils.clamp(streak - j, 0, 1), 10)
      }
    })
  }
  function update(a, dt, speed, lift, hands, enabled, comfort, notice) {
    const c = a.ref
    wind(
      dt,
      (c && !lift) || a.flight?.boost ? speed : a.storm ? Math.min(speed, 79) : 0,
      a.storm?.reverse || c?.backwards || c?.swing?.phase === 'reverse',
      comfort,
      c?.summit && c.phaseAt(c.idxAt(c.s)) === 'skim',
    )
    eligible = !!key && enabled && !lift && speed * 3.6 >= 50
    const up =
      eligible &&
      hands.some((h) => h.side === 'left' && h.raised) &&
      hands.some((h) => h.side === 'right' && h.raised)
    if (up) {
      if (!active) {
        streak = level = result = 0
        active = true
      }
      lost = 0
      streak += dt
      if (streak >= 0.4) best = Math.max(best, streak)
      if (level < thresholds.length && streak >= thresholds[level]) {
        level++
        fx(level === 3 ? 'prize' : 'score')
        pulse(0.22 + level * 0.09, 110)
        save()
      }
    } else if (active) {
      // Ignore very brief tracking gaps without adding any time for them.
      lost += dt
      if (lost > 0.17 || !eligible) {
        active = false
        result = streak >= 0.4 ? 2.3 : 0
        save()
      }
    } else result = Math.max(0, result - dt)
    board.visible = enabled && !notice && ((active && streak >= 0.4) || result > 0)
    if (board.visible) paint()
  }
  return {
    update,
    reset,
    save,
    state: () => ({
      eligible,
      active,
      seconds: +streak.toFixed(2),
      best: +best.toFixed(2),
      medal: level ? levels[level] : null,
      visible: board.visible,
    }),
  }
}

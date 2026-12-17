import * as T from './assets/three.module.min.js'
import {
  group,
  mesh,
  box,
  drum,
  rod,
  hoop,
  oval,
  weld,
  finish,
  label,
  gold,
  bulb,
  ivory,
  tau,
  V,
} from './models.js'

export const stop = {
  name: 'Star Arcade',
  art: 'arcade',
  kind: 'arcade',
  activity: 'Grab & throw',
  color: '#6affdc',
  x: 46.16,
  z: -65.42,
  yaw: -Math.PI / 2,
}
const navy = finish(0x132345),
  lagoon = finish(0x087b88),
  coral = finish(0xf24035),
  lemon = finish(0xffbc2b)
const neon = new T.MeshBasicMaterial({ color: 0x68ffe9 })
const sky = finish(0x16b2d5),
  plum = finish(0x6a45ae)
const pink = finish(0xf64d86),
  ink = finish(0x211932)
const lamp = new T.MeshBasicMaterial({ color: 0xffac3e })
export const rim = V(0, 2.21, -3.04),
  hoopRadius = 0.39,
  deck = 0.96
export const shelf = -0.91,
  rail = -3.69
function write(ctx, value, x, y, size, color = '#ffefcc', width = 2000) {
  ctx.font = 'italic 1000 ' + size + 'px Arial'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillStyle = color
  ctx.fillText(value, x, y, width)
}
function star(parent, mat, x, y, z, r) {
  const s = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      d = r * (i % 2 ? 0.47 : 1)
    s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * d, Math.cos(a) * d)
  }
  return mesh(parent, new T.ShapeGeometry(s), mat, x, y, z)
}
export function buildStand(root) {
  const frame = group(root)
  box(frame, navy, 0, 1.84, -3.8, 4.48, 3.65, 0.22)
  box(frame, lagoon, 0, 0.49, -2.16, 4.5, 0.95, 3.22)
  box(frame, navy, 0, 0.965, -2.13, 4.52, 0.04, 3.22)
  box(frame, gold, 0, 0.97, -0.51, 4.5, 0.05, 0.055)
  box(frame, neon, 0, 0.91, -0.51, 4.5, 0.016, 0.026)
  for (let x = -2; x <= 2; x += 0.5) {
    box(frame, coral, x, 0.46, -0.548, 0.25, 0.74, 0.04)
    box(frame, ivory, x + 0.125, 0.46, -0.527, 0.025, 0.74, 0.02)
  }
  for (const s of [-1, 1]) {
    box(frame, lagoon, s * 2.18, 1.88, -3.61, 0.18, 3.82, 0.22)
    box(frame, gold, s * 2.18, 1.88, -3.49, 0.075, 3.82, 0.065)
    for (let y = 1.16; y < 3.76; y += 0.19) oval(frame, bulb, s * 2.18, y, -3.44, 0.048)
    oval(frame, gold, s * 2.18, 3.83, -3.61, 0.143)
    box(frame, lagoon, s * 2.15, 1.08, -2.13, 0.18, 0.29, 3.22)
    box(frame, gold, s * 2.15, 1.24, -2.13, 0.19, 0.04, 3.22)
    box(frame, neon, s * 2.04, 1.1, -2.13, 0.02, 0.02, 3.22)
    for (let j = 0; j < 10; j++) {
      const a = (j - 4.5) * 0.17
      rod(
        frame,
        j % 2 ? lagoon : plum,
        [0, 1.98, -3.64],
        [s * 2.09, 2.04 + Math.tan(a) * 1.28, -3.64],
        0.116,
        0.008,
      )
    }
    star(frame, bulb, s * 1.64, 2.6, -3.5, 0.225)
    star(frame, neon, s * 1.31, 2.31, -3.49, 0.094)
    star(frame, lamp, s * 1.9, 2.22, -3.5, 0.075)
  }
  // Painted enamel backboard, a double rim and a knotted net.
  box(frame, ivory, 0, 2.485, -3.565, 1.89, 0.99, 0.08)
  box(frame, coral, 0, 2.485, -3.51, 1.81, 0.92, 0.03)
  box(frame, navy, 0, 2.485, -3.483, 1.75, 0.86, 0.03)
  box(frame, bulb, 0, 2.456, -3.456, 0.87, 0.53, 0.026)
  box(frame, lagoon, 0, 2.456, -3.437, 0.81, 0.47, 0.02)
  box(frame, coral, 0, 2.18, -3.41, 0.26, 0.09, 0.15)
  hoop(frame, coral, rim.x, rim.y, rim.z, hoopRadius, 0.033, 48)
  hoop(frame, lamp, 0, rim.y + 0.022, rim.z, hoopRadius, 0.009, 48)
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14
    for (const dir of [-1, 1]) {
      rod(
        frame,
        ivory,
        [0.38 * Math.cos(a), 2.19, rim.z + 0.38 * Math.sin(a)],
        [0.26 * Math.cos(a + dir * 0.8), 1.88, rim.z + 0.26 * Math.sin(a + dir * 0.8)],
        0.006,
      )
    }
  }
  hoop(frame, ivory, 0, 1.88, rim.z, 0.26, 0.007)
  const score = label(1536, 256, () => {})
  mesh(frame, new T.PlaneGeometry(4.14, 0.69), score, 0, 3.394, -3.42)
  const update = (points, best) => {
    score.write((c, w, h) => {
      c.fillStyle = '#061530'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#ffb335'
      c.fillRect(0, 0, w, 7)
      c.fillRect(0, 249, w, 7)
      write(c, 'STAR ARCADE', 768, 107, 143, '#ff6254', 900)
      write(c, 'STAR ARCADE', 768, 98, 143, '#fff3cd', 900)
      write(c, 'BASKET   +3      ★      LIGHT ALL THREE   +5', 768, 202, 38, '#64fdea', 933)
      for (const [x, title, n] of [
        [148, 'SCORE', points],
        [1388, 'BEST', best],
      ]) {
        write(c, title, x, 59, 41, '#74ffe1')
        write(c, String(n).padStart(2, '0'), x, 151, 105, '#ffca52', 250)
      }
    })
  }
  const strip = label(1536, 160, (c) => {
    c.fillStyle = '#0d2744'
    c.fillRect(0, 0, 1536, 160)
    write(c, 'WAVE', 160, 86, 65, '#72ffea')
    write(c, '★    HOLD TO GRAB     •     RELEASE TO THROW    ★', 768, 86, 54, '#fff3cf', 925)
    write(c, 'SPIN', 1376, 86, 65, '#ffce63')
  })
  mesh(frame, new T.PlaneGeometry(4.45, 0.44), strip, 0, 0.641, -0.484)
  box(frame, navy, 0, 0.996, shelf, 0.38, 0.043, 0.34)
  drum(frame, gold, 0, 1.048, shelf, 0.147, 0.057)
  drum(frame, coral, 0, 1.095, shelf, 0.117, 0.09, 0.136)
  const reset = label(384, 128, (c) => {
    c.fillStyle = '#a32023'
    c.fillRect(0, 0, 384, 128)
    write(c, 'RECALL', 192, 66, 80)
  })
  mesh(frame, new T.PlaneGeometry(0.33, 0.11), reset, 0, 1.041, shelf + 0.168)
  weld(frame)
  const targets = [-1.22, 0, 1.22].map((x) => {
    const pivot = group(root, x, 1.47, -2.48)
    drum(pivot, navy, 0, 0, 0, 0.282, 0.1, 0.282, 32).rotation.x = Math.PI / 2
    const ring = hoop(pivot, bulb, 0, 0, 0.052, 0.253, 0.015, 40)
    ring.rotation.x = 0
    const light = star(pivot, lamp.clone(), 0, 0, 0.064, 0.227)
    return { pivot, light, hit: false, angle: 0 }
  })
  return { targets, update, aimPoints: [rim, ...targets.map((t) => t.pivot.position)] }
}

export function buildToys(parent) {
  const toys = []
  function toy(name, kind, x, r, bounce, gravity = 9.81) {
    const node = group(parent)
    const home = V(x, deck + r + 0.028, shelf)
    node.position.copy(home)
    const plinth = group(parent, x, deck + 0.043, shelf)
    drum(plinth, navy, 0, 0, 0, 0.172, 0.054)
    hoop(plinth, neon, 0, 0.018, 0, 0.172, 0.007)
    weld(plinth)
    toys.push({ node, name, kind, r, home, bounce, gravity })
    return node
  }
  const basketball = toy('Basketball', 'ball', -0.391, 0.133, 0.72)
  mesh(basketball, new T.SphereGeometry(0.133, 36, 22), finish(0xfc6725))
  for (const a of [0, Math.PI / 2]) hoop(basketball, ink, 0, 0, 0, 0.133, 0.0036, 40).rotation.x = a
  for (const s of [-1, 1]) hoop(basketball, ink, s * 0.077, 0, 0, 0.109, 0.0036, 40).rotation.y = Math.PI / 2
  weld(basketball)
  const beach = toy('Beach ball', 'beach', 0.429, 0.184, 0.78, 6)
  for (const [i, mat] of [coral, ivory, sky, ivory, lemon, ivory].entries())
    mesh(beach, new T.SphereGeometry(0.184, 8, 21, (i * tau) / 6, tau / 6), mat)
  drum(beach, navy, 0, 0, 0, 0.035, 0.368)
  weld(beach)
  const comet = toy('Comet ball', 'comet', 0.958, 0.102, 0.86)
  mesh(comet, new T.SphereGeometry(0.102, 26, 18), plum)
  for (const x of [-0.74, 0.74]) hoop(comet, neon, 0, 0, 0, 0.101, 0.007, 40).rotation.x = x
  star(comet, bulb, 0, 0, 0.103, 0.053)
  weld(comet)
  const bear = toy('Honey bear', 'bear', -0.956, 0.173, 0.24)
  const fur = finish(0xbc632c),
    muzzle = finish(0xffd693)
  oval(bear, fur, 0, -0.027, 0, 0.099, 0.112, 0.078)
  oval(bear, muzzle, 0, -0.041, 0.04, 0.071, 0.075, 0.047)
  oval(bear, fur, 0, 0.105, 0, 0.119, 0.106, 0.098)
  oval(bear, muzzle, 0, 0.082, 0.083, 0.059, 0.042, 0.033)
  oval(bear, ink, 0, 0.096, 0.115, 0.023, 0.015, 0.01)
  for (const s of [-1, 1]) {
    oval(bear, fur, s * 0.093, 0.18, 0, 0.05, 0.05, 0.026)
    oval(bear, muzzle, s * 0.093, 0.18, 0.019, 0.032, 0.032, 0.016)
    oval(bear, ink, s * 0.046, 0.124, 0.087, 0.012)
    oval(bear, ivory, s * 0.046 + 0.003, 0.128, 0.097, 0.003)
    oval(bear, fur, s * 0.084, -0.113, 0.039, 0.054, 0.056, 0.072)
    oval(bear, muzzle, s * 0.084, -0.113, 0.103, 0.036, 0.036, 0.019)
    oval(bear, fur, s * 0.113, -0.029, 0, 0.04, 0.077, 0.046).rotation.z = s * 0.61
    oval(bear, coral, s * 0.029, 0.016, 0.086, 0.032, 0.02, 0.014).rotation.z = s * 0.24
  }
  oval(bear, lemon, 0, 0.016, 0.096, 0.014)
  weld(bear)
  const wand = toy('Bubble wand', 'wand', -1.561, 0.146, 0.14)
  drum(wand, lagoon, 0, -0.041, 0, 0.023, 0.219)
  for (const y of [-0.141, 0.049]) drum(wand, lemon, 0, y, 0, 0.03, 0.027)
  rod(wand, ivory, [0, 0.065, 0], [0, 0.149, 0], 0.009)
  hoop(wand, pink, 0, 0.265, 0, 0.122, 0.016, 36).rotation.x = 0
  hoop(wand, neon, 0, 0.265, 0.01, 0.124, 0.008, 36).rotation.x = 0
  weld(wand)
  const fan = toy('Pinwheel', 'fan', 1.561, 0.153, 0.18)
  drum(fan, pink, 0, 0.038, 0, 0.019, 0.38)
  for (const y of [-0.137, 0.052]) drum(fan, ivory, 0, y, 0, 0.025, 0.031)
  weld(fan)
  const spinner = group(fan, 0, 0.237, 0.042)
  for (const [i, m] of [coral, lemon, lagoon, plum, sky, pink].entries()) {
    const wing = group(spinner)
    wing.rotation.z = (i * tau) / 6
    oval(wing, m, 0.018, 0.089, 0, 0.056, 0.1, 0.017).rotation.set(0.135, -0.83, -0.35)
    oval(wing, ivory, -0.004, 0.04, 0.009, 0.026, 0.064, 0.011).rotation.z = 0.51
  }
  oval(spinner, gold, 0, 0, 0.022, 0.035)
  weld(spinner)
  return { toys, spinner }
}

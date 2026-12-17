import * as T from './assets/three.module.min.js'
import {
  tau,
  group,
  mesh,
  box,
  rod,
  drum,
  oval,
  hoop,
  pipe,
  bulb,
  ivory,
  finish,
  label,
  weld,
  photo,
} from './models.js'

const { PI, sin, cos } = Math
const navy = finish(0x12273b),
  oak = finish(0x924321),
  copper = finish(0xd5944a),
  stone = finish(0xccc1ad),
  dark = finish(0x332220),
  teal = finish(0x167077),
  foliage = finish(0x1f572c),
  leaf = finish(0x6c993b)
const panel = (g, m, x, y, z, w, h) => mesh(g, new T.PlaneGeometry(w, h), m, x, y, z)
const menu = [
  ['GELATO', 'HANDMADE   •   ITALIAN ICE CREAM', '#ad3956', 'Vanilla', 'Strawberry', 'Chocolate'],
  ['POPCORN', 'HOT   •   FRESHLY POPPED', '#b42a1d', 'Butter', 'Caramel', 'Kettle corn'],
  ['LEMONADE', 'FRESH SQUEEZED   •   ICE COLD', '#00665c', 'Classic', 'Pink lemon', 'Mint lime'],
]

export const shops = [
  [35.1, -14, PI / 2],
  [48.9, 1, -PI / 2],
  [35.1, 38, PI / 2],
]
for (const a of [0.47, 1.32, 2.18, 2.87, 4.49, 5.01])
  shops.push([55 + 26 * cos(a), 110 + 26 * sin(a), -PI / 2 - a])

function lettering(text, caption, color = '#153644') {
  return label(1024, 208, (c, w, h) => {
    c.fillStyle = color
    c.fillRect(0, 0, w, h)
    c.strokeStyle = '#ffcc78'
    c.lineWidth = 5
    c.strokeRect(8, 8, w - 16, h - 16)
    c.textAlign = 'center'
    c.fillStyle = '#ffda8b'
    c.font = 'bold 30px Arial'
    c.fillText(caption, w / 2, 49, w - 80)
    c.font = '900 142px Georgia'
    c.fillStyle = '#281524'
    c.fillText(text, w / 2, 181, w - 110)
    c.fillStyle = '#ffefcc'
    c.fillText(text, w / 2, 175, w - 110)
    for (const x of [38, w - 38]) {
      c.font = '38px Arial'
      c.fillText('✦', x, 136)
    }
  })
}
function kiosk(id, shelves) {
  const [name, subtitle, color, ...items] = menu[id]
  const g = group(),
    paint = finish(color)
  box(g, oak, 0, 0.18, 0, 5.28, 0.32, 3.12)
  box(g, navy, 0, 1.57, -1.4, 5.2, 3, 0.2)
  box(g, paint, 0, 0.59, 1.35, 5.2, 1.05, 0.34)
  box(g, ivory, 0, 1.22, 1.45, 5.46, 0.12, 0.68)
  box(g, copper, 0, 1.13, 1.45, 5.45, 0.06, 0.66)
  for (let i = -9; i <= 9; i++) box(g, oak, 0.266 * i, 0.64, 1.534, 0.021, 0.89, 0.032)
  for (let x of [-1, 1]) {
    box(g, paint, 2.49 * x, 1.52, -0.53, 0.18, 2.94, 1.92)
    box(g, ivory, 2.49 * x, 0.62, 0.91, 0.18, 1.12, 1.05)
    for (let z of [-1.4, 0.41, 1.37]) {
      box(g, oak, 2.5 * x, 1.6, z, 0.16, 3.06, 0.18)
      box(g, copper, 2.5 * x, 1.6, z, 0.176, 0.19, 0.19)
      box(g, copper, 2.5 * x, 2.38, z, 0.185, 0.13, 0.2)
    }
    box(g, ivory, 2.51 * x, 2.53, 1.36, 0.22, 0.2, 0.26)
    rod(g, copper, [2.5 * x, 1.92, 1.38], [2.5 * x, 2.54, 2.25], 0.028)
    for (let j = 0; j < 5; j++) {
      const xx = x * (1.6 + 0.14 * j)
      drum(g, j % 2 ? paint : ivory, xx, 1.44, 1.31, 0.059, 0.32, 0.046, 8)
      for (let i = 0; i < 3; i++) drum(g, ivory, xx, 1.55 + i * 0.027, 1.31, 0.064, 0.012, 0.064, 8)
    }
  }
  // Recessed shelves leave room for a clerk and the counter between glass and pavement.
  const uv = panel(g, shelves, 0, 1.69, -1.28, 4.85, 2.26).geometry.attributes.uv
  for (let i = 0; i < uv.count; i++) uv.setY(i, (2 - id + 0.018 + 0.964 * uv.getY(i)) / 3)
  for (let x of [-1.82, -0.6, 0.6, 1.82]) oval(g, bulb, x, 2.7, 0.33, 0.114, 0.13, 0.114)
  box(g, oak, 0, 2.97, -0.05, 5.66, 0.23, 3.49)
  box(g, copper, 0, 3.11, -0.05, 5.74, 0.09, 3.56)
  for (let j = 0; j < 16; j++) {
    const m = j % 2 ? paint : ivory,
      x = (j - 7.5) * 0.35
    box(g, m, x, 2.87, 1.49, 0.351, 0.077, 1.93).rotation.x = 0.355
    box(g, m, x, 2.47, 2.383, 0.351, 0.18, 0.068)
    oval(g, m, x, 2.396, 2.383, 0.175, 0.098, 0.035)
  }
  box(g, navy, 0, 3.56, 0.84, 4.9, 1.07, 0.19)
  panel(g, lettering(name, subtitle, color), 0, 3.56, 0.944, 4.78, 0.972)
  for (let i = -10; i <= 10; i++) oval(g, bulb, i * 0.234, 4.105, 0.934, 0.043)
  box(g, oak, -1.26, 1.69, 1.47, 0.656, 0.852, 0.06)
  panel(
    g,
    label(256, 320, (c, w, h) => {
      c.fillStyle = '#19292a'
      c.fillRect(0, 0, w, h)
      c.fillStyle = '#f9dd94'
      c.textAlign = 'center'
      c.font = 'italic bold 41px Georgia'
      c.fillText('Menu', 128, 61)
      c.font = '26px Georgia'
      c.fillStyle = '#fff5df'
      for (let i = 0; i < 3; i++) c.fillText(items[i] + '   $' + (4 + i), 128, 127 + i * 50)
      c.fillText('— ✦ —', 128, 287)
    }),
    -1.26,
    1.69,
    1.51,
    0.592,
    0.78,
  )
  box(g, navy, 0.73, 1.36, 1.49, 0.24, 0.15, 0.21)
  box(g, navy, 0.73, 1.495, 1.46, 0.36, 0.22, 0.047).rotation.x = -0.35
  box(g, teal, 0.73, 1.502, 1.49, 0.32, 0.175, 0.01).rotation.x = -0.35
  return weld(g, true)
}

function marquee(parent, z, entry) {
  const g = group(parent, 42, 0, z),
    span = entry ? 6.4 : 5.75
  const sign = entry
    ? lettering('COASTERLAND', '★    ALPINE   AMUSEMENT   PARK    ★', '#922b26')
    : lettering('MIDWAY', '★   GAMES    •    RIDES    •    TREATS   ★')
  for (const s of [-1, 1]) {
    const x = span * s
    for (const [y, r, h, m] of [
      [0.53, 0.8, 1, stone],
      [1.11, 0.74, 0.2, copper],
      [3.27, 0.6, 4.12, teal],
      [5.46, 0.7, 0.28, ivory],
      [5.68, 0.81, 0.16, copper],
      [6.4, 0.75, 1.31, navy],
      [7.14, 0.85, 0.16, copper],
    ])
      box(g, m, x, y, 0, r * 2, h, r * 2)
    for (let i = -2; i <= 2; i++)
      for (const d of [-1, 1]) box(g, copper, x + 0.236 * i, 3.24, 0.611 * d, 0.044, 4, 0.046)
    drum(g, teal, x, 7.85, 0, 0.07, 1.32, 1.35, 4).rotation.y = PI / 4
    oval(g, copper, x, 8.54, 0, 0.175)
    rod(g, copper, [x, 8.46, 0], [x, 10.04, 0], 0.036)
    box(g, entry ? teal : oak, x + 0.588, 9.62, 0, 1.15, 0.62, 0.056)
    for (const d of [-1, 1]) {
      oval(g, bulb, x, 6.44, 0.763 * d, 0.36, 0.36, 0.093)
      for (let i = 0; i < 3; i++) box(g, ivory, x, 5.95 + i * 0.5, 0.774 * d, 1.22, 0.035, 0.039)
    }
    for (let i = 0; i < 22; i++) {
      const xx = x + s * (0.89 + 0.29 * i)
      box(g, navy, xx, 0.76, 0, 0.052, 1.4, 0.052)
      drum(g, copper, xx, 1.5, 0, 0.006, 0.18, 0.073, 5)
    }
    for (const y of [0.29, 1.28]) box(g, teal, x + s * 3.95, y, 0, 6.5, 0.093, 0.11)
    panel(g, sign, 0, 5.707, 0.328 * s, 9.6, 1.95).rotation.y = s < 0 ? PI : 0
    for (let i = -19; i <= 19; i++) for (const y of [4.61, 6.81]) oval(g, bulb, i * 0.245, y, 0.38 * s, 0.056)
  }
  box(g, navy, 0, 5.71, 0, span * 2, 2.24, 0.64)
  for (const y of [4.607, 6.817]) box(g, copper, 0, y, 0, span * 2, 0.157, 0.726)
  for (let i = -12; i <= 12; i++) {
    const h = 0.3 + 1.18 * (1 - (i / 13) ** 2)
    box(g, Math.abs(i) % 3 === 0 ? copper : teal, 0.38 * i, 6.91 + h * 0.5, 0, 0.345, h, 0.26)
  }
  return weld(g, true)
}

const flowers = [0xff8831, 0xff3156, 0xffebb4, 0xb83476].map((c) => finish(c))
function furniture() {
  const g = group()
  // Shared, indexed foliage is merged into the bench batch along with the wood.
  const bush = new T.SphereGeometry(0.188, 6, 4)
  for (let i = 0; i < 6; i++) box(g, oak, 0, 0.54, 0.09 * i - 0.13, 2.15, 0.056, 0.073)
  for (let i = 0; i < 4; i++)
    box(g, oak, 0, 0.68 + 0.12 * i, -0.2 - 0.018 * i, 2.15, 0.095, 0.062).rotation.x = -0.15
  for (const s of [-1, 1]) {
    const x = s * 0.89
    box(g, navy, x, 0.51, 0.079, 0.089, 0.1, 0.61)
    rod(g, navy, [x, 0.06, -0.12], [x, 1.07, -0.22], 0.033)
    rod(g, navy, [x, 0.06, 0.31], [x, 0.53, 0.257], 0.039)
    pipe(
      g,
      navy,
      [
        [x, 0.81, -0.18],
        [x, 0.79, 0.27],
        [x, 0.71, 0.35],
        [x, 0.52, 0.3],
      ],
      0.029,
      7,
    )
    const pot = group(g, s * 1.97)
    box(pot, teal, 0, 0.342, 0, 1.33, 0.54, 0.83)
    for (const h of [0.15, 0.59]) box(pot, copper, 0, h, 0, 1.41, 0.082, 0.88)
    box(pot, dark, 0, 0.638, 0, 1.34, 0.028, 0.8)
    for (let i = 0; i < 18; i++) {
      const x = 0.21 * (i % 6) - 0.53,
        z = 0.215 * (Math.floor(i / 6) - 1)
      const y = 0.725 + 0.08 * sin(i * 43)
      mesh(pot, bush, i % 4 ? foliage : leaf, x, y, z)
      oval(pot, flowers[(i * i + Math.floor(i / 3)) % 4], x, y + 0.158, z, 0.077, 0.055, 0.077)
    }
  }
  return weld(g, true)
}

// Basins share an animated ripple field. The streams and drops follow the
// same ballistic arcs, so they line up when seen separately by each eye.
function fountain(parent) {
  const g = group(parent, 71, 0, 110)
  const water = new T.MeshBasicMaterial({ color: 0x51cfe8 })
  const mist = new T.MeshBasicMaterial({ color: 0xd6ffff })
  const clock = { value: 0 }
  water.onBeforeCompile = (shader) => {
    shader.uniforms.clock = clock
    shader.vertexShader =
      'varying vec3 coord;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ncoord=position;')
    shader.fragmentShader =
      'uniform float clock; varying vec3 coord;\n' +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        `
      vec2 p=coord.xz;
      float phase=length(p)*21.-clock*5.;
      float wave=sin(phase+sin(p.y*12.+clock)+cos(p.x*15.-clock));
      float glint=sin(dot(coord,vec3(32.,20.,39.))+clock*4.);
      diffuseColor.rgb*=.53+.21*wave+.1*glint;
      diffuseColor.rgb+=.59*smoothstep(1.44,1.99,wave+glint);
    `,
      )
  }
  for (const [y, r, h, b, m] of [
    [0.19, 5.33, 0.24, 5.52, stone],
    [0.53, 5.08, 0.51, 5.24, teal],
    [0.835, 5.24, 0.14, 5.09, stone],
    [0.93, 4.83, 0.087, 4.83, water],
    [1.11, 1.41, 0.28, 1.58, stone],
    [1.375, 0.96, 0.25, 1.28, copper],
    [2.04, 0.47, 1.12, 0.83, stone],
    [2.77, 1.83, 0.52, 0.56, teal],
    [3.09, 1.89, 0.145, 1.82, copper],
    [3.195, 1.72, 0.086, 1.74, water],
    [3.64, 0.24, 0.88, 0.51, stone],
    [4.15, 0.68, 0.21, 0.27, copper],
  ])
    drum(g, m, 0, y, 0, r, h, b, 64)
  for (const [r, y, d, m] of [
    [5.06, 0.972, 0.208, stone],
    [5.27, 0.34, 0.032, copper],
    [5.19, 0.751, 0.059, copper],
    [1.83, 3.205, 0.068, bulb],
    [1.42, 1.19, 0.037, bulb],
  ])
    hoop(g, m, 0, y, 0, r, d, 64)
  const paths = []
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16,
      x = cos(a),
      z = sin(a)
    drum(g, copper, x * 4.38, 1.02, z * 4.38, 0.096, 0.18, 0.16, 8)
    oval(g, bulb, x * 4.38, 1.134, z * 4.38, 0.066)
    paths.push([4.38, 1.12, 1.23, 3.23, 1.18, x, z])
    paths.push([1.79, 3.18, 2.85, 0.96, 0.62, x, z])
    paths.push([0.19, 4.23, 0.95, 3.23, 1.19 + 0.21 * sin(i * 14), x, z])
  }
  function point([r, y, R, Y, h, x, z], u) {
    const radius = r + (R - r) * u
    return [x * radius, y + (Y - y) * u + 4 * h * u * (1 - u), z * radius]
  }
  for (const path of paths)
    pipe(
      g,
      water,
      Array.from({ length: 9 }, (_, i) => point(path, i / 8)),
      0.036,
      13,
    )
  weld(g)
  const count = paths.length * 10
  const drops = new T.InstancedMesh(new T.IcosahedronGeometry(1), mist, count)
  drops.frustumCulled = false
  g.add(drops)
  const mat = new T.Matrix4()
  return (t, distance) => {
    g.visible = distance < 186 ** 2
    drops.visible = distance < 57 ** 2
    if (!g.visible) return
    clock.value = t
    if (!drops.visible) return
    for (let i = 0; i < count; i++) {
      const u = (t * (0.59 + 0.036 * (i % 4)) + i * 0.618) % 1
      const [x, y, z] = point(paths[i % paths.length], u)
      const r = 0.011 + (0.022 * (i % 7)) / 6
      mat
        .makeScale(r, r * (1 + u), r)
        .setPosition(x + 0.06 * sin(412 * i), y + 0.04 * cos(i * 68), z + 0.061 * cos(979 * i))
      drops.setMatrixAt(i, mat)
    }
    drops.instanceMatrix.needsUpdate = true
  }
}

export function buildDistrict(park) {
  const root = group(park)
  const shelves = photo('concessions')
  const stands = menu.map((_, i) => kiosk(i, shelves))
  const bench = furniture()
  const scenery = []
  const obstacles = [],
    benches = []
  const wash = label(128, 128, (c) => {
    const light = c.createRadialGradient(64, 64, 0, 64, 64, 64)
    light.addColorStop(0, '#fff')
    light.addColorStop(0.5, '#ffffff74')
    light.addColorStop(1, '#ffffff00')
    c.fillStyle = light
    c.fillRect(0, 0, 128, 128)
  })
  wash.transparent = true
  wash.depthWrite = false
  wash.blending = T.AdditiveBlending
  wash.color.setHex(0xffad60)
  const shade = new T.MeshBasicMaterial({
    map: wash.map,
    color: 0x150d15,
    transparent: true,
    opacity: 0.74,
    depthWrite: false,
  })
  const pools = [],
    shadows = []
  const plane = new T.PlaneGeometry(1, 1).rotateX(-PI / 2)
  function pool(list, x, z, w, d, a = 0) {
    list.push(
      new T.Matrix4()
        .makeRotationY(a)
        .scale(new T.Vector3(w, 1, d))
        .setPosition(x, 0.093, z),
    )
  }
  function layer(m, list) {
    const inst = new T.InstancedMesh(plane, m, list.length)
    list.forEach((matrix, i) => inst.setMatrixAt(i, matrix))
    root.add(inst)
  }
  function place(model, x, z, yaw) {
    const o = model.clone()
    o.position.set(x, 0, z)
    o.rotation.y = yaw
    root.add(o)
    const seat = model === bench
    if (seat) benches.push({ kind: 'bench', name: 'Bench', x, z, yaw })
    scenery.push({ object: o, range: seat ? 86 ** 2 : 185 ** 2 })
    obstacles.push({
      x,
      z,
      cosine: cos(yaw),
      sine: sin(yaw),
      width: seat ? 2.85 : 2.95,
      depth: seat ? 0.68 : 2.05,
    })
  }
  shops.forEach(([x, z, yaw], i) => {
    place(stands[i % 3], x, z, yaw)
    pool(shadows, x, z, 9, 6, yaw)
    pool(pools, x + 1.85 * sin(yaw), z + 1.85 * cos(yaw), 8, 6, yaw)
  })
  for (const s of [-1, 1]) {
    for (const z of [-61, -46, -34, -5, 17, 27, 57, 74]) {
      place(bench, 42 + s * 5.33, z, (-s * PI) / 2)
      pool(shadows, 42 + s * 5.33, z, 2.3, 8.8)
    }
    for (let z = -70; z <= 90; z += 20) pool(pools, 42 + s * 4.97, z, 11, 12)
    for (const z of [-53, -39]) {
      pool(shadows, 42 + 7.1 * s, z, 8, 10)
      pool(pools, 42 + 4.67 * s, z, 7, 8)
    }
  }
  for (const a of [0.83, 1.77, 2.58, 3.46, 4.05, 5.81]) {
    const x = 55 + 23 * cos(a),
      z = 110 + 23 * sin(a),
      yaw = -PI / 2 - a
    place(bench, x, z, yaw)
    pool(shadows, x, z, 9, 2.3, yaw)
  }
  for (const z of [-78, -27]) {
    scenery.push({ object: marquee(root, z, z === -78), range: 206 ** 2 })
    for (const s of [-1, 1])
      obstacles.push({ x: 42 + s * (z === -78 ? 6.4 : 5.75), z, cosine: 1, sine: 0, width: 1, depth: 1 })
  }
  for (const z of [-78, -27]) pool(pools, 42, z, 14, 8)
  pool(shadows, 71, 110, 15, 15)
  layer(shade, shadows)
  layer(wash, pools)
  const splash = fountain(root)
  return {
    bench(pos) {
      return benches.find((b) => {
        const dx = pos.x - b.x,
          dz = pos.z - b.z
        const front = dx * sin(b.yaw) + dz * cos(b.yaw)
        return front > 0 && front < 2.15 && Math.abs(dx * cos(b.yaw) - dz * sin(b.yaw)) < 1.18
      })
    },
    clear(x, z) {
      if ((x - 71) ** 2 + (z - 110) ** 2 < 5.88 ** 2) return false
      for (const b of obstacles) {
        const dx = x - b.x,
          dz = z - b.z
        if (
          Math.abs(dx * b.cosine - dz * b.sine) < b.width &&
          Math.abs(dx * b.sine + dz * b.cosine) < b.depth
        )
          return false
      }
      return true
    },
    update(eye, t, night, xr) {
      root.visible = eye.distanceToSquared(root.position) < 360 ** 2
      wash.opacity = night ? 0.4 : 0.052
      for (const { object, range } of scenery) {
        const limit = xr && range <= 185 ** 2 ? Math.min(range, 80 ** 2) : range
        object.visible = eye.distanceToSquared(object.position) < limit
      }
      splash(t, (eye.x - 71) ** 2 + (eye.z - 110) ** 2 + eye.y ** 2)
    },
  }
}

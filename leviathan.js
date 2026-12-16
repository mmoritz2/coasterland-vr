import * as T from './assets/three.module.min.js'
import { V, group, mesh, oval, pipe, rod, finish, weld, tau } from './models.js'

const deep = finish(0x07192b),
  crest = finish(0x176473),
  cheek = finish(0x23777b)
const enamel = finish(0xffefbf),
  mouth = finish(0x380e32),
  black = finish(0x03091a)
const glow = new T.MeshBasicMaterial({ color: 0x46ffe9 })
const iris = new T.MeshBasicMaterial({ color: 0xffb324 })
const core = new T.MeshBasicMaterial({ color: 0xfffee0 })
let skin

// Staggered scale rows wrap around the whole animal. Each row has a dark
// root, an iridescent lip and an overlapping edge on the next row.
function hide() {
  if (skin) return skin
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const g = c.getContext('2d')
  for (let j = -1; j < 10; j++)
    for (let k = -1; k < 9; k++) {
      const x = k * 32 + (j % 2 ? 16 : 0),
        y = j * 32
      const fill = g.createLinearGradient(x, y - 11, x, y + 29)
      fill.addColorStop(0, '#61bfaa')
      fill.addColorStop(0.27, '#21758a')
      fill.addColorStop(0.65, '#174157')
      fill.addColorStop(1, '#071328')
      g.beginPath()
      g.moveTo(x - 16, y + 24)
      g.quadraticCurveTo(x - 17, y + 1, x, y - 11)
      g.quadraticCurveTo(x + 17, y + 1, x + 16, y + 24)
      g.fillStyle = fill
      g.fill()
      g.lineWidth = 1.8
      g.strokeStyle = '#061b2d'
      g.stroke()
    }
  const map = new T.CanvasTexture(c)
  map.wrapT = map.wrapS = T.RepeatWrapping
  map.colorSpace = T.SRGBColorSpace
  skin = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0x47738f,
    metalness: 0.23,
    roughness: 0.37,
    side: T.DoubleSide,
  })
  return skin
}

function rings(rows, cols, repeat) {
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(rows * (cols + 1) * 3), 3)
  const uv = [],
    idx = []
  for (let i = 0; i < rows; i++)
    for (let j = 0; j <= cols; j++) {
      uv.push((j / cols) * 2, (i / (rows - 1)) * repeat)
      const n = i * (cols + 1) + j
      if (i && j) idx.push(n - cols - 2, n - cols - 1, n, n - cols - 2, n, n - 1)
    }
  geo.setIndex(idx)
  geo.setAttribute('position', pos)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  return geo
}
function skull(parent, sections) {
  const n = 32,
    geo = rings(sections.length, n, 1.3)
  for (const [i, [z, width, top, bottom]] of sections.entries()) {
    for (let j = 0; j <= n; j++) {
      const a = (tau * j) / n
      const h = Math.sin(a)
      geo.attributes.position.setXYZ(
        i * (n + 1) + j,
        width * Math.cos(a),
        bottom + (top - bottom) * (0.5 + 0.5 * Math.sign(h) * Math.abs(h) ** 0.64),
        z,
      )
    }
  }
  geo.computeVertexNormals()
  mesh(parent, geo, hide())
}

// Transport each ring along the swimming spine. Changing the heading, instead
// of scaling the body sideways, keeps the tail length as it whips around.
function tail(parent) {
  const n = 18,
    count = 47,
    geo = rings(count, n, 8)
  const surface = mesh(parent, geo, hide())
  surface.frustumCulled = false
  const knots = geo.attributes.position
  knots.setUsage(T.DynamicDrawUsage)
  const spine = V(),
    right = V(),
    up = V(),
    tangent = V(),
    point = V(),
    yAxis = V(0, 1, 0)
  const fins = new T.InstancedMesh(new T.ConeGeometry(1, 1, 6), glow, count - 1)
  fins.frustumCulled = false
  fins.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(fins)
  const m = new T.Matrix4()
  return (t) => {
    spine.set(0, 0.33, -0.74)
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1)
      const a = Math.sin(t * 3.8 - i * 0.27) * (0.34 + 0.84 * u) * Math.min(1, i / 6)
      tangent.set(Math.sin(a), 0.09 + 0.27 * Math.cos(t * 3 - i * 0.2), -Math.cos(a)).normalize()
      if (i) spine.addScaledVector(tangent, 0.35)
      right.crossVectors(tangent, yAxis).normalize()
      up.crossVectors(right, tangent)
      const r = (1 - u) ** 0.74 * (0.82 + 0.023 * Math.cos(2.7 * i))
      for (let j = 0; j <= n; j++) {
        const angle = (-tau * j) / n
        point
          .copy(spine)
          .addScaledVector(right, r * Math.cos(angle))
          .addScaledVector(up, r * Math.sin(angle))
        knots.setXYZ(i * (n + 1) + j, point.x, point.y, point.z)
      }
      if (i < count - 1) {
        point.copy(spine).addScaledVector(up, 1.14 * r)
        m.makeRotationX(-0.71)
          .scale(V(0.09 * r, 0.68 * r, 0.23 * r))
          .setPosition(point)
        fins.setMatrixAt(i, m)
      }
    }
    fins.instanceMatrix.needsUpdate = true
    knots.needsUpdate = true
    geo.computeVertexNormals()
  }
}

function horn(parent, side, start, radius, span, sweep) {
  let prev = start
  for (let i = 1; i <= 9; i++) {
    const u = i / 9,
      r = radius * (1 - u)
    const next = [
      start[0] + side * span * Math.sin(2.42 * u),
      start[1] + sweep * u ** 1.6,
      start[2] - 1.4 * u,
    ]
    rod(parent, i < 4 ? crest : i < 7 ? cheek : enamel, prev, next, r + 0.004, r + radius / 7, 9)
    prev = next
  }
}

export function leviathan(parent) {
  const head = group(parent),
    jaw = group(parent, 0, -0.03, -0.32)
  const swim = tail(parent)
  skull(head, [
    [-1.22, 0.63, 0.89, -0.19],
    [-0.72, 0.96, 1.16, -0.23],
    [-0.1, 1.02, 1.13, -0.04],
    [0.42, 0.94, 0.86, 0.05],
    [0.8, 0.76, 0.63, 0.14],
    [1.13, 0.71, 0.58, 0.18],
    [1.45, 0.57, 0.49, 0.21],
    [1.68, 0.28, 0.4, 0.24],
    [1.71, 0.01, 0.36, 0.29],
  ])
  skull(jaw, [
    [-0.64, 0.67, 0.12, -0.19],
    [0.12, 0.91, 0.14, -0.47],
    [0.65, 0.88, 0.075, -0.49],
    [1.37, 0.7, 0.086, -0.28],
    [1.83, 0.43, 0.083, -0.17],
    [1.99, 0.04, 0.068, -0.06],
  ])
  oval(head, black, 0, 0.06, -0.025, 0.891, 0.67, 0.58)
  oval(head, mouth, 0, 0.16, 0.79, 0.74, 0.152, 0.88)
  oval(jaw, mouth, 0, 0.091, 1.07, 0.68, 0.098, 0.84)
  oval(jaw, finish(0xaa2d5a), 0, 0.158, 1, 0.39, 0.078, 0.67)
  for (const s of [-1, 1]) {
    horn(head, s, [s * 0.58, 0.85, -0.34], 0.276, 0.61, 1.12)
    horn(head, s, [s * 0.86, 0.27, -0.08], 0.151, 0.85, 0.14)
    for (let j = 0; j < 4; j++) {
      const z = -j * 0.282,
        x = s * (0.919 - 0.035 * j)
      const plate = oval(head, j % 2 ? crest : deep, x, 0.41, z, 0.125, 0.48, 0.337)
      plate.rotation.x = -0.53
      rod(head, glow, [x * 1.11, 0.77, z - 0.18], [x * 1.11, 0.18, z + 0.156], 0.012, 0.033, 5)
    }
    const eye = group(head, s * 0.645, 0.642, 0.79)
    eye.rotation.y = s * 0.41
    eye.rotation.z = s * 0.38
    oval(eye, black, 0, 0, -0.026, 0.356, 0.224, 0.157)
    oval(eye, iris, 0, 0, 0.079, 0.248, 0.135, 0.096)
    oval(eye, core, -s * 0.061, 0.014, 0.154, 0.11, 0.114, 0.047)
    oval(eye, black, -s * 0.06, 0.014, 0.2, 0.025, 0.107, 0.016)
    oval(eye, core, 0.053, 0.065, 0.164, 0.025)
    oval(eye, crest, 0.031, 0.174, -0.021, 0.44, 0.081, 0.151)
    pipe(
      head,
      glow,
      [
        [s * 0.29, 0.69, 1.02],
        [s * 0.58, 0.83, 0.88],
        [s * 0.91, 1.045, 0.3],
        [s * 0.93, 1, -0.43],
      ],
      0.026,
    )
    oval(head, deep, s * 0.34, 0.48, 1.34, 0.16, 0.087, 0.125)
    oval(head, black, s * 0.34, 0.53, 1.39, 0.1, 0.05, 0.092)
    pipe(
      head,
      cheek,
      [
        [s * 0.56, 0.3, 1.37],
        [s * 1.3, 0.12, 1.21],
        [s * 1.68, -0.16, 0.56],
        [s * 2, -0.3, -0.95],
        [s * 2.23, 0.14, -1.81],
      ],
      0.043,
      24,
    )
    oval(head, glow, s * 2.23, 0.14, -1.81, 0.083)
    for (let j = 0; j < 12; j++) {
      const a = ((j + 0.5) * 1.47) / 12,
        x = s * 0.77 * Math.sin(a),
        z = 0.23 + 1.36 * Math.cos(a)
      const h = 0.23 + 0.13 * (j % 2) + 0.21 * Number(j === 3)
      const base = 0.22 - 0.18 * (j / 12) ** 2
      rod(head, enamel, [x, base, z], [x * 0.965, base - h, z - 0.116], 0.004, 0.076, 9)
      rod(
        jaw,
        enamel,
        [x * 0.93, 0.065, z + 0.226],
        [x * 0.935, 0.091 + h * 0.63, z + 0.141],
        0.003,
        0.063,
        9,
      )
    }
  }
  pipe(
    head,
    crest,
    [
      [0, 1, -0.36],
      [0, 1.72, -0.08],
      [0, 1.92, 0.89],
      [0, 1.39, 1.43],
    ],
    0.056,
    21,
  )
  oval(head, glow, 0, 1.35, 1.43, 0.157)
  oval(head, core, 0, 1.345, 1.51, 0.102)
  weld(head)
  weld(jaw)
  return (t, open) => {
    swim(t)
    head.rotation.x = -0.052 - 0.105 * open
    jaw.rotation.x = 0.15 + 0.655 * open + 0.041 * Math.sin(t * 7.6)
  }
}

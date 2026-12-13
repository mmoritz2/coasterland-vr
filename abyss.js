import * as T from './assets/three.module.min.js'
import { V, tau, group, mesh, box, hoop, finish, weld, label } from './models.js'

// One repeated panel. Bake the light spill into the lining so both eyes see
// the same continuous glow without any dynamic lights or post-processing.
function lining() {
  const material = label(512, 1024, (g, w, h) => {
    const side = g.createLinearGradient(0, 0, w, 0)
    for (const [x, color] of [
      [0, '#05091a'],
      [0.06, '#20517c'],
      [0.12, '#0d2744'],
      [0.5, '#081329'],
      [0.88, '#0d2744'],
      [0.94, '#20517c'],
      [1, '#05091a'],
    ])
      side.addColorStop(x, color)
    g.fillStyle = side
    g.fillRect(0, 0, w, h)
    for (const x of [12, w - 60]) {
      g.fillStyle = '#031027'
      g.fillRect(x, 0, 48, h)
      g.fillStyle = '#3c789c'
      g.fillRect(x, 0, 3, h)
      g.fillRect(x + 45, 0, 3, h)
      g.fillStyle = '#8dfaff'
      g.shadowColor = '#00bbff'
      g.shadowBlur = 30
      g.fillRect(x + 18, 62, 12, 872)
      g.shadowBlur = 0
    }
    for (let i = 0; i < 4; i++) {
      g.fillStyle = '#020819'
      g.fillRect(64, i * 256, 384, 8)
      for (const x of [79, 427]) {
        g.fillStyle = '#4a6a7e'
        g.fillRect(x, i * 256 + 20, 6, 4)
        g.fillRect(x, i * 256 + 237, 6, 4)
      }
    }
    for (const y of [305, 505, 705]) {
      g.beginPath()
      g.moveTo(128, y + 80)
      g.lineTo(256, y - 33)
      g.lineTo(384, y + 80)
      g.lineWidth = 48
      g.strokeStyle = '#02091a'
      g.stroke()
      g.lineWidth = 18
      g.strokeStyle = y === 305 ? '#ffca65' : '#64edff'
      g.shadowColor = y === 305 ? '#ff7710' : '#0af'
      g.shadowBlur = 40
      g.stroke()
      g.shadowBlur = 0
    }
  })
  material.map.wrapS = material.map.wrapT = T.RepeatWrapping
  material.side = T.DoubleSide
  return material
}

export function buildAbyss(scene, sampleAt, start, end, gates) {
  const root = group(scene)
  const blue = new T.MeshBasicMaterial({ color: 0x68f6ff })
  const amber = new T.MeshBasicMaterial({ color: 0xffac36 })
  const steel = finish(0x142843)
  const p = V(),
    q = new T.Quaternion()
  const points = [],
    uv = [],
    index = []
  const spans = 16,
    steps = spans * 6,
    sides = 32
  for (let j = 0; j <= steps; j++) {
    sampleAt(start + ((end - start) * j) / steps, p, q)
    p.add(V(0, 1.25, 0).applyQuaternion(q))
    for (let k = 0; k <= sides; k++) {
      const theta = (tau * k) / sides
      const v = V(4.9 * Math.cos(theta), 4.9 * Math.sin(theta), 0)
        .applyQuaternion(q)
        .add(p)
      points.push(v.x, v.y, v.z)
      uv.push((k * 8) / sides, j / 6)
      if (j && k) {
        const b = points.length / 3 - 1,
          a = b - sides - 1
        index.push(a - 1, a, b, b, b - 1, a - 1)
      }
    }
    if (j % 6) continue
    const rib = group(root)
    rib.position.copy(p)
    rib.quaternion.copy(q)
    const light = j % 24 === 0 ? amber : blue
    const ring = (r, size, mat, z = 0) => {
      hoop(rib, mat, 0, 0, z, r, size).rotation.x = 0
    }
    ring(4.67, 0.35, steel)
    ring(4.33, 0.085, light)
    if (j === 0) {
      // A turbine-shaped mouth, visible from the hanging brake above.
      ring(6.5, 1.62, steel)
      ring(5.55, 0.21, blue, 1.35)
      ring(8.1, 0.15, amber)
      ring(10.3, 0.34, steel)
      ring(10.3, 0.12, blue, 0.34)
      for (let k = 0; k < 24; k++) {
        const vane = group(rib)
        vane.rotation.z = (tau * k) / 24
        const l = k % 3 ? 5 : 9
        box(vane, steel, 0, 7 + l / 2, 0, 1.25, l, 1.5)
        box(vane, k % 3 ? amber : blue, 0, 7 + l / 2, 0.8, 0.55, l - 1, 0.12)
        box(vane, blue, 0, 7 + l, 0, 1.28, 0.27, 1.52)
      }
    }
  }
  // The second valley runs along the negative Z axis. Alternate the
  // overhanging tips, keeping a 5 m wide lane clear above the rails.
  const blade = finish(0x305179)
  for (let n = 0; n < gates.count; n++) {
    sampleAt(gates.start + n * gates.stride, p, q)
    const portal = group(root, p.x, p.y, p.z)
    for (const side of [-1, 1]) {
      const tall = (n % 2 ? -1 : 1) === side
      const edge = tall ? amber : blue
      const x = tall ? -1.5 : 3.7
      const h = tall ? 8.7 : 5.5
      const plate = new T.Shape()
      plate.moveTo(side * 5, -5)
      for (const [px, y] of [
        [2.6, 0],
        [2.6, 3.5],
        [x, h],
        [7, h - 2],
        [10, -5],
      ])
        plate.lineTo(side * px, y)
      plate.closePath()
      const fin = new T.ExtrudeGeometry(plate, { depth: 1.4, bevelEnabled: false })
      // weld expects indexed surfaces.
      fin.setIndex(Array.from({ length: fin.attributes.position.count }, (_, i) => i))
      mesh(portal, fin, blade, 0, 0, -0.7)
      box(portal, steel, side * 7, -p.y / 2, 0, 3, p.y, 2.2)
      box(portal, blue, side * 7, -p.y / 2, 1.12, 0.24, p.y, 0.08)
      const strip = (a, b, c, d, width, mat) => {
        const line = box(
          portal,
          mat,
          (side * (a + c)) / 2,
          (b + d) / 2,
          0.76,
          width,
          Math.hypot(c - a, d - b),
          0.14,
        )
        line.rotation.z = -Math.atan2(side * (c - a), d - b)
      }
      strip(5, -5, 2.6, 0, 0.22, edge)
      strip(2.6, 0, 2.6, 3.5, 0.22, edge)
      strip(2.6, 3.5, x, h, 0.25, edge)
      strip(x, h, 7, h - 2, 0.2, edge)
      for (let i = 0; i < 5; i++) strip(4.9, i - 1, 6.8, i - 0.3, 0.4, steel)
    }
  }
  weld(root)
  const shell = new T.BufferGeometry()
  shell.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  shell.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  shell.setIndex(index)
  mesh(root, shell, lining())
  return root
}

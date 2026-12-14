import * as T from './assets/three.module.min.js'
import { group, box, oval, rod, label, pipe, weld, iron, bulb, gold } from './models.js'

// Keep the paving joints at a consistent physical size on paths of different lengths.
const brick = label(512, 512, (ctx, w, h) => {
  ctx.fillStyle = '#574a42'
  ctx.fillRect(0, 0, w, h)
  for (let y = 0; y < 16; y++)
    for (let x = -1; x < 8; x++) {
      const u = 64 * x + 32 * (y % 2),
        v = 32 * y
      const light = Math.floor(42 + Math.random() * 12)
      ctx.fillStyle = 'hsl(24,19%,' + light + '%)'
      ctx.fillRect(u + 1, v + 1, 62, 30)
      ctx.fillStyle = '#fff3'
      ctx.fillRect(u + 1, v + 1, 62, 1)
      ctx.fillStyle = '#180b031f'
      ctx.fillRect(u + 1, v + 29, 62, 2)
    }
  for (let j = 0; j < 55000; j++) {
    ctx.fillStyle = j % 2 ? '#ffe1ac17' : '#160e071a'
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 1.4, 1)
  }
}).map
brick.wrapS = brick.wrapT = T.RepeatWrapping
brick.anisotropy = 4
const stone = new T.MeshStandardMaterial({ map: brick, roughness: 0.95 })
export function paving(g) {
  // One world-aligned brick pattern keeps intersecting paths from shimmering.
  const { position, uv } = g.attributes
  for (let i = 0; i < position.count; i++) uv.setXY(i, position.getX(i) / 3.6, -position.getZ(i) / 3.6)
  const m = new T.Mesh(g, stone)
  m.receiveShadow = true
  return m
}
export function promenade(scene) {
  const g = group(scene)
  const triangles = [],
    colors = []
  const shades = [0xd7282f, 0xffb112, 0x148c96, 0xffedc5].map((c) => new T.Color(c))
  for (const z of [-56, -49, -42, -35]) {
    const y = (x) => 4.26 + 0.032 * x * x
    const path = []
    for (let i = -13; i <= 13; i++) {
      const x = i * 0.48
      path.push([42 + x, y(x), z])
      oval(g, bulb, 42 + x, y(x) - 0.112, z, 0.062, 0.079, 0.062)
      if (i === 13) break
      triangles.push(
        42 + x + 0.049,
        y(x),
        z,
        42 + x + 0.424,
        y(x + 0.48),
        z,
        42 + x + 0.24,
        y(x + 0.24) - 0.528,
        z,
      )
      const c = shades[(i + 13) % 4]
      for (let k = 0; k < 3; k++) colors.push(c.r, c.g, c.b)
    }
    pipe(g, iron, path, 0.019, 32)
    for (const side of [-1, 1]) {
      const x = 42 + side * 6.24
      rod(g, iron, [x, 0, z], [x, 5.79, z], 0.058)
      oval(g, gold, x, 5.78, z, 0.133)
    }
  }
  const fabric = new T.BufferGeometry()
  fabric.setAttribute('position', new T.Float32BufferAttribute(triangles, 3))
  fabric.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  fabric.computeVertexNormals()
  g.add(new T.Mesh(fabric, new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })))
  for (const s of [-1, 1]) box(g, iron, 42 + 4.46 * s, 0.08, -45, 0.08, 0.035, 30)
  weld(g, true)
}

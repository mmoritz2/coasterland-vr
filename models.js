import * as T from './assets/three.module.min.js'
export const tau = Math.PI * 2,
  V = (...a) => new T.Vector3(...a)
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  g.position.set(x, y, z)
  parent?.add(g)
  return g
}
export const finish = (color, metalness = 0.16, roughness = 0.35) =>
  new T.MeshStandardMaterial({ color, roughness, metalness })
export const gold = finish(0xffba50, 0.72, 0.22),
  chrome = finish(0xd4e3ea, 0.8, 0.22),
  iron = finish(0x293545, 0.59, 0.35),
  leather = finish(0x221e28, 0.03, 0.59),
  ivory = finish(0xffebbd),
  ruby = finish(0xce1825),
  petrol = finish(0x00666e),
  bulb = new T.MeshBasicMaterial({ color: 0xffecae })
export function photo(name, repeat = 1) {
  const map = new T.TextureLoader().load('assets/' + name + '.webp')
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  map.wrapS = T.RepeatWrapping
  map.repeat.x = repeat
  return new T.MeshBasicMaterial({ map })
}
export function mesh(parent, geom, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geom, mat)
  m.position.set(x, y, z)
  parent.add(m)
  return m
}
const unitBox = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(1, 12, 8),
  small = new T.SphereGeometry(1, 6, 4)
export function box(g, mat, x, y, z, w, h, d) {
  const m = mesh(g, unitBox, mat, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function oval(g, mat, x, y, z, w, h = w, d = w) {
  const m = mesh(g, w < 0.085 ? small : sphere, mat, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export const drum = (g, mat, x, y, z, r, h, rb = r, n = 24) =>
  mesh(g, new T.CylinderGeometry(r, rb, h, n), mat, x, y, z)
export const hoop = (g, mat, x, y, z, r, t, n = 32) => {
  const m = mesh(g, new T.TorusGeometry(r, t, 6, n), mat, x, y, z)
  m.rotation.x = Math.PI / 2
  return m
}
const yAxis = V(0, 1, 0)
export function rod(g, mat, from, to, r, rb = r, n = 7) {
  const a = V(...from),
    b = V(...to)
  const m = drum(g, mat, 0, 0, 0, r, b.distanceTo(a), rb, n)
  m.position.copy(a).lerp(b, 0.5)
  m.quaternion.setFromUnitVectors(yAxis, b.sub(a).normalize())
  return m
}
export function pipe(g, mat, points, r, n = 12) {
  return mesh(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((p) => V(...p))), n, r, 6), mat)
}
export function label(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  const mat = new T.MeshBasicMaterial({ map })
  mat.write = (f) => {
    const ctx = c.getContext('2d')
    ctx.save()
    f(ctx, w, h)
    ctx.restore()
    map.needsUpdate = true
  }
  mat.write(draw)
  return mat
}
// Combine all fixed colored details in a part's own coordinates. Keep textured surfaces separate.
const paint = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.16 })
export function weld(parent, cast = false) {
  const sets = new Map()
  parent.updateWorldMatrix(true, true)
  const inv = parent.matrixWorld.clone().invert()
  parent.traverse((o) => {
    if (!o.isMesh || o.material.map || !o.geometry.index || o.material.vertexColors || o.isInstancedMesh)
      return
    const mat = o.material.metalness === 0.16 ? paint : o.material
    if (!sets.has(mat)) sets.set(mat, [])
    sets.get(mat).push(o)
  })
  for (const [mat, parts] of sets) {
    const p = [],
      normal = [],
      index = [],
      color = []
    for (const part of parts) {
      const geo = part.geometry
        .clone()
        .applyMatrix4(new T.Matrix4().multiplyMatrices(inv, part.matrixWorld))
      const start = p.length / 3
      for (const v of geo.attributes.position.array) p.push(v)
      for (const v of geo.attributes.normal.array) normal.push(v)
      for (const i of geo.index.array) index.push(start + i)
      if (mat === paint) {
        const { r, g, b } = part.material.color
        for (let j = start; j < p.length / 3; j++) color.push(r, g, b)
      }
      geo.dispose()
      part.removeFromParent()
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
    geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
    if (color.length) geo.setAttribute('color', new T.Float32BufferAttribute(color, 3))
    geo.setIndex(index)
    const m = mesh(parent, geo, mat)
    m.castShadow = cast
    m.receiveShadow = true
  }
  return parent
}
export function lights(g, r, y, n, rad = 0.05, mat = bulb) {
  for (let i = 0; i < n; i++) oval(g, mat, r * Math.cos((tau * i) / n), y, r * Math.sin((tau * i) / n), rad)
}
export function shade(g, r, y, h, count, primary, secondary) {
  for (let j = 0; j < count; j++)
    mesh(
      g,
      new T.CylinderGeometry(0.28, r, h, 4, 1, true, (j * tau) / count, tau / count),
      j % 2 ? primary : secondary,
      0,
      y + h / 2,
      0,
    )
  drum(g, ivory, 0, y - 0.06, 0, r, 0.14, r, 48)
  hoop(g, gold, 0, y - 0.12, 0, r, 0.08, 64)
  lights(g, r - 0.12, y - 0.14, count * 4, 0.075)
}

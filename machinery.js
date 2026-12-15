import * as T from './assets/three.module.min.js'
import { group, box, finish, weld, V } from './models.js'

// Each shared assembly occupies one draw. Static hardware advances in whole
// bays. Only the links move with the train along the chain trough.
export function railEquipment(scene) {
  const steel = finish(0x9aaeba),
    black = finish(0x202733),
    orange = finish(0xffad28)
  const root = group(scene)
  function assemble(max, build) {
    const g = group(null)
    build(g)
    const part = weld(g).children[0]
    const m = new T.InstancedMesh(part.geometry, part.material, max)
    m.instanceMatrix.setUsage(T.DynamicDrawUsage)
    m.frustumCulled = false
    m.receiveShadow = true
    root.add(m)
    return m
  }
  const trough = assemble(92, (g) => {
    box(g, black, 0, -0.225, 0, 0.394, 0.128, 2.015)
    for (const k of [-1, 1]) box(g, steel, k * 0.178, -0.14, 0, 0.045, 0.117, 2.016)
    // A maintenance walkway on one side with a raised toe board and twin handrails.
    box(g, black, 1.54, -0.39, 0, 1.38, 0.1, 2.035)
    box(g, steel, 1.11, -0.48, 0, 2.16, 0.11, 0.088)
    for (let j = 0; j < 6; j++) box(g, steel, 1.54, -0.33, (j - 2.5) / 3, 1.31, 0.032, 0.071)
    box(g, orange, 2.19, -0.271, 0, 0.07, 0.181, 2.027)
    box(g, steel, 2.19, 0.206, 0, 0.054, 1.113, 0.052)
    for (const y of [0.29, 0.756]) box(g, steel, 2.19, y, 0, 0.061, 0.055, 2.094)
  })
  const links = assemble(164, (g) => {
    box(g, black, 0, -0.117, 0, 0.14, 0.082, 0.29)
    for (const s of [-1, 1]) box(g, steel, s * 0.086, -0.108, 0, 0.04, 0.093, 0.243)
    box(g, orange, 0, -0.087, 0.117, 0.245, 0.064, 0.064)
  })
  const fins = assemble(92, (g) => {
    box(g, black, 0, -0.212, 0, 0.682, 0.166, 1.84)
    for (const s of [-1, 1]) {
      box(g, steel, s * 0.102, -0.085, 0, 0.052, 0.16, 1.765)
      box(g, orange, s * 0.255, -0.102, 0, 0.108, 0.083, 1.64)
      for (const j of [-1, 1]) box(g, black, s * 0.26, -0.076, j * 0.67, 0.133, 0.084, 0.045)
    }
  })
  const p = V(),
    q = new T.Quaternion(),
    matrix = new T.Matrix4()
  let prev, last
  return (c, inSeat) => {
    root.visible = !!c && inSeat
    if (!root.visible) return
    const start = c.iLiftStart * c.ds,
      top = c.iCrest * c.ds
    const end = c.iBrake * c.ds,
      section = Math.floor(c.s / 2)
    function put(m, d) {
      c.sampleAt(d, p, q)
      m.setMatrixAt(m.count++, matrix.makeRotationFromQuaternion(q).setPosition(p))
    }
    if (last !== section || prev !== c) {
      last = section
      prev = c
      trough.count = fins.count = 0
      for (let i = -26; i < 66; i++) {
        const d = ((section + i) * 2 + c.L) % c.L
        if (!c.launch && d > start && d < top) put(trough, d)
        else if (d >= end || (c.launch && d > c.sStop && d < Math.min(top, c.sStop + 138))) put(fins, d)
      }
      for (const m of [fins, trough]) {
        m.visible = m.count > 0
        m.instanceMatrix.needsUpdate = true
      }
    }
    links.visible = trough.visible && c.s > start - 31 && c.s < top + 20
    if (links.visible) {
      links.count = 0
      for (let i = -60; i < 104; i++) {
        const d = c.s + i * 0.302
        if (d >= start && d < top) put(links, d)
      }
      links.instanceMatrix.needsUpdate = true
    }
  }
}

import { group, drum, oval, rod, hoop, weld, ivory, finish, ruby, tau } from './models.js'

const names = ['Gelato', 'Popcorn', 'Lemonade']
const waffle = finish(0xe79743),
  berry = finish(0xf75a81),
  lemon = finish(0xffc626),
  mint = finish(0x30ae88)
const { sin, cos } = Math

// Each snack has three portions. Removing a portion changes the silhouette
// in the player's hand, even with the sound and haptics off.
function makeSnack(type) {
  const root = group(null)
  const base = group(root)
  const parts = [group(root), group(root), group(root)]
  if (type === 0) {
    drum(base, waffle, 0, 0.087, 0, 0.062, 0.184, 0.009)
    for (let row = 1; row <= 7; row++) hoop(base, ivory, 0, row * 0.025, 0, 0.009 + row * 0.0072, 0.0018, 16)
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      rod(base, ivory, [sin(a) * 0.01, 0, cos(a) * 0.01], [sin(a) * 0.063, 0.18, cos(a) * 0.063], 0.0018)
    }
    parts.forEach((part, j) => {
      const y = 0.193 + 0.071 * j,
        m = [mint, ivory, berry][j]
      oval(part, m, 0, y, 0, 0.068, 0.058, 0.068)
      for (let i = 0; i < 10; i++) {
        const a = (tau * i) / 10
        oval(part, m, 0.053 * sin(a), y - 0.016, 0.053 * cos(a), 0.017)
        oval(
          part,
          j === 2 ? ivory : ruby,
          0.063 * sin(a),
          y + 0.014 * cos(i * 13),
          0.063 * cos(a),
          0.003,
          0.006,
          0.003,
        )
      }
    })
    oval(parts[2], ruby, 0, 0.404, 0, 0.021)
    rod(parts[2], mint, [0, 0.415, 0], [0.019, 0.449, 0], 0.002)
  } else if (type === 1) {
    drum(base, ruby, 0, 0.095, 0, 0.085, 0.186, 0.057)
    for (let j = 0; j < 14; j++) {
      const a = (tau * j) / 14
      rod(
        base,
        ivory,
        [sin(a) * 0.057, 0.004, cos(a) * 0.057],
        [sin(a) * 0.085, 0.187, cos(a) * 0.085],
        0.009,
        0.007,
      )
    }
    hoop(base, ivory, 0, 0.188, 0, 0.085, 0.006)
    parts.forEach((part, j) => {
      for (let i = 0; i < 35; i++) {
        const r = Math.sqrt(i / 35) * (0.074 - 0.012 * j),
          a = i * 2.4 + j
        oval(
          part,
          i % 4 === 0 ? waffle : ivory,
          r * sin(a),
          0.19 + j * 0.023 + 0.005 * sin(78 * i),
          r * cos(a),
          0.015,
          0.014,
          0.015,
        )
      }
    })
  } else {
    drum(base, mint, 0, 0.069, 0, 0.056, 0.14, 0.04)
    for (const y of [0.075, 0.092]) hoop(base, ivory, 0, y, 0, 0.041 + y * 0.116, 0.003)
    parts.forEach((part, j) => drum(part, lemon, 0, 0.155 + 0.03 * j, 0, 0.06, 0.03, 0.06))
    hoop(base, ivory, 0, 0.232, 0, 0.061, 0.004)
    rod(base, ruby, [0, 0.147, 0], [0.03, 0.305, 0], 0.006)
    rod(base, ruby, [0.03, 0.305, 0], [0.066, 0.32, 0], 0.006)
    for (const [m, r, z] of [
      [lemon, 0.041, 0],
      [ivory, 0.035, 0.004],
      [lemon, 0.03, 0.006],
    ]) {
      drum(base, m, -0.05, 0.227, z, r, 0.006).rotation.x = Math.PI / 2
    }
  }
  for (const piece of root.children) weld(piece)
  return { root, parts }
}
export function concessions(shops, cam, fx, pulse) {
  const models = [],
    stalls = shops.map(([x, z, a], i) => ({
      x: x + Math.sin(a) * 2.8,
      z: z + Math.cos(a) * 2.8,
      type: i % 3,
      kind: 'treat',
      name: names[i % 3],
    }))
  let snack = null,
    side = null,
    left = 0,
    age = 0
  function reset() {
    if (snack) models[snack.type].root.removeFromParent()
    snack = side = null
    left = age = 0
  }
  function near(pos) {
    if (snack) return snack
    return stalls.find((s) => (s.x - pos.x) ** 2 + (s.z - pos.z) ** 2 < 2.12 ** 2)
  }
  function take(item, hand) {
    if (snack) {
      const model = models[snack.type]
      model.parts[--left].visible = false
      age = 0
      pulse(0.14, 43, side)
      fx(snack.type === 2 ? 'sip' : 'crunch', side === 'left' ? -0.25 : 0.25)
      if (left === 0) reset()
      return
    }
    snack = item
    side = hand?.side
    const model = (models[item.type] ??= makeSnack(item.type))
    left = 3
    for (const part of model.parts) part.visible = true
    const root = model.root
    if (hand) {
      hand.grip.add(root)
      root.scale.setScalar(0.84)
      root.position.set(0, 0.042, -0.074)
      root.rotation.set(-0.3, 0, 0)
    } else {
      cam.add(root)
      root.scale.setScalar(0.83)
      root.rotation.set(-0.12, 0, 0.14)
    }
    pulse(0.22, 54, side)
    fx('ring')
  }
  function update(dt, xr, moving, show) {
    if (!snack) return
    age += dt
    const root = models[snack.type].root
    root.visible = show
    if (!xr) {
      const rise = Math.max(0, 1 - age * 3)
      root.position.set(
        Math.min(0.355, 0.38 * cam.aspect),
        -0.455 + 0.095 * rise + (moving ? 0.006 * Math.sin(age * 9) : 0),
        -0.665,
      )
    }
  }
  return {
    near,
    take,
    reset,
    update,
    get side() {
      return side
    },
    get left() {
      return left
    },
    get current() {
      return snack?.name
    },
    action(item) {
      return !left
        ? 'Take ' + item.name
        : (item.type === 2 ? 'Sip ' : 'Eat ') + item.name + '  ·  ' + left + ' left'
    },
  }
}

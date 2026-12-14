import * as T from './assets/three.module.min.js'
import {
  tau,
  group,
  mesh,
  finish,
  box,
  oval,
  drum,
  hoop,
  rod,
  pipe,
  photo,
  weld,
  gold,
  chrome,
  iron,
  leather,
  ivory,
  ruby,
  petrol,
  bulb,
  label,
} from './models.js'
const { sin, cos, PI } = Math
export const games = [
  {
    name: 'Ring Toss',
    sub: 'Toss over the bottle necks',
    tries: 6,
    unit: 'Rings',
    goal: 50,
    hint: 'Aim at a bottle top. Gold is worth 30.',
  },
  {
    name: 'Can Smash',
    sub: 'Knock the cans off their stands',
    tries: 4,
    unit: 'Balls',
    goal: 120,
    hint: 'Hit the base of each stack. Each fallen can earns 10.',
  },
  {
    name: 'Hoop Shot',
    sub: 'Sink the moving basket',
    tries: 6,
    unit: 'Shots',
    goal: 60,
    hint: 'Lead the moving hoop. Each basket earns 20.',
  },
  {
    name: 'Duck Pond',
    sub: 'Scoop the swimming ducks',
    tries: 8,
    unit: 'Scoops',
    goal: 70,
    hint: 'Scoop just ahead of a duck. Crowned ducks earn 30.',
  },
].map((g, id) => ({
  ...g,
  id,
  prize: ['Teddy', 'Fox', 'Raccoon', 'Duck'][id],
  kind: 'game',
  x: id % 2 ? 47.5 : 36.5,
  z: id < 2 ? -53 : -39,
  angle: id % 2 ? -PI / 2 : PI / 2,
}))
const palette = [0xb51429, 0x07529b, 0xcd410f, 0x00777f]
const dark = finish(0x142134),
  mahogany = finish(0x52251d),
  blue = finish(0x174e89)
const prizes = photo('prizes'),
  regularShelf = prizes.map,
  ghostShelf = photo('haunted-prizes').map
export function decorateShelves(haunted) {
  prizes.map = haunted ? ghostShelf : regularShelf
}
const grain = label(512, 128, (ctx, w, h) => {
  ctx.fillStyle = '#994e26'
  ctx.fillRect(0, 0, w, h)
  for (let j = 0; j < 1200; j++) {
    ctx.strokeStyle = j % 2 ? '#38150a22' : '#ffd49f22'
    const x = Math.random() * w,
      y = Math.random() * h
    ctx.beginPath()
    ctx.moveTo(x, y)
    ctx.quadraticCurveTo(x + 50, y + Math.sin(y) * 5, x + 200, y)
    ctx.stroke()
  }
})
const wood = new T.MeshStandardMaterial({ map: grain.map, roughness: 0.43 })
function plate(g, mat, x, y, z, w, h) {
  return mesh(g, new T.PlaneGeometry(w, h), mat, x, y, z)
}
function word(ctx, msg, x, y, size, fill, limit = 1200) {
  ctx.font = 'italic 900 ' + size + 'px Arial'
  ctx.fillStyle = fill
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(msg, x, y, limit)
}
function scoreboard({ name, unit }, mat, { left, score, best, message, over }) {
  mat.write((ctx, w, h) => {
    ctx.fillStyle = '#091623'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#173343'
    ctx.fillRect(197, 10, w - 394, h - 20)
    for (const [x, k, v] of [
      [100, 'SCORE', score],
      [w - 100, unit.toUpperCase(), left],
    ]) {
      word(ctx, k, x, 42, 29, '#ebcbc1')
      word(ctx, String(v).padStart(2, '0'), x, 106, 77, '#ffcb51')
    }
    word(ctx, over ? 'ROUND OVER' : name.toUpperCase(), w / 2, 56, 66, '#ffedbe')
    word(ctx, message || 'BEST   ' + best, w / 2, 122, 31, '#7dffda', 592)
  })
}
const shadowTex = label(128, 128, (g) => {
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64)
  grad.addColorStop(0, '#140802bb')
  grad.addColorStop(0.6, '#1d0b0940')
  grad.addColorStop(1, '#0000')
  g.fillStyle = grad
  g.fillRect(0, 0, 128, 128)
})
shadowTex.transparent = true
shadowTex.depthWrite = false
export function shadow(g, x, y, z, size) {
  const s = plate(g, shadowTex, x, y, z, size, size)
  s.rotation.x = -PI / 2
  return s
}
export function stand(scene, spec) {
  const { id, angle, x, z, name } = spec,
    accent = finish(palette[id])
  const root = group(scene, x, 0, z)
  root.rotation.y = angle
  const shell = group(root)
  const [attraction, tagline] = [
    ['stratos', 'THE MILE HIGH DIVE'],
    ['redline', 'RACE THE MOUNTAINS'],
    ['abyss', 'BEYOND VERTICAL'],
    ['recoil', 'BLAST BACKWARDS'],
  ][id]
  const poster = photo(attraction)
  const posterTitle = label(768, 286, (ctx, w, h) => {
    ctx.fillStyle = '#102035'
    ctx.fillRect(0, 0, w, h)
    ctx.textAlign = 'center'
    ctx.fillStyle = '#ffcb70'
    ctx.font = 'bold 43px Georgia'
    ctx.fillText('✦   ' + tagline + '   ✦', w / 2, 241, w - 60)
    word(ctx, attraction.toUpperCase(), w / 2, 104, 146, '#fff1cc', w - 48)
  })
  for (const side of [-1, 1]) {
    const frame = group(shell, side * 2.752, 1.99, -2.72)
    frame.rotation.y = (side * PI) / 2
    box(frame, accent, 0, 0, 0, 3.24, 3.78, 0.064)
    plate(frame, poster, 0, 0.522, 0.044, 2.98, 2.33)
    plate(frame, posterTitle, 0, -1.172, 0.046, 2.98, 1.076)
    for (const s of [-1, 1]) {
      box(frame, gold, 1.5 * s, 0, 0.057, 0.061, 3.44, 0.048)
      box(frame, gold, 0, 1.708 * s, 0.057, 3.04, 0.055, 0.048)
      for (let i = -5; i <= 5; i++) oval(frame, bulb, i * 0.269, s * 1.805, 0.072, 0.038)
    }
  }
  box(shell, mahogany, 0, 0.06, -2.45, 5.62, 0.12, 5.94)
  box(shell, accent, 0, 1.94, -4.35, 5.4, 3.82, 0.18)
  plate(shell, prizes, 0, 1.94, -4.245, 5.25, 2.62)
  for (const y of [0.625, 1.48, 2.333, 3.255]) box(shell, mahogany, 0, y, -4.18, 5.36, 0.04, 0.205)
  for (const side of [-1, 1]) {
    box(shell, dark, 2.68 * side, 1.96, -2.73, 0.12, 3.9, 3.35)
    const p = plate(shell, prizes, side * 2.61, 1.95, -2.75, 3.2, 1.98)
    p.rotation.y = (-side * PI) / 2
    for (const z of [-1.14, -4.1]) {
      drum(shell, accent, 2.57 * side, 1.94, z, 0.101, 3.84)
      for (const h of [1.02, 1.14, 2.9, 3.06]) drum(shell, gold, 2.57 * side, h, z, 0.128, 0.072)
    }
    box(shell, accent, 2.56 * side, 1.96, -3.69, 0.106, 3.54, 0.81)
    for (let j = 0; j < 9; j++) oval(shell, bulb, 2.56 * side, 1.15 + j * 0.255, -3.24, 0.044)
  }
  for (let i = 0; i < 18; i++) {
    const xx = (i - 8.5) * 0.32,
      m = i % 2 ? accent : ivory
    box(shell, m, xx, 3.88, -2.67, 0.321, 0.073, 3.81).rotation.x = 0.07
    box(shell, m, xx, 3.51, -0.79, 0.321, 0.47, 0.08)
    oval(shell, m, xx, 3.29, -0.79, 0.16, 0.14, 0.042)
  }
  // Keep the front sign and its backing separate from the merged canopy.
  const facade = group(root)
  const sign = label(1024, 144, (ctx, w, h) => {
    ctx.fillStyle = '#112136'
    ctx.fillRect(0, 0, w, h)
    word(ctx, '★   ' + name.toUpperCase() + '   ★', 512, 74, 94, '#ffefbc', 962)
  })
  box(facade, gold, 0, 3.63, -0.69, 4.23, 0.67, 0.095)
  plate(facade, sign, 0, 3.63, -0.626, 4.15, 0.58)
  box(shell, accent, 0, 0.456, -0.935, 5.28, 0.88, 0.43)
  for (let i = 0; i < 16; i++)
    box(shell, i % 2 ? ivory : accent, (i - 7.5) * 0.32, 0.47, -0.698, 0.32, 0.82, 0.036)
  box(shell, wood, 0, 0.89, -0.935, 5.42, 0.126, 0.58)
  box(shell, gold, 0, 0.915, -0.626, 5.41, 0.044, 0.041)
  for (let i = -15; i <= 15; i++) {
    oval(shell, bulb, i * 0.17, 0.774, -0.648, 0.036)
    oval(shell, bulb, i * 0.17, 3.17, -0.712, 0.046)
  }
  const boardHeight = id === 2 ? 3.12 : 2.62
  const casing = group(shell, 0, boardHeight, -3.87)
  box(casing, accent, 0, 0, 0, 3.63, 0.736, 0.23)
  box(casing, gold, 0, 0, 0.114, 3.48, 0.632, 0.04)
  const status = label(1024, 164, () => {})
  plate(casing, status, 0, 0, 0.14, 3.4, 0.546)
  const setStatus = (s) => scoreboard(spec, status, s)
  setStatus({ score: 0, left: spec.tries, best: 0 })
  for (let j = -14; j <= 14; j++)
    for (const h of [-0.337, 0.337]) oval(casing, bulb, j * 0.122, h, 0.12, 0.023)
  for (const side of [-1, 1]) rod(casing, iron, [1.23 * side, 0.31, 0], [1.23 * side, 1.41, 0], 0.021)
  for (let i = -4; i <= 4; i++) box(shell, wood, 0, 0.133, -1.52 + i * 0.153, 5.22, 0.03, 0.15)
  const play = group(root)
  if (id === 0 || id === 1) {
    const width = id === 1 ? 3.62 : 3.32
    box(shell, wood, 0, 0.818, -2.674, width, 0.122, id === 1 ? 0.49 : 1.94)
    box(shell, accent, 0, 0.752, id === 1 ? -2.43 : -1.7, width, 0.18, 0.062)
    box(shell, gold, 0, 0.839, id === 1 ? -2.39 : -1.662, width, 0.02, 0.021)
    for (const s of [-1, 1]) box(shell, mahogany, 1.15 * s, 0.44, -2.64, 0.136, 0.76, 0.31)
  }
  if (id === 3) {
    box(shell, petrol, 0, 0.54, -2.57, 3.32, 0.96, 2.19)
    for (const s of [-1, 1]) {
      box(shell, ivory, 1.62 * s, 1.04, -2.57, 0.09, 0.107, 2.19)
      box(shell, ivory, 0, 1.04, -2.57 + s * 1.065, 3.3, 0.107, 0.074)
    }
    const water = finish(0x078ea9, 0.36, 0.16)
    const geo = new T.PlaneGeometry(3.19, 2.06, 46, 28)
    const pool = mesh(play, geo, water, 0, 1.019, -2.57)
    pool.rotation.x = -PI / 2
    root.userData.water = (t) => {
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++)
        p.setZ(i, 0.009 * sin(13 * p.getX(i) + t * 4) * cos(15 * p.getY(i) - t * 3))
      p.needsUpdate = true
      geo.computeVertexNormals()
    }
  }
  weld(shell, true)
  const result = group(root, 0, 1.64, -1.86)
  const instruction = label(1024, 112, (c, w, h) => {
    c.fillStyle = '#182331'
    c.fillRect(0, 0, w, h)
    word(
      c,
      id === 3
        ? 'TRIGGER TO SCOOP    •    GRIP FOR MENU'
        : 'HOLD TO AIM   •   RELEASE TO THROW   •   GRIP FOR MENU',
      w / 2,
      h / 2,
      34,
      '#ffeaad',
      955,
    )
  })
  const help = plate(root, instruction, 0, 0.959, -0.907, 1.62, 0.176)
  help.rotation.x = -1.33
  help.visible = false

  const card = label(960, 540, () => {})
  box(result, gold, 0, 0, 0, 1.65, 0.944, 0.072)
  plate(result, card, 0, 0, 0.042, 1.62, 0.91)
  result.visible = false
  function finishRound(score, best, vr) {
    result.visible = true
    const won = score >= spec.goal
    card.write((c, w, h) => {
      c.fillStyle = '#08182b'
      c.fillRect(0, 0, w, h)
      c.fillStyle = won ? '#087966' : '#bb321e'
      c.fillRect(0, 0, w, 118)
      word(c, won ? '★   ' + spec.prize.toUpperCase() + ' WON   ★' : 'ROUND OVER', w / 2, 62, 62, '#fff4cd')
      const img = regularShelf.image
      if (won && img) {
        const x = [0.025, 0.222, 0.586, 0.668][id] * img.width
        c.drawImage(img, x, 27, 0.091 * img.width, 244, 127, 140, 105, 146)
      }
      word(c, score + ' PTS', w / 2 + (won ? 70 : 0), 227, 117, 'white')
      word(c, 'BEST   ' + best + '      /      TARGET   ' + spec.goal, w / 2, 348, 40, '#ffce5a')
      word(
        c,
        vr ? 'Trigger to replay   •   Grip for menu' : 'Tap to replay   •   Esc for menu',
        w / 2,
        452,
        42,
        'white',
        900,
      )
    })
  }
  return { root, play, setStatus, result, finishRound, help, facade }
}
export function bottles(play) {
  const bottles = [],
    g = group(play)
  const teal = finish(0x07cee0, 0.28, 0.12),
    jade = finish(0x1ca35e, 0.28, 0.13)
  const shape = new T.LatheGeometry(
    [
      [0.001, 0],
      [0.073, 0],
      [0.078, 0.018],
      [0.078, 0.207],
      [0.071, 0.247],
      [0.038, 0.282],
      [0.03, 0.365],
      [0.038, 0.367],
      [0.038, 0.387],
      [0.025, 0.39],
      [0.021, 0.376],
      [0.02, 0.317],
    ].map(([x, y]) => new T.Vector2(x, y)),
    20,
  )
  for (let i = 0; i < 3; i++)
    for (let j = -3; j <= 3; j++) {
      const x = j * 0.404 + (i === 1 ? 0.099 : 0),
        z = -2.08 - i * 0.563
      const bonus = (i === 2 && Math.abs(j) === 2) || (i === 1 && j === 0)
      mesh(g, shape, bonus ? gold : (j + i) % 2 ? teal : jade, x, 0.88, z)
      drum(g, ivory, x, 1.012, z, 0.079, 0.083, 0.079, 20)
      drum(g, bonus ? ruby : petrol, x, 1.012, z, 0.08, 0.047, 0.08, 20)
      drum(g, iron, x, 1.256, z, 0.026, 0.01)
      shadow(g, x, 0.881, z, 0.32)
      bottles.push({ x, z, bonus })
    }
  weld(g)
  return bottles
}
export function canModel() {
  const c = group()
  drum(c, ruby, 0, 0, 0, 0.111, 0.269)
  for (const s of [-1, 1]) {
    drum(c, chrome, 0, s * 0.132, 0, 0.114, 0.013)
    drum(c, ivory, 0, s * 0.096, 0, 0.112, 0.018)
    hoop(c, chrome, 0, s * 0.136, 0, 0.099, 0.004, 20)
  }
  const star = new T.Shape()
  for (let j = 0; j < 11; j++) {
    const a = (tau * j) / 10,
      r = j % 2 ? 0.033 : 0.076
    star[j ? 'lineTo' : 'moveTo'](sin(a) * r, cos(a) * r)
  }
  mesh(c, new T.ExtrudeGeometry(star, { depth: 0.006, bevelEnabled: false }), ivory, 0, 0, 0.109)
  return weld(c)
}
export function ball(parent, basket = false) {
  const b = group(parent),
    r = basket ? 0.124 : 0.094
  oval(b, basket ? finish(0xe9520e) : ivory, 0, 0, 0, r)
  if (basket) {
    for (let i = 0; i < 3; i++)
      hoop(b, leather, 0, 0, 0, r, 0.003, 32).rotation.set(i === 1 ? PI / 2 : 0, i === 2 ? PI / 2 : 0, 0)
    for (const s of [-1, 1]) hoop(b, leather, s * 0.078, 0, 0, 0.096, 0.003, 28).rotation.set(0, PI / 2, 0)
  } else for (const s of [-1, 1]) hoop(b, ruby, 0, 0.052 * s, 0, 0.078, 0.0034)
  return weld(b)
}
export function basket(play) {
  const b = group(play),
    net = group()
  box(b, blue, 0, 0.29, -0.409, 1.32, 0.81, 0.07)
  for (const side of [-1, 1]) {
    box(b, ivory, 0, 0.29 + side * 0.377, -0.367, 1.31, 0.038, 0.012)
    box(b, ivory, 0.636 * side, 0.29, -0.367, 0.038, 0.776, 0.012)
    box(b, ivory, 0.266 * side, 0.245, -0.366, 0.03, 0.418, 0.012)
    box(b, ivory, 0, 0.245 + 0.2 * side, -0.366, 0.54, 0.03, 0.012)
  }
  const orange = finish(0xff3700)
  box(b, orange, 0, 0, -0.341, 0.21, 0.059, 0.11)
  hoop(b, orange, 0, 0, 0, 0.293, 0.019)
  for (let j = 0; j < 12; j++) {
    const a = (j * tau) / 12
    for (const dir of [-1, 1]) {
      const path = []
      for (let i = 0; i <= 5; i++) {
        const phi = a + (dir * i * tau) / 24,
          r = 0.153 + 0.14 * (1 - i / 5) ** 2
        path.push([r * cos(phi), -i * 0.094, r * sin(phi)])
      }
      pipe(net, ivory, path, 0.006, 8)
    }
  }
  weld(b)
  weld(net)
  b.add(net)
  return { b, net }
}
export function rubberDuck(bonus) {
  const g = group(),
    yellow = finish(0xffb40c),
    bill = finish(0xff4a0b)
  oval(g, yellow, 0, 0.056, 0, 0.132, 0.106, 0.168)
  oval(g, yellow, 0, 0.184, 0.074, 0.1)
  oval(g, bill, 0, 0.158, 0.17, 0.082, 0.029, 0.074)
  for (const side of [-1, 1]) {
    oval(g, leather, side * 0.067, 0.207, 0.148, 0.016)
    oval(g, ivory, side * 0.068, 0.213, 0.159, 0.005)
    oval(g, yellow, side * 0.106, 0.076, -0.034, 0.043, 0.058, 0.096)
  }
  if (bonus) {
    drum(g, ruby, 0, 0.28, 0.071, 0.079, 0.048, 0.064)
    for (let i = 0; i < 6; i++)
      rod(
        g,
        gold,
        [0.068 * cos((tau * i) / 6), 0.29, 0.071 + 0.068 * sin((tau * i) / 6)],
        [0.081 * cos((tau * i) / 6), 0.352, 0.071 + 0.081 * sin((tau * i) / 6)],
        0.009,
        0.035,
      )
  }
  return weld(g)
}

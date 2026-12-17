import * as T from './assets/three.module.min.js'
import {
  group,
  mesh,
  box,
  oval,
  drum,
  hoop,
  rod,
  weld,
  label,
  iron,
  chrome,
  leather,
  ivory,
  finish,
} from './models.js'

const clamp = T.MathUtils.clamp
export function handset(parent) {
  const model = group(parent)
  const shell = finish(0xe5ebee)
  oval(model, shell, 0, 0, 0, 0.038, 0.038, 0.052)
  rod(model, shell, [0, -0.112, 0.032], [0, 0, 0], 0.026, 0.032, 16)
  oval(model, shell, 0, -0.109, 0.031, 0.026, 0.021, 0.026)
  oval(model, leather, 0, 0.017, 0, 0.035, 0.024, 0.048)
  oval(model, iron, 0, -0.037, -0.022, 0.016, 0.023, 0.019)
  drum(model, iron, -0.009, 0.04, -0.007, 0.009, 0.016)
  drum(model, leather, -0.009, 0.05, -0.007, 0.013, 0.007)
  for (const z of [0, 0.021]) drum(model, chrome, 0.014, 0.04, z, 0.007, 0.008)
  const led = new T.MeshBasicMaterial({ color: 0x70ffdc })
  hoop(model, led, 0, -0.087, 0.025, 0.028, 0.0026, 18).rotation.x -= 0.29
  weld(model)
  return { model, led }
}
function placard(parent, w, h, pw, ph) {
  const mat = label(pw, ph, () => {})
  const board = mesh(parent, new T.PlaneGeometry(w, h), mat, 0, 0, 0)
  return board
}
function words(g, t, x, y, size, color = 'white', max = 700) {
  g.fillStyle = color
  g.textAlign = 'center'
  g.textBaseline = 'middle'
  g.font = 'bold ' + size + 'px Inter, Arial'
  g.fillText(t, x, y, max)
}
const clockByRide = new WeakMap()
// Equal time intervals, not equal track distances. Slow hills shouldn't put stars closer together in time.
function schedule(c) {
  if (clockByRide.has(c)) return clockByRide.get(c)
  const times = new Float32Array(c.M)
  for (let i = 1; i <= c.iBrake; i++) times[i] = times[i - 1] + c.ds / Math.max(c.spd[i], 1)
  const start = times[c.iCrest],
    end = times[c.iBrake]
  const count = clamp(Math.floor((end - start) / 3.75), 4, 10)
  const cues = Array.from({ length: count }, (_, i) => start + ((end - start) * (i + 0.65)) / count)
  const plan = { times, cues }
  clockByRide.set(c, plan)
  return plan
}
export function createOnboard(rig, fx, pulse) {
  const frame = group(rig, 0, -0.404, -1.345)
  frame.rotation.x = -0.29
  box(frame, iron, 0, 0, -0.018, 0.664, 0.221, 0.049)
  box(frame, leather, 0, 0, 0.009, 0.644, 0.206, 0.014)
  for (const x of [-0.282, 0.282]) {
    box(frame, iron, x, -0.143, -0.039, 0.043, 0.132, 0.049)
    for (const y of [-0.084, 0.084]) oval(frame, chrome, Math.sign(x) * 0.313, y, 0.018, 0.006)
  }
  weld(frame)
  const display = placard(frame, 0.607, 0.189, 640, 200)
  display.position.z = 0.017
  const target = group(rig)
  const shape = new T.Shape()
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.081 : 0.166,
      angle = (i * Math.PI) / 5
    shape[i ? 'lineTo' : 'moveTo'](r * Math.sin(angle), r * Math.cos(angle))
  }
  shape.closePath()
  const bright = new T.MeshBasicMaterial({ color: 0xffd044 })
  const star = mesh(
    target,
    new T.ExtrudeGeometry(shape, { depth: 0.027, bevelThickness: 0.012, bevelSize: 0.008, bevelSegments: 2 }),
    bright,
    0,
    0,
    0,
  )
  const halo = hoop(target, bright, 0, 0, 0, 0.205, 0.008, 36)
  halo.rotation.x = 0
  const call = placard(target, 0.68, 0.149, 512, 112)
  call.position.y = -0.325
  const notice = placard(rig, 1.06, 0.135, 864, 110)
  notice.position.set(0, 0.315, -1.64)
  const cue = (board, text, color) => {
    board.material.write((g, w, h) => {
      g.clearRect(0, 0, w, h)
      g.fillStyle = '#081525'
      g.fillRect(0, 0, w, h)
      g.fillStyle = color
      g.fillRect(0, h - 7, w, 7)
      words(g, text, w / 2, h * 0.5, 52, color, w - 54)
    })
  }
  let last = '',
    index = 0,
    score = 0,
    best = 0,
    side = '',
    cueText = '',
    intro = '',
    timer = 0,
    total = 0,
    lastUpdate = 0,
    hit = false,
    ride = null,
    recordKey = '',
    lastLap = 0
  function hide() {
    frame.visible = target.visible = notice.visible = false
  }
  hide()
  function reset(c, enabled) {
    hide()
    ride = c
    index = score = best = total = lastUpdate = timer = 0
    last = side = cueText = intro = ''
    hit = false
    if (!c) return
    lastLap = c.laps
    recordKey = 'coasterland.stars.' + c.key
    try {
      best = Number(localStorage.getItem(recordKey)) || 0
    } catch {}
    if (enabled) total = schedule(c).cues.length
  }
  function announce(text, sec = 4) {
    timer = sec
    intro = text
    cue(notice, text, '#e0f5ff')
  }
  function play(c, hands, dt) {
    const plan = schedule(c)
    const idx = c.idxAt(c.s)
    if (c.hold > 0 || idx < c.iCrest || idx > c.iBrake || index >= total) {
      side = ''
      return
    }
    const now = plan.times[idx]
    while (index < total && plan.cues[index] - now < -0.27) {
      index++
      hit = false
      cueText = ''
    }
    if (index === total) {
      announce('STAR RUN   ' + score + ' / ' + total + '     •     BEST   ' + best, 5)
      return
    }
    const left = plan.cues[index] - now
    if (left > 2.65) {
      side = ''
      return
    }
    side = [1, 2, 4, 7, 8].includes(index) ? 'left' : 'right'
    const sign = side === 'left' ? -1 : 1
    const hand = hands.find((h) => h.side === side)
    const u = clamp(1 - left / 2.65, 0, 1)
    if (!hit && left < 1.55 && hand?.raised) {
      hit = true
      score++
      pulse(0.46, 95, side)
      fx(score === total ? 'prize' : 'score', 0.55 * sign)
      if (score > best) {
        best = score
        try {
          localStorage.setItem(recordKey, String(best))
        } catch {}
      }
    }
    const text = hit ? '★  ' + score + ' / ' + total : '↑  ' + side.toUpperCase()
    if (text !== cueText) {
      cueText = text
      cue(call, text, hit ? '#5bffca' : '#ffdb6a')
    }
    bright.color.setHex(hit ? 0x5bffca : 0xffce40)
    target.visible = true
    target.position.set(sign * (1.04 - 0.32 * u), 0.22, -2.65 + 0.94 * u)
    target.rotation.y = -sign * 0.39
    star.rotation.y = 0.5 * Math.sin(u * 6)
    star.rotation.z = hit ? u * 7 : 0.1 * Math.sin(u * 4)
    halo.scale.setScalar(hit ? 1.06 : 1.85 - 0.85 * u)
  }
  function update(a, hands, dt, dash, enabled, seat, wing, playing = false) {
    notice.position.y = playing ? -0.34 : 0.315
    const c = a.ref
    target.visible = false
    if (c && (c !== ride || c.laps !== lastLap)) reset(c, enabled)
    frame.visible = !!c && dash
    if (timer > 0) timer -= dt
    notice.visible = timer > 0
    if (!c) return
    if (enabled) play(c, hands, dt)
    if (!dash) return
    // Bolt the wing display to the inboard rail, leaving open air below the rider.
    frame.position.set(-wing * 0.57, wing ? -0.251 : -0.384, wing ? -1.18 : -1.203)
    frame.rotation.set(wing ? -0.19 : -0.29, wing * 0.44, 0, 'YXZ')
    lastUpdate -= dt
    if (lastUpdate > 0) return
    lastUpdate = 0.112
    const s = c.rowAt(seat * 6),
      i = c.idxAt(s)
    const speed = Math.round(c.v * 3.6),
      gforce = c.loadAt(i).toFixed(1)
    if (c.race) {
      const [headline, detail] = c.race.hud(true)
      const key = [headline, detail, speed].join()
      if (last === key) return
      last = key
      display.material.write((g, w, h) => {
        const hot = c.race.open
        g.fillStyle = hot ? '#ffbe21' : '#100f1d'
        g.fillRect(0, 0, w, h)
        words(g, headline.toUpperCase(), 320, 61, 66, hot ? '#150c10' : '#ffda83', 598)
        words(g, detail, 320, 124, 43, hot ? '#150c10' : '#fff', 595)
        words(g, speed + ' KM/H     •     ' + gforce + ' G', 320, 179, 32, hot ? '#501b00' : '#8aeeff', 570)
      })
      return
    }
    const phase = c.phaseAt(i)
    const info =
      (c.summit && (phase === 'lift' || phase === 'dive' || phase === 'summit')
        ? Math.round((c.P[i].y - 3) / 0.3048) + ' FT'
        : '') ||
      (phase === 'edge' ? 'DROP ' + Math.ceil(c.hold) : '') ||
      phase.toUpperCase() ||
      (c.hold > 0
        ? 'GO IN ' + Math.ceil(c.hold)
        : c.floating(i)
          ? 'ZERO G'
          : c.onLift(c.idxAt(c.s))
            ? 'LIFT'
            : c.backwards && i < c.iCrest
              ? 'REVERSE'
              : enabled
                ? '★ ' + score + '/' + total
                : 'LAP ' + (c.laps + 1))
    const progress = Math.round(clamp((s - c.sStop) / (c.L - c.sStop), 0, 1) * 36)
    const key = [speed, gforce, info, progress].join()
    if (last === key) return
    last = key
    display.material.write((g, w, h) => {
      const ink = g.createLinearGradient(0, 0, 0, h)
      ink.addColorStop(0, '#142433')
      ink.addColorStop(0.63, '#060f19')
      ink.addColorStop(1, '#112136')
      g.fillStyle = ink
      g.fillRect(0, 0, w, h)
      for (const x of [207, 407]) {
        g.fillStyle = '#425063'
        g.fillRect(x, 51, 2, 126)
      }
      for (let i = 0; i < 36; i++) {
        g.fillStyle = i < progress ? (i > 28 ? '#ff613c' : '#60efd7') : '#223953'
        g.fillRect(i * 17.72 + 3, 7, 14, 14)
      }
      words(g, speed, 104, 100, 95, '#fff', 190)
      words(g, gforce, 310, 100, 82, '#7af9eb', 170)
      words(g, info, 515, 103, 52, '#ffcd57', 218)
      words(g, 'KM/H', 104, 170, 31, '#afd3ef')
      words(g, 'G-FORCE', 310, 170, 31, '#afd3ef')
      words(g, ['FRONT', 'MIDDLE', 'BACK'][seat], 515, 170, 31, '#afd3ef')
    })
  }
  return {
    update,
    reset,
    announce,
    hide,
    get notice() {
      return notice.visible
    },
    state: () => ({
      score,
      total,
      best,
      side,
      hit,
      visible: target.visible,
      display: frame.visible,
      notice: notice.visible ? intro : '',
    }),
  }
}

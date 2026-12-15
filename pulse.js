import * as T from './assets/three.module.min.js'
import { V, tau, mesh, group, box, drum, hoop, label, chrome, leather, iron, weld } from './models.js'
import { beatTime, pulseCity, train } from './pulse-city.js'

const sides = ['left', 'right'],
  colors = [0x20eafa, 0xff368d]
const ink = (color) => new T.MeshBasicMaterial({ color })
const stageX = 12200
const { clamp } = T.MathUtils
// One bar is four beats. A dot is a rest, B is a simultaneous accent.
const verse = ['L.R.', 'L.R.', 'R.L.', 'L.R.', 'LLR.', 'RRL.', 'LRLR', 'L.R.']
const chorus = ['LRLR', 'LLR.', 'RLRL', 'B.R.', 'RLLR', 'L.RR', 'LRLR', 'B..B']
const bridge = ['L...', 'R...', 'L.R.', 'B...', 'R.L.', 'R.L.', 'LLRR', 'LRL.']
const outro = ['R.L.', 'LRLR', 'B..B', '....']
const phrases = ['....', '....', ...verse.slice(0, 6), ...chorus, ...bridge, ...chorus, ...outro]
export function scoreChart(expert) {
  const notes = []
  function add(beat, side) {
    notes.push({ beat, side, at: beat * beatTime, result: '' })
  }
  for (const [i, c] of [...phrases.join('')].entries()) {
    for (let s = 0; s < 2; s++) if (c === 'LR'[s] || c === 'B') add(i, s)
    if (expert && i >= 12 && i < 139 && c !== 'B' && (i % 2 === 1 || c === '.'))
      add(i + 0.5, i % 4 === 1 ? 0 : 1)
  }
  return notes
}

function consoleScreen(parent) {
  const panel = group(parent, 0, -0.286, -0.96)
  panel.rotation.x = -0.29
  box(panel, iron, 0, 0, 0, 0.527, 0.214, 0.04)
  for (const s of [-1, 1]) {
    box(panel, chrome, s * 0.255, 0, 0, 0.015, 0.202, 0.05)
    box(panel, ink(colors[(s + 1) / 2]), s * 0.239, 0, 0.022, 0.009, 0.182, 0.006)
  }
  const display = label(832, 336, () => {})
  mesh(panel, new T.PlaneGeometry(0.465, 0.188), display, 0, 0, 0.024)
  let last = ''
  return (r, xr) => {
    const ready = r.phase === 'ready',
      done = r.phase === 'finish'
    const key = [
      r.phase,
      r.level,
      r.strokes,
      r.score,
      r.combo,
      r.feedback,
      r.medal,
      r.best,
      xr,
      Math.floor(r.beat * 2),
    ].join()
    if (last === key) return
    last = key
    display.write((g, w, h) => {
      g.fillStyle = '#070e22'
      g.fillRect(0, 0, w, h)
      const yellow = '#ffce64',
        ice = '#5ef7ff'
      function print(text, y, size, color = '#fff') {
        g.font = '900 ' + size + 'px Arial'
        g.fillStyle = color
        g.textBaseline = 'middle'
        g.textAlign = 'center'
        g.fillText(text, w / 2, y, w - 40)
      }
      if (ready) {
        print('PULSE   /   ' + r.level, 49, 53, ice)
        print(xr ? 'Pull trigger to start' : 'Start the track', 136, 79)
        print(
          xr
            ? r.strokes
              ? 'Drum down or use triggers'
              : 'Use left and right triggers'
            : 'D + K keys or tap each side',
          226,
          51,
          yellow,
        )
        print(r.best ? 'Best  ' + r.best + '   /   ' + r.bestMedal : 'NEON TIDE    •    128 BPM', 298, 40)
      } else if (done) {
        print(r.medal + '    /    ' + r.score + ' PTS', 54, 58, yellow)
        print(r.hits + ' / ' + r.total + '   •   ' + r.longest + ' streak', 144, 62)
        print('BEST  ' + r.best + '    /    ' + r.level, 218, 48, ice)
        print(xr ? 'Trigger to retry' : 'Tap to retry', 292, 47)
      } else {
        const countdown = Math.ceil(8 - r.beat)
        print(
          countdown > 0 ? 'START IN   ' + countdown : r.feedback || (r.combo >= 12 ? 'OVERDRIVE' : r.section),
          60,
          65,
          yellow,
        )
        print(countdown > 0 ? 'Match each color' : r.score + '   PTS', 156, 83)
        print(countdown > 0 ? 'Hit on the ring' : r.combo + ' STREAK     ×' + r.multiplier, 254, 53, ice)
        g.fillStyle = '#313452'
        g.fillRect(30, 307, w - 60, 12)
        g.fillStyle = '#ff5198'
        g.fillRect(30, 307, ((w - 60) * r.beat) / 144, 12)
      }
    })
  }
}
function instrument(parent, s) {
  const tint = ink(colors[s]),
    white = ink(0xfffbf0),
    sign = s ? 1 : -1
  // Independent pads are canted toward the player, with notes sliding
  // down the light guides. The rings mark the exact judgment plane.
  const pad = group(parent, sign * 0.338, -0.265, -0.648)
  pad.rotation.set(-0.43, -sign * 0.19, 0, 'YXZ')
  const body = group(pad)
  body.rotation.x = Math.PI / 2
  drum(body, leather, 0, -0.025, 0, 0.145, 0.067, 0.139, 48)
  hoop(body, chrome, 0, -0.028, 0, 0.145, 0.008, 48)
  hoop(body, tint, 0, 0.013, 0, 0.135, 0.009, 48)
  hoop(body, tint, 0, -0.047, 0, 0.14, 0.004, 48)
  for (let j = 0; j < 12; j++) {
    const a = (tau * j) / 12
    box(body, chrome, 0.146 * Math.cos(a), -0.015, 0.146 * Math.sin(a), 0.013, 0.038, 0.013)
  }
  const face = label(320, 320, (g, w, h) => {
    const tone = s ? '#ff408f' : '#25e5ff'
    g.fillStyle = s ? '#591738' : '#064362'
    g.fillRect(0, 0, w, h)
    g.fillStyle = tone
    for (let i = 0; i < 320; i += 12)
      for (let j = 0; j < 320; j += 12) {
        g.globalAlpha = 0.22
        g.fillRect(i, j, 4, 4)
      }
    g.globalAlpha = 1
    g.lineWidth = 5
    g.strokeStyle = tone
    g.beginPath()
    g.arc(160, 160, 137, 0, tau)
    g.stroke()
    g.font = 'italic 900 137px Arial'
    g.fillStyle = '#fff'
    g.textAlign = 'center'
    g.fillText(s ? 'R' : 'L', 156, 210)
  })
  mesh(pad, new T.CircleGeometry(0.132, 48), face, 0, 0, 0.012)
  const ripple = mesh(
    pad,
    new T.RingGeometry(0.125, 0.14, 42),
    new T.MeshBasicMaterial({
      color: colors[s],
      transparent: true,
      depthWrite: false,
    }),
    0,
    0,
    0.024,
  )
  const sparks = new T.InstancedMesh(new T.BoxGeometry(), ink(0xffe292), 14)
  pad.add(sparks)
  sparks.frustumCulled = false
  const matrix = new T.Matrix4(),
    rotation = new T.Matrix4()
  const notes = []
  for (let j = 0; j < 6; j++) {
    const n = group(parent)
    mesh(n, new T.CircleGeometry(0.093, 32), tint)
    mesh(n, new T.RingGeometry(0.078, 0.087, 32), white, 0, 0, 0.004)
    const center = box(n, white, 0, 0, 0.006, 0.06, 0.06, 0.006)
    center.rotation.z = Math.PI / 4
    box(n, tint, 0, 0.125, -0.008, 0.023, 0.09, 0.008)
    notes.push(n)
  }
  return (chart, index, time, flash, ready, hit) => {
    let j = 0
    if (!ready)
      for (let k = index; k < chart.length && j < notes.length; k++) {
        const note = chart[k],
          d = (note.at - time) / beatTime
        if (d > 3) break
        if (note.side !== s || note.result) continue
        const u = d / 3,
          n = notes[j++]
        n.visible = true
        n.position.copy(pad.position)
        n.position.z += 0.037 - 0.23 * u - 0.46 * u * u
        n.position.x += sign * u * 0.23
        n.position.y += 0.764 * u
        n.scale.setScalar(clamp((1 - u) * 7, 0.03, 1) * (1 + u * 0.56))
        n.rotation.copy(pad.rotation)
      }
    while (j < notes.length) notes[j++].visible = false
    sparks.visible = hit && flash > 0
    if (sparks.visible) {
      for (let i = 0; i < sparks.count; i++) {
        const a = (tau * i) / sparks.count
        const radius = 0.132 + (0.06 + (i % 4) * 0.017) * (1 - flash)
        matrix.makeScale(0.031 * flash, 0.007, 0.007)
        matrix.premultiply(rotation.makeRotationZ(a))
        matrix.setPosition(radius * Math.cos(a), radius * Math.sin(a), 0.045)
        sparks.setMatrixAt(i, matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    }
    ripple.visible = flash > 0
    ripple.material.opacity = flash
    ripple.scale.setScalar(1 + 0.58 * (1 - flash))
    face.color.setRGB(1 + flash * 2, 1 + flash * 2, 1 + flash * 2)
  }
}

function cockpit(parent) {
  const shell = group(parent)
  const body = ink(0x191838)
  box(shell, leather, 0, -0.74, 0.05, 0.83, 0.19, 1)
  box(shell, body, 0, -0.49, -0.82, 1.07, 0.17, 0.46)
  box(shell, iron, 0, -0.71, -0.77, 1.09, 0.39, 0.38)
  box(shell, iron, 0, -0.409, -1.012, 0.136, 0.135, 0.054)
  for (const s of [-1, 1]) {
    const mat = ink(colors[(s + 1) / 2])
    box(shell, body, s * 0.558, -0.53, -0.21, 0.14, 0.48, 1.62)
    box(shell, mat, s * 0.558, -0.275, -0.21, 0.07, 0.012, 1.62)
    box(shell, mat, s * 0.31, -0.43, -0.566, 0.46, 0.011, 0.02)
    box(shell, chrome, s * 0.32, -0.37, -0.778, 0.059, 0.24, 0.06)
    for (let j = 0; j < 6; j++)
      box(shell, mat, s * (0.026 + j * 0.023), -0.397, -0.757, 0.013, 0.015, 0.08 + j * 0.018)
  }
  weld(shell)
  const display = consoleScreen(parent)
  const pads = [instrument(parent, 0), instrument(parent, 1)]
  return (r, xr, chart, index, time, flash, hit) => {
    display(r, xr)
    pads.forEach((draw, i) => draw(chart, index, time, flash[i], r.phase !== 'playing', hit[i]))
  }
}

export function createPulse(scene, fx, haptic) {
  const root = group(scene, stageX)
  const seat = group(root),
    draw = cockpit(seat),
    city = pulseCity(root)
  const storage = 'coasterland.pulse.v1'
  let records = {}
  try {
    records = JSON.parse(localStorage.getItem(storage)) || {}
  } catch {}
  let expert = false,
    strokes = true,
    chart,
    index,
    phase,
    time,
    score,
    combo,
    longest,
    hits,
    perfect,
    feedback,
    until,
    medal,
    speed,
    ending
  const hit = [false, false],
    flash = [0, 0],
    high = [null, null],
    down = [false, false],
    last = [0, 0]
  const level = () => (expert ? 'EXPERT' : 'ARCADE')
  const multiplier = () => (combo >= 12 ? 3 : combo >= 5 ? 2 : 1)
  function reset() {
    chart = scoreChart(expert)
    phase = 'ready'
    time = index = score = combo = longest = hits = perfect = until = speed = ending = 0
    feedback = medal = ''
    flash.fill(0)
    last.fill(-2)
    high.fill(null)
    down.fill(false)
  }
  reset()
  function tell(s) {
    feedback = s
    until = time + 0.34
  }
  function strike(side, gesture = false) {
    if (phase !== 'playing') {
      if (gesture) return
      if (phase === 'finish') reset()
      phase = 'playing'
      haptic(0.3, 70)
      return
    }
    if (time - last[side] < 0.118) return
    last[side] = time
    const window = expert ? 0.125 : 0.185
    let target,
      error = window
    for (let i = index; i < chart.length; i++) {
      const n = chart[i],
        diff = Math.abs(n.at - time)
      if (n.at - time > window) break
      if (!n.result && n.side === side && diff <= error) {
        target = n
        error = diff
      }
    }
    hit[side] = !!target
    flash[side] = target ? 1 : 0.51
    fx('drum', side ? 0.57 : -0.57, target ? 1 : 0.49)
    haptic(target ? 0.46 : 0.13, target ? 61 : 22, sides[side])
    if (!target) {
      if (time > 8 * beatTime - window && index < chart.length) {
        combo = 0
        tell('OFF BEAT')
      }
      return
    }
    target.result = error < 0.081 ? 'PERFECT' : 'GOOD'
    hits++
    const precise = target.result === 'PERFECT'
    if (precise) perfect++
    combo++
    longest = Math.max(combo, longest)
    score += (precise ? 150 : 100) * multiplier()
    if (combo === 12) {
      fx('surge')
      tell('OVERDRIVE')
    } else tell(target.result + '  +' + (precise ? 150 : 100) * multiplier())
  }
  function gestures(hands) {
    // A short downstroke from any comfortable height. Rearm only after a
    // distinct upward recovery, so holding a hand low never auto-plays.
    for (let s = 0; s < 2; s++) {
      const h = hands.find((h) => h.source && h.side === sides[s])
      const grip = h?.grip.visible ? h.grip : h?.c
      if (!grip?.visible) {
        high[s] = null
        continue
      }
      const y = grip.position.y
      if (high[s] == null) high[s] = y
      if (down[s]) {
        high[s] = Math.min(high[s], y)
        if (y - high[s] > 0.063) {
          down[s] = false
          high[s] = y
        }
      } else {
        high[s] = Math.max(high[s], y)
        if (high[s] - y > 0.063) {
          down[s] = true
          high[s] = y
          strike(s, true)
        }
      }
    }
  }
  function finish() {
    phase = 'finish'
    const ratio = hits / chart.length
    medal = ratio >= 0.92 ? 'GOLD' : ratio >= 0.75 ? 'SILVER' : ratio >= 0.5 ? 'BRONZE' : 'FINISH'
    const old = records[level()]
    records[level()] = {
      score: Math.max(old?.score || 0, score),
      medal: hits >= (old?.hits || 0) ? medal : old.medal,
      hits: Math.max(hits, old?.hits || 0),
    }
    try {
      localStorage.setItem(storage, JSON.stringify(records))
    } catch {}
    fx(ratio >= 0.5 ? 'prize' : 'score')
    haptic(0.4, 210)
  }
  function step(dt, hands, xr) {
    if (phase === 'finish') {
      ending += dt
      return
    }
    if (phase !== 'playing') return
    time = Math.min(time + dt, 144 * beatTime)
    for (let s = 0; s < 2; s++) flash[s] = Math.max(0, flash[s] - dt * 4)
    if (xr && strokes) gestures(hands)
    while (index < chart.length) {
      const n = chart[index]
      if (!n.result) {
        if (time - n.at <= (expert ? 0.125 : 0.185)) break
        combo = 0
        n.result = 'MISS'
        tell('MISS')
      }
      index++
    }
    if (time >= 144 * beatTime) finish()
  }
  function state() {
    const beat = time / beatTime
    const record = records[level()]
    const notes = []
    for (let j = index; j < chart.length && notes.length < 6; j++) {
      const n = chart[j]
      if (n.result) continue
      notes.push({ hand: sides[n.side], at: n.at, in: +(n.at - time).toFixed(4) })
    }
    return {
      phase,
      strokes,
      level: level(),
      time: +time.toFixed(5),
      beat,
      notes,
      score,
      hits,
      perfect,
      total: chart.length,
      medal,
      combo,
      longest,
      multiplier: multiplier(),
      feedback: time < until ? feedback : '',
      best: record?.score || 0,
      bestMedal: record?.medal || '',
      section:
        beat < 32
          ? 'ASCENT'
          : beat < 48
            ? 'DROP'
            : beat < 64
              ? 'LOOP'
              : beat < 96
                ? 'SKYLINE'
                : beat < 108
                  ? 'DIVE'
                  : beat < 122
                    ? 'ROLL'
                    : 'FINALE',
    }
  }
  function pose(rig, xr, comfort, aspect) {
    const r = state()
    const f = train(r.beat, comfort)
    speed = f.speed
    seat.position.copy(f.p)
    seat.quaternion.copy(f.q)
    rig.position.copy(f.p)
    rig.position.x += stageX
    rig.quaternion.copy(f.q)
    if (!xr && aspect < 0.98)
      rig.position.add(V(0, 0.04, Math.min(1.3, 0.56 / aspect - 0.51)).applyQuaternion(f.q))
    draw(r, xr, chart, index, time, flash, hit)
    city(r.beat, f.p, combo, ending, comfort)
  }
  return {
    root,
    reset,
    step,
    strike,
    state,
    pose,
    switchLevel() {
      expert = !expert
      reset()
    },
    resetHands() {
      high.fill(null)
      down.fill(false)
    },
    toggleStrokes() {
      strokes = !strokes
    },
    get strokes() {
      return strokes
    },
    get expert() {
      return expert
    },
    get speed() {
      return speed
    },
    get audioTime() {
      return phase === 'playing' ? time : null
    },
    get complete() {
      return phase === 'finish' && hits >= chart.length / 2
    },
  }
}

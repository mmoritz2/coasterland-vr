import * as T from './assets/three.module.min.js'
import { V, tau, mesh, group, box, oval, rod, label, iron, chrome, leather, finish, weld } from './models.js'
import { lagoon } from './lagoon.js'

const { clamp, lerp, smoothstep } = T.MathUtils
const X = 8200,
  span = 150,
  end = 18 * span + 120
// The flight corridor has a smooth centreline and two independent pilot
// axes. Keep the lowest reachable path above the sea, even in a dive.
const east = (d) => 88 * Math.sin(d * 0.0026) - 31 * Math.sin(d * 0.0052)
const height = (d) =>
  192 -
  146 * smoothstep(d, 70, 740) +
  119 * smoothstep(d, 940, 1530) -
  132 * smoothstep(d, 1630, 2280) +
  19 * smoothstep(d, 2480, end)
const route = (d) => V(east(d), height(d), -d)
const gates = [
  [0, 0],
  [0.46, 0.04],
  [-0.44, 0.28],
  [-0.52, -0.46],
  [0.19, -0.62],
  [0.62, 0.03],
  [0.27, 0.69],
  [-0.53, 0.4],
  [-0.62, -0.48],
  [0.08, -0.57],
  [0.69, -0.18],
  [0.33, 0.55],
  [-0.57, 0.65],
  [-0.72, -0.08],
  [-0.16, -0.8],
  [0.66, -0.63],
  [0.54, 0.43],
  [0, 0],
].map(([x, y], i) => ({ d: (i + 1) * span, x: x * 31, y: y * 22 }))
const key = 'coasterland.slipstream.v1'
const medals = ['FINISH', 'BRONZE', 'SILVER', 'GOLD']
const lit = (color) => new T.MeshBasicMaterial({ color })
const paint = finish(0xf84112, 0.41, 0.22),
  white = finish(0xfff4cd),
  amber = lit(0xffb629),
  ice = lit(0x5dfff0)

function solid(parent, mat, rows) {
  const p = [],
    idx = []
  const sides = 16
  rows.forEach(([z, y, w, h], j) => {
    for (let k = 0; k < sides; k++) {
      const a = (tau * k) / sides
      p.push(w * Math.sin(a), y + h * Math.cos(a), z)
      const i = j * sides + k,
        b = j * sides + ((k + 1) % sides)
      if (j) idx.push(i - sides, b, i, i - sides, b - sides, b)
    }
  })
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geometry.setIndex(idx)
  geometry.computeVertexNormals()
  return mesh(parent, geometry, mat)
}
function airframe(parent, rival) {
  const body = group(parent)
  const hull = rival ? finish(0xffb21e) : paint
  const flaps = []
  solid(body, hull, [
    [3.8, -0.51, 0.04, 0.08],
    [2.8, -0.57, 0.16, 0.17],
    [0.84, -0.62, 0.62, 0.48],
    [0, -0.91, 0.75, 0.19],
    [-0.98, -0.86, 0.59, 0.21],
    [-1.32, -0.76, 0.54, 0.27],
    [-2.67, -0.91, 0.18, 0.18],
    [-2.94, -0.95, 0.014, 0.02],
  ])
  if (rival) oval(body, iron, 0, -0.27, -0.09, 0.57, 0.46, 1.08)
  else {
    box(body, iron, 0, -0.673, -0.43, 1.19, 0.11, 1.45)
    for (const s of [-1, 1]) {
      box(body, leather, s * 0.488, -0.586, -0.46, 0.175, 0.227, 1.27)
      for (let i = 0; i < 4; i++) {
        const button = box(
          body,
          i === 2 ? ice : iron,
          s * 0.452,
          -0.453,
          -0.36 - i * 0.116,
          0.094,
          0.054,
          0.076,
        )
        button.rotation.x = 0.24
      }
    }
    oval(body, leather, 0, -0.55, 0.36, 0.48, 0.36, 0.48)
    box(body, leather, 0, -0.22, 0.44, 0.84, 1, 0.2)
    oval(body, leather, 0, 0.05, 0.4, 0.26, 0.25, 0.12)
  }
  const fin = oval(body, hull, 0, -0.14, 3, 0.058, 0.92, 0.45)
  fin.rotation.x = 0.47
  oval(body, white, 0, -0.5, 3.16, 1.55, 0.062, 0.4)
  for (const s of [-1, 1]) {
    const wing = group(body)
    wing.rotation.z = s * 0.092
    const blade = group(wing, s * 2.62, -0.92, 0.18)
    blade.rotation.y = -s * 0.29
    // Tapered airfoil, tip fins, flap hinges and painted leading edges.
    const main = oval(blade, hull, 0, 0, 0, 3.08, 0.115, 0.84)
    main.rotation.x = 0.016
    oval(blade, white, s * 1.78, 0.011, 0, 0.21, 0.103, 0.704)
    oval(blade, white, s * 1.46, 0.01, 0, 0.085, 0.109, 0.753)
    oval(blade, iron, s * 0.56, -0.012, 0.51, 1.93, 0.097, 0.236)
    const flap = group(null, s * 3.25, -0.6, 0.97)
    flap.rotation.y = -s * 0.26
    oval(flap, white, 0, 0, 0.081, 1.41, 0.059, 0.206)
    flaps.push(flap)
    const tip = oval(blade, hull, s * 2.88, 0.23, 0, 0.08, 0.46, 0.26)
    tip.rotation.z = -s * 0.35
    oval(blade, s < 0 ? ice : amber, s * 3.02, 0.6, 0, 0.068, 0.104, 0.12)
    rod(body, chrome, [s * 0.53, -0.45, 0.09], [s * 2.84, -0.61, -0.11], 0.035)
    oval(body, hull, s * 0.565, -0.483, -0.023, 0.118, 0.164, 1.28)
    oval(body, leather, s * 0.514, -0.35, -0.012, 0.074, 0.063, 1.073)
    for (let j = 0; j < 6; j++) oval(body, chrome, s * 0.518, -0.285, 0.28 - 0.189 * j, 0.012, 0.006, 0.012)
    const jet = group(body, s * 1.43, -0.74, -0.14)
    oval(jet, iron, 0, 0, 0, 0.24, 0.25, 1.13)
    oval(jet, hull, 0, 0.04, -0.08, 0.242, 0.228, 1.01)
    mesh(jet, new T.TorusGeometry(0.194, 0.04, 6, 24), chrome, 0, 0.02, -0.691)
    oval(jet, leather, 0, 0.02, -0.69, 0.195, 0.195, 0.045)
    mesh(jet, new T.TorusGeometry(0.161, 0.019, 5, 24), rival ? amber : ice, 0, 0, 0.751)
    for (let j = 0; j < 5; j++) box(jet, iron, 0, 0.255 - j * 0.001, -0.295 + j * 0.079, 0.161, 0.018, 0.034)
    if (!rival) {
      rod(body, iron, [s * 0.47, -0.49, -0.4], [s * 0.383, -0.249, -1.06], 0.032)
      rod(body, chrome, [s * 0.5, -0.426, -0.6], [s * 0.397, -0.32, -1.035], 0.015)
    }
  }
  weld(body)
  body.add(...flaps)
  return (roll) => {
    flaps[0].rotation.x = -roll * 0.65
    flaps[1].rotation.x = roll * 0.65
  }
}
function instruments(parent) {
  const panel = group(parent, 0, -0.405, -1.066)
  panel.rotation.x = -0.335
  box(panel, iron, 0, 0, -0.052, 0.818, 0.27, 0.116)
  box(panel, leather, 0, 0, 0.003, 0.78, 0.25, 0.022)
  for (const s of [-1, 1]) {
    box(panel, chrome, s * 0.398, 0, 0, 0.022, 0.242, 0.015)
    for (let j = 0; j < 3; j++)
      box(panel, j === 0 ? ice : amber, s * 0.387, 0.063 - j * 0.052, 0.015, 0.009, 0.024, 0.008)
  }
  weld(panel)
  const display = label(896, 270, () => {})
  const touch = matchMedia('(pointer: coarse)').matches
  mesh(panel, new T.PlaneGeometry(0.747, 0.225), display, 0, 0, 0.019)
  let last = ''
  return (r, xr) => {
    const ready = r.phase === 'ready',
      done = r.phase === 'finish'
    const k = [
      r.phase,
      r.speed,
      r.gate,
      r.hits,
      r.remaining,
      r.charges,
      r.feedback,
      r.lead,
      r.control,
      r.aimX,
      r.aimY,
      xr,
    ].join()
    if (k === last) return
    last = k
    display.write((g, w, h) => {
      const cyan = '#6cffe1',
        gold = '#ffd069'
      function text(value, x, y, size, color = '#fff', max = w - 42) {
        g.fillStyle = color
        g.font = '900 ' + size + 'px Arial'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(value, x, y, max)
      }
      g.fillStyle = '#07182b'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#16465a'
      g.fillRect(0, 0, w, 68)
      if (ready || done) {
        const record = r.fastest
          ? 'BEST   ' + r.bestMedal + '    /    ' + r.fastest.toFixed(2) + ' s    /    ' + r.best + ' pts'
          : 'SLIPSTREAM    /    AIR RACE'
        text(
          done ? (r.won ? '1ST' : '2ND') + '    /    ' + r.medal + '    /    ' + r.hits + ' RINGS' : record,
          448,
          36,
          44,
          gold,
        )
        text(
          done
            ? r.time.toFixed(2) + ' s   •   ' + r.score + ' pts'
            : xr
              ? r.control === 'stick'
                ? 'Trigger to launch'
                : 'Hold hands level, pull trigger'
              : 'Ready for launch',
          448,
          122,
          61,
        )
        text(
          done
            ? 'Best ' +
                r.best +
                '    •    ' +
                (xr ? 'Trigger to retry' : touch ? 'Tap Fly again' : 'Space to retry')
            : xr
              ? r.control === 'stick'
                ? 'Steer with either thumbstick'
                : 'Tilt to steer   •   Lift or lower both hands'
              : touch
                ? 'Drag to steer   •   Tap to boost'
                : 'Arrows to steer   •   Space to boost',
          448,
          211,
          42,
          cyan,
        )
        return
      }
      text(
        r.feedback || (r.finalStretch ? 'FINISH' : 'RING ' + r.gate) + '   /   ' + r.remaining + ' M',
        449,
        35,
        41,
        gold,
      )
      text(r.speed, 129, 139, 84)
      text('KM/H', 132, 225, 35, cyan)
      text(r.hits + '/18', 752, 133, 65, cyan)
      text(r.lead === 0 ? 'TIED' : Math.abs(r.lead) + ' m ' + (r.lead > 0 ? 'ahead' : 'back'), 751, 193, 32)
      for (let i = 0; i < 3; i++) {
        g.fillStyle = i < r.charges ? gold : '#465468'
        g.fillRect(615 + i * 96, 228, 82, 17)
      }
      g.lineWidth = 5
      g.strokeStyle = '#397486'
      g.strokeRect(287, 78, 286, 177)
      g.strokeStyle = cyan
      g.beginPath()
      g.arc(430 + r.targetX * 4, 166 - r.targetY * 3.45, 29, 0, tau)
      g.stroke()
      g.fillStyle = '#fff'
      g.beginPath()
      g.arc(430 + r.aimX * 4, 166 - r.aimY * 3.45, 10, 0, tau)
      g.fill()
    })
  }
}
function raceHoop(scene, gate, i) {
  const root = group(scene)
  root.position.copy(route(gate.d)).add(V(gate.x, gate.y, 0))
  const light = lit(0x6bffe5)
  const rail = new T.TorusGeometry(10.63, 0.45, 8, 64)
  mesh(root, rail, iron)
  mesh(root, new T.TorusGeometry(10.12, 0.26, 7, 64), light)
  const trim = group(root)
  for (let k = 0; k < 12; k++) {
    const spoke = group(trim)
    spoke.rotation.z = (k * tau) / 12
    box(spoke, white, 0, 10.6, 0.2, 0.99, 1.05, 0.69)
    box(spoke, light, 0, 10.6, 0.56, 0.76, 0.85, 0.12)
    if (k % 3 === 0) {
      for (const s of [-1, 1])
        box(spoke, light, s * 0.81, 12.54, 0.04, 0.54, 2.6, 0.55).rotation.z = -s * 0.72
    }
  }
  weld(trim)
  const number = label(384, 112, (g, w, h) => {
    g.fillStyle = '#0a1731'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#fff5c1'
    g.font = '900 82px Arial'
    g.textAlign = 'center'
    g.fillText(i === 17 ? 'LAST' : String(i + 1).padStart(2, '0'), 192, 86)
  })
  mesh(root, new T.PlaneGeometry(7.45, 2.17), number, 0, 13.77, 0.49)
  const core = new T.MeshBasicMaterial({
    color: 0x97ffff,
    transparent: true,
    opacity: 0.86,
    depthWrite: false,
  })
  mesh(root, new T.TorusGeometry(3.98, 0.082, 4, 36), core)
  return (index, d, ok, aim) => {
    root.visible = i >= index - 1 && i <= index + 3 && gate.d - d > -23
    if (!root.visible) return
    core.visible = i === index
    light.color.setHex(
      i < index ? (ok ? 0x53ff89 : 0xff4a28) : i === index ? (aim ? 0x66ff68 : 0xffc21b) : 0x51edff,
    )
  }
}

export function createFlight(scene, fx, pulse) {
  const root = group(scene, X)
  root.visible = false
  const pilot = group(root),
    body = group(pilot),
    rival = group(root)
  const surfaces = airframe(body, false)
  const display = instruments(pilot)
  airframe(rival, true)
  const rings = gates.map((g, i) => raceHoop(root, g, i))
  const world = lagoon(root, route, end)
  let phase,
    d,
    speed,
    time,
    opponent,
    opponentTime,
    index,
    hits,
    chain,
    longest,
    score,
    feedback,
    until,
    charges,
    boost,
    medal,
    lastHit
  let x,
    y,
    dx,
    dy,
    roll,
    tilt,
    turn,
    zero,
    control,
    best = 0,
    fastest = 0,
    bestMedal = '',
    displayAt = 0,
    stickMode = false,
    preferStick = false,
    coast = 0
  const pad = { x: 0, y: 0 }
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    best = Number(saved?.best) || 0
    fastest = Number(saved?.fastest) || 0
    if (medals.includes(saved?.bestMedal)) bestMedal = saved.bestMedal
  } catch {}
  function reset() {
    phase = 'ready'
    d =
      speed =
      coast =
      time =
      opponentTime =
      index =
      hits =
      chain =
      longest =
      score =
      until =
      boost =
      displayAt =
        0
    x = y = dx = dy = pad.x = pad.y = roll = turn = tilt = 0
    opponent = 42
    lastHit = false
    feedback = medal = ''
    charges = 2
    control = preferStick ? 'stick' : ''
    stickMode = preferStick
    zero = null
  }
  reset()
  const hand = (hands, side) => {
    const h = hands.find((h) => h.source && h.side === side)
    if (!h) return
    const pose = h.grip.visible ? h.grip : h.c
    return pose.visible ? pose.position.y : undefined
  }
  function calibrate(hands) {
    const l = hand(hands, 'left'),
      r = hand(hands, 'right')
    zero = l == null || r == null ? null : { angle: l - r, height: (l + r) / 2 }
    stickMode = preferStick || !zero
  }
  function say(message, sec = 1.23) {
    feedback = message
    until = time + sec
    displayAt = 0
  }
  function action(hands) {
    if (phase === 'finish') reset()
    if (phase === 'ready') {
      calibrate(hands)
      phase = 'flying'
      fx('catapult')
      pulse(0.42, 170)
      say('GO!    •    FOLLOW GOLD', 2.1)
      return
    }
    if (boost > 0) return
    if (!charges) {
      say('Fly through a ring to recharge')
      return
    }
    charges--
    boost = 2.45
    say('BOOST!', 1.25)
    fx('nitro')
    pulse(0.46, 180)
  }
  const axis = (v) => Math.sign(v) * clamp((Math.abs(v) - 0.08) / 0.92, 0, 1)
  function input(hands, keys, dt, xr) {
    if (!xr) {
      const h = Number(!!(keys.KeyD || keys.ArrowRight)) - Number(!!(keys.KeyA || keys.ArrowLeft))
      const v = Number(!!(keys.KeyW || keys.ArrowUp)) - Number(!!(keys.KeyS || keys.ArrowDown))
      pad.x = clamp(pad.x + h * dt * 1.43, -1, 1)
      pad.y = clamp(pad.y + v * dt * 1.72, -1, 1)
      control = 'screen'
      return
    }
    let h = 0,
      v = 0
    for (const hand of hands) {
      const axes = hand.source?.gamepad?.axes
      if (!axes?.length) continue
      const a = axes.length >= 4 ? 2 : 0
      if (Math.hypot(axes[a], axes[a + 1]) > Math.hypot(h, v)) {
        h = axes[a]
        v = -axes[a + 1]
      }
    }
    if (Math.hypot(h, v) > 0.17) stickMode = true
    const left = hand(hands, 'left'),
      right = hand(hands, 'right')
    if (stickMode || left == null || right == null || !zero) {
      control = 'stick'
      pad.x = axis(h)
      pad.y = axis(v)
    } else {
      control = 'hands'
      // A 10 cm movement of each hand gives almost full travel.
      pad.x = axis((left - right - zero.angle) / 0.24)
      pad.y = axis(((left + right) / 2 - zero.height) / 0.185)
    }
  }

  function state() {
    const finalStretch = index === gates.length
    const next = gates[index] ?? gates.at(-1)
    return {
      phase,
      control,
      speed: Math.round(speed * 3.6),
      hits,
      gate: Math.min(18, index + 1),
      finalStretch,
      remaining: Math.max(0, Math.ceil((finalStretch ? end : next.d) - d)),
      lead: Math.round(d - opponent),
      won: phase === 'finish' && (!opponentTime || time < opponentTime),
      bestMedal,
      distance: +d.toFixed(2),
      targetX: next.x,
      targetY: next.y,
      aimX: +x.toFixed(2),
      aimY: +y.toFixed(2),
      chain,
      longest,
      score,
      medal,
      time: +time.toFixed(3),
      best,
      fastest,
      charges,
      boost: boost > 0,
      feedback: time < until ? feedback : '',
      complete: phase === 'finish' && hits >= 9,
    }
  }
  function finish() {
    phase = 'finish'
    boost = 0
    const win = !opponentTime || time < opponentTime
    score += Math.round(Math.max(0, 78 - time) * 22) + (win ? 450 : 0)
    medal = hits >= 16 && win ? 'GOLD' : hits >= 13 ? 'SILVER' : hits >= 9 ? 'BRONZE' : 'FINISH'
    best = Math.max(best, score)
    fastest = fastest ? Math.min(fastest, time) : time
    if (medals.indexOf(medal) > medals.indexOf(bestMedal)) bestMedal = medal
    try {
      localStorage.setItem(key, JSON.stringify({ best, fastest, bestMedal }))
    } catch {}
    fx(hits >= 9 ? 'prize' : 'score')
    pulse(0.47, 225)
    say(win ? 'First place' : 'Second place', 10)
  }
  function step(dt, hands, keys, xr) {
    if (!dt) return
    if (phase === 'finish') {
      speed *= Math.exp(-1.3 * dt)
      coast += speed * dt
      roll *= Math.exp(-dt * 3)
      dx = dy = 0
      return
    }
    if (phase !== 'flying') return
    input(hands, keys, dt, xr)
    boost = Math.max(0, boost - dt)
    const desired = 39 + (boost > 0 ? 22 : 0) + clamp((height(d - 4) - height(d + 4)) * 1.8, -4, 6)
    speed = lerp(speed, desired, 1 - Math.exp(-dt * (boost > 0 ? 3.4 : 1.65)))
    const prev = d,
      oldX = x,
      oldY = y
    d += speed * dt
    time += dt
    if (!opponentTime) {
      const previousOpponent = opponent
      opponent += (44.8 + 2 * Math.sin(time * 0.7)) * smoothstep(time, 0, 1.4) * dt
      if (opponent >= end) {
        opponentTime = time - (dt * (opponent - end)) / (opponent - previousOpponent)
        opponent = end
      }
    }
    // Damped lateral and vertical response. Test the exact plane crossing
    // within a frame, so a fast pass cannot skip an active ring.
    dx = lerp(dx, clamp((pad.x * 31 - x) * 3.8, -26, 26), 1 - Math.exp(-dt * 7.8))
    dy = lerp(dy, clamp((pad.y * 22 - y) * 3.8, -21, 21), 1 - Math.exp(-dt * 7.8))
    x += dx * dt
    y += dy * dt
    roll = lerp(roll, -dx * 0.016, 1 - Math.exp(-dt * 4))
    const target = gates[index]
    if (target && d >= target.d) {
      const f = clamp((target.d - prev) / (d - prev), 0, 1)
      const miss = Math.hypot(lerp(oldX, x, f) - target.x, lerp(oldY, y, f) - target.y)
      index++
      lastHit = miss <= 10
      if (lastHit) {
        hits++
        chain++
        longest = Math.max(longest, chain)
        charges = Math.min(charges + 1, 3)
        const center = miss <= 4
        const points = (center ? 200 : 100) + Math.min(chain - 1, 5) * 25
        score += points
        say((center ? 'BULLSEYE' : 'RING') + '   +' + points + '    /    ' + chain + ' STREAK')
        fx('chime', clamp((target.x - x) / 10, -1, 1), chain)
        pulse(center ? 0.45 : 0.27, 110)
      } else {
        chain = 0
        say(index === gates.length ? 'Boost to the finish!' : 'Missed   •   Aim for gold')
        fx('miss')
      }
    }
    if (d >= end) {
      time -= (d - end) / speed
      d = end
      finish()
    }
  }
  function pose(dt, rig, xr, comfort) {
    const direction = route(d + 20).sub(route(d - 20))
    const pitch = Math.atan2(direction.y, 40)
    const yaw = -Math.atan2(direction.x, 40)
    const ease = phase === 'ready' ? 1 : 1 - Math.exp(-dt * 3.1)
    tilt = lerp(tilt, phase === 'finish' ? 0 : pitch * 0.72 + dy * 0.006, ease)
    turn = lerp(turn, yaw - dx * 0.0025, ease)
    pilot.position.copy(route(d + coast))
    pilot.position.x += x
    pilot.position.y += y
    const bank = xr ? (comfort ? 0 : roll * 0.34) : roll * 0.63
    pilot.rotation.set(tilt, turn, bank, 'YXZ')
    body.rotation.z = roll - bank
    surfaces(roll)
    rig.position.copy(pilot.position)
    rig.position.x += X
    rig.quaternion.copy(pilot.quaternion)
    const rd = opponent + coast
    rival.position.copy(route(rd))
    rival.position.x -= 41
    rival.position.y += 3 + Math.sin(time * 1.2) * 1.35
    rival.rotation.set(
      Math.atan2(height(rd + 20) - height(rd - 20), 40),
      -Math.atan2(east(rd + 20) - east(rd - 20), 40),
      0.14 * Math.sin(time * 0.85),
      'YXZ',
    )
    rival.visible = Math.abs(opponent - d) < 570
    if (time >= displayAt || phase !== 'flying') {
      display(state(), xr)
      displayAt = time + 0.07
    }
    const target = gates[index]
    const predicted = target && Math.hypot(x - target.x, y - target.y) < 9.8
    for (const show of rings) show(index, d, lastHit, predicted)
    world(pilot.position, d, time, phase, dt, comfort)
  }
  return {
    root,
    reset,
    action,
    step,
    pose,
    state,
    calibrate,
    toggle(hands) {
      preferStick = !stickMode
      // A controller pointing at the menu is above its neutral height.
      // Reuse the launch pose when returning from thumbstick steering.
      if (!preferStick && !zero) calibrate(hands)
      else stickMode = preferStick
      control = stickMode ? 'stick' : 'hands'
      displayAt = 0
    },
    get stick() {
      return stickMode
    },
    get phase() {
      return phase
    },
    get speed() {
      return speed
    },
    get complete() {
      return phase === 'finish' && hits >= 9
    },
    get boost() {
      return boost > 0
    },
    drag(h, v) {
      pad.x = clamp(h, -1, 1)
      pad.y = clamp(v, -1, 1)
    },
  }
}

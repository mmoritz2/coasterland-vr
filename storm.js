import * as T from './assets/three.module.min.js'
import { V, group, mesh, box, label, iron, chrome, rod, weld } from './models.js'
import { stormTrack, stormPose } from './storm-motion.js?v=dread'
import { stormWorld, car, lit } from './storm-world.js?v=surge'
import { haunting } from './storm-haunt.js?v=surge'
import { stormShield, impact } from './storm-shield.js'
import { shieldEffects } from './shield-effects.js'

const island = 17200
const waves = {
  dreadfall: [0.9, 16, 25, 34, 49, 64, 75, 86, 96, 121, 131, 140, 152, 165.5],
  rift: [1.2, 16, 27, 39, 53],
  howl: [7, 15, 21, 32, 43, 55, 65],
  blackout: [7.5, 24.8, 31.2, 40.4],
  kraken: [4, 14, 24, 34, 44, 54],
}
const cues = {
  dreadfall: [
    [0, 'Dispatch', 'start'],
    [6.7, 'Hold', 'latch'],
    [7.45, 'Brake slip', 'snap'],
    [8.3, 'On the brink', 'latch'],
    [12, '4,000 m dive', 'release'],
    [23, 'Cloud break', 'thunder'],
    [39.4, 'The throat', 'pass'],
    [45, 'Sea skim', 'nitro'],
    [49, 'First loop', 'tension'],
    [63, 'Banked sweep', 'pass'],
    [68, 'Second loop', 'tension'],
    [80, 'Spike launch', 'catapult'],
    [97, 'Last climb', 'thunder'],
    [109, 'Dead end', 'latch'],
    [115, 'Backwards drop', 'reverse'],
    [133, 'Falling blind', 'pass'],
    [144, 'Reverse loop 1', 'nitro'],
    [154, 'Backwards sweep', 'pass'],
    [159, 'Reverse loop 2', 'tension'],
    [169, 'Magnetic brakes', 'brake'],
  ],
  rift: [
    [0, 'Dispatch', 'start'],
    [6.9, 'On the edge', 'latch'],
    [12, 'Free dive', 'release'],
    [30, 'Into the rift', 'pass'],
    [37, 'Sea skim', 'nitro'],
    [39, 'Vertical loop', 'tension'],
    [46, 'Airtime', 'pass'],
    [58, 'Brakes', 'brake'],
  ],
  howl: [
    [0, 'Charge', 'tension'],
    [6, 'Reverse launch', 'reverse'],
    [21, 'Spike', 'latch'],
    [25, 'Nose dive', 'release'],
    [40, 'First loop', 'nitro'],
    [47, 'Airtime', 'pass'],
    [59, 'Second loop', 'tension'],
    [64, 'Brake run', 'brake'],
  ],
  blackout: [
    [0, 'Winch', 'start'],
    [6, 'Doors opening', 'tension'],
    [10, 'Cable slip', 'latch'],
    [12, 'False drop', 'release'],
    [14, 'Emergency lift', 'catapult'],
    [17, 'Hanging', 'latch'],
    [24, 'Free fall', 'release'],
    [37, 'Catch', 'brake'],
    [40, 'Rebound', 'tension'],
    [44, 'Return', 'latch'],
  ],
  kraken: [
    [0, 'Power up', 'start'],
    [10, 'Second swing', 'pass'],
    [20, 'High arc', 'tension'],
    [30, 'Over the top', 'catapult'],
    [40, 'Full swing', 'nitro'],
    [50, 'Last swing', 'pass'],
    [58, 'Brakes', 'brake'],
  ],
}
const sideName = (s) => (s < 0 ? 'LEFT' : 'RIGHT')
const handName = (s) => (s < 0 ? 'left' : 'right')
function display(seat, card) {
  const panel = group(seat, 0, -0.306, -1.064)
  panel.rotation.x = -0.286
  const hardware = group(panel)
  box(hardware, iron, 0, 0, 0, 0.714, 0.242, 0.043)
  const ink = lit(card.tint)
  for (const s of [-1, 1]) {
    box(hardware, ink, s * 0.341, 0, 0.017, 0.012, 0.154, 0.022)
    box(hardware, ink, 0, 0.115 * s, 0.022, 0.632, 0.006, 0.005)
    rod(hardware, chrome, [s * 0.316, -0.108, 0], [s * 0.425, -0.23, 0.29], 0.019)
    for (const k of [-1, 1])
      rod(hardware, chrome, [s * 0.34, k * 0.096, 0.021], [s * 0.34, k * 0.096, 0.029], 0.01, 0.012, 6)
  }
  weld(hardware)
  const screen = label(896, 282, () => {})
  mesh(panel, new T.PlaneGeometry(0.644, 0.203), screen, 0, 0, 0.025)
  let last = ''
  return (r, xr) => {
    const guard = r.shield
    const clash = guard?.active && guard.remaining > 0
    const badge = guard?.unlocked
    const warm = guard?.gold || (!clash && badge)
    const accent = warm ? '#ffd259' : clash && !guard.armed ? '#ff7548' : r.locked ? '#61ffd3' : '#6ceaff'
    ink.color.setHex(warm ? 0xffbb21 : clash ? (guard.armed ? 0x23eaff : 0xff5324) : card.tint)
    const head = r.done
      ? r.medal + '   /   ' + r.score + ' pts'
      : clash
        ? 'SHIELD   ' + guard.number + ' / ' + guard.total + '      ' + guard.remaining.toFixed(1) + ' s'
        : r.stage.toUpperCase() + '    /    ' + r.hits + ' of ' + r.total
    const bottom = r.done
      ? 'BEST  ' + r.best + '   •   ' + (xr ? 'TRIGGER' : 'TAP') + ' TO REPLAY'
      : r.kmh + ' km/h     •     ' + r.altitude + ' m     •     ' + r.score + ' pts'
    const key = head + r.prompt + bottom + r.locked + accent
    if (key === last) return
    last = key
    screen.write((g, w, h) => {
      function print(str, y, font, tint) {
        g.fillStyle = tint
        g.font = '900 ' + font + 'px Arial'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(str, w / 2, y, w - 38)
      }
      g.fillStyle = '#04101a'
      g.fillRect(0, 0, w, h)
      const fill = g.createLinearGradient(0, 0, w, 0)
      fill.addColorStop(0, '#061323')
      fill.addColorStop(0.5, warm ? '#574018' : clash && !guard.armed ? '#85271b' : '#173e53')
      fill.addColorStop(1, '#061323')
      g.fillStyle = fill
      g.fillRect(0, 0, w, 69)
      print(head, 36, 46, accent)
      print(r.prompt, 130, 60, r.locked || (clash && guard.armed) ? accent : '#fff')
      const f = clash ? guard.remaining / impact : r.done ? 1 : r.time / r.duration
      for (let j = 0; j < 40; j++) {
        g.fillStyle = j < 40 * f ? accent : '#1f3242'
        g.fillRect(9 + j * 22, 183, 18, 11)
      }
      print(bottom, 237, 43, '#bdddeb')
    })
  }
}

// Test the gaze and the two independently tracked controller rays in seat
// coordinates. No world-space camera readback or frame of lag on a fast drop.
function aimed(pose, pivot, target) {
  const direction = V(0, 0, -1).applyQuaternion(pose.quaternion).applyQuaternion(pivot.quaternion)
  const origin = pose.position.clone().applyQuaternion(pivot.quaternion).add(pivot.position)
  return direction.dot(target.clone().sub(origin).normalize()) > Math.cos(0.202)
}
export function createStorm(scene, card, fx, pulse) {
  const { key, length } = card,
    dread = key === 'dreadfall',
    rift = key === 'rift',
    howl = key === 'howl',
    tower = key === 'blackout'
  const root = group(scene, island),
    seat = group(root)
  const tracks = rift
    ? [stormTrack(true, -1), stormTrack(true, 1)]
    : howl || dread
      ? [stormTrack(false, 1, dread)]
      : []
  const world = stormWorld(root, card, tracks)
  car(seat, card)
  const haunt = haunting(seat, root, card, tracks[0]),
    panel = display(seat, card)
  const storage = 'coasterland.storm.' + key
  const events = waves[key]
  const shield =
    card.rail &&
    stormShield(key, fx, pulse, (bonus, message) => {
      score += bonus
      say(message, 0.91)
    })
  const drawShield = card.rail && shieldEffects(seat, howl)
  let best = 0
  try {
    best = Number(localStorage.getItem(storage)) || 0
  } catch {}
  let time,
    score,
    medal,
    stage,
    hits,
    misses,
    control,
    target,
    pose,
    speed,
    top,
    lowest,
    peak,
    notice,
    until,
    stepNo,
    encounters,
    done,
    xr,
    scary,
    raised,
    lastBeat,
    renderAt
  const path = () => tracks[control.route === 1 ? 1 : 0]
  const at = (t, comfort) => stormPose(key, path(), T.MathUtils.clamp(t, 0, length), control, comfort)
  function reset() {
    if (shield) shield.reset()
    time = score = hits = misses = speed = top = peak = until = raised = renderAt = 0
    lowest = Infinity
    stepNo = -1
    lastBeat = -1
    control = { route: 0, charge: 0, next: -1, swing: [], release: null, escape: null }
    encounters = events.map((start) => ({
      start,
      side: Math.random() < 0.5 ? -1 : 1,
      age: 0,
      locked: false,
      cleared: 0,
      missed: false,
    }))
    target = null
    done = false
    medal = notice = ''
    stage = cues[key][0][1]
    pose = at(0, false)
    xr = false
    scary = true
  }
  reset()
  function say(msg, sec = 1.1) {
    notice = msg
    until = time + sec
    renderAt = 0
  }
  function repel() {
    target.cleared = Math.max(0.001, target.age)
    target.locked = false
    const pts = target.age < 1.8 ? 300 : 180
    hits++
    score += pts
    say((scary ? 'Repelled  +' : 'Hit  +') + pts)
    fx('ward', target.side * 0.7)
    pulse(0.56, 136, handName(target.side))
  }
  function choice() {
    if (done) return 'retry'
    if (shield && shield.ready()) return 'shield'
    if (dread && time >= 8.3 && time < 12) return 'dive'
    if (dread && time >= 109 && time < 115) return 'escape'
    if (rift && time >= 7 && time < 12) return 'fork'
    if (howl && time < 6 && control.charge < 8) return 'charge'
    if (tower && time >= 17 && time < 24) return 'release'
    if (key === 'kraken' && time % 10 < 2.5 && !control.swing[Math.floor(time / 10)]) return 'pump'
    if (target && !target.cleared && !target.missed) return 'ward'
    return ''
  }
  function trigger(side) {
    const action = choice()
    if (action === 'retry') {
      reset()
      return
    }
    if (action === 'shield') {
      shield.brace()
      renderAt = 0
      return
    }
    if (action === 'ward') {
      if (xr ? target.locked : side === target.side) repel()
      else {
        say(xr ? 'Aim at the target' : 'Other side!', 0.49)
        pulse(0.14, 40)
      }
      return
    }
    if (action === 'dive') {
      control.release = time
      time = 12
      score += 200
      say('Brake released   +200')
    } else if (action === 'escape') {
      control.escape = time
      const bonus = Math.round(100 + (time - 109) * 100)
      score += bonus
      time = 115
      say('Escaped   +' + bonus, 2)
    } else if (action === 'fork') {
      control.route = side
      control.release = time
      time = 12
      score += 300
      say(side < 0 ? 'Furnace tunnel' : 'Death roll', 2)
    } else if (action === 'charge') {
      if (side !== control.next) {
        say('Next   •   ' + sideName(control.next), 0.35)
        return
      }
      control.next *= -1
      control.charge++
      score += 50
      if (control.charge === 8) say('Full power!', 2)
      fx('drum', side * 0.7)
      pulse(0.25, 74, handName(side))
      return
    } else if (action === 'release') {
      control.release = time
      score += Math.round(100 + 50 * (time - 17))
      time = 24
      say('Cable released', 0.77)
    } else if (action === 'pump') {
      control.swing[Math.floor(time / 10)] = time + 0.001
      score += 200
      say('Swing boosted')
      fx('nitro')
    } else return
    pulse(0.47, 158)
    renderAt = 0
  }
  function updateTarget(dt, hands, camera, pivot) {
    const next = encounters.find((n) => time >= n.start && time < n.start + 4.6)
    if (target !== next) {
      target = next
      raised = 0
      if (target) {
        if (scary) fx('whisper', target.side)
        else fx('gold')
        pulse(0.19, 67, handName(target.side))
      }
    }
    if (!target) return
    target.age = time - target.start
    if (target.cleared || target.missed) return
    if (target.age >= 3.15) {
      target.missed = true
      target.locked = false
      misses++
      say(scary ? 'Too close!' : 'Missed', 1.1)
      fx(scary ? 'shriek' : 'miss', target.side * 0.63)
      pulse(scary ? 0.67 : 0.21, 190)
      return
    }
    if (!xr) return
    const d = 10 - 3 * T.MathUtils.smootherstep(target.age, 0, 3)
    const center = V(target.side * 0.415 * d, (0.107 + 0.05 * Math.sin(target.age * 2)) * d, -d)
    target.locked =
      aimed(camera, pivot, center) || hands.some((h) => h.source && h.c.visible && aimed(h.c, pivot, center))
    const hand = hands.find((h) => h.source && h.side === handName(target.side))
    const tracked = hand?.grip.visible ? hand.grip : hand?.c
    raised = tracked?.visible && tracked.position.y > camera.position.y - 0.15 ? raised + dt : 0
    if (raised >= 0.52) repel()
  }
  function step(dt, hands, inXR, camera, pivot, comfort, haunted) {
    xr = inXR
    scary = haunted
    if (done) return
    time = Math.min(length, time + dt)
    if (rift && time >= 12 && !control.route) control.route = -1
    const sequence = cues[key]
    while (stepNo + 1 < sequence.length && time >= sequence[stepNo + 1][0]) {
      const [, label, sound] = sequence[++stepNo]
      stage = label
      fx(sound)
      pulse(sound === 'release' ? 0.63 : 0.23, sound === 'release' ? 235 : 69)
    }
    if (['fork', 'release', 'dive', 'escape'].includes(choice()) || (howl && time >= 21 && time < 25)) {
      const n = Math.floor(time * 1.7 + (dread && time >= 109 ? (time - 109) ** 2 * 0.12 : 0))
      if (n !== lastBeat) {
        fx('heart')
        lastBeat = n
      }
    }
    if (dread && scary && time >= 110 && !control.escape) {
      if (time - dt < 110) fx('growl')
      if (time >= 114.68 && time - dt < 114.68) {
        fx('snap')
        pulse(comfort ? 0.23 : 0.66, 208)
      }
    }
    updateTarget(dt, hands, camera, pivot)
    if (shield) shield.step(time, dt, xr ? hands : null, camera, haunted, comfort)
    pose = at(time, comfort)
    speed = at(time + 0.016, comfort).p.distanceTo(at(time - 0.016, comfort).p) / 0.032
    top = Math.max(top, pose.p.y)
    lowest = Math.min(lowest, pose.p.y)
    peak = Math.max(peak, speed)
    if (time >= length) {
      done = true
      if (shield) shield.finish()
      speed = 0
      medal =
        hits === events.length
          ? 'GOLD'
          : hits >= Math.ceil(events.length * 0.7)
            ? 'SILVER'
            : hits >= 2
              ? 'BRONZE'
              : 'SURVIVED'
      best = Math.max(score, best)
      try {
        localStorage.setItem(storage, String(best))
      } catch {}
      pulse(0.4, 146)
      fx('prize')
    }
  }
  function state() {
    const action = choice()
    const locked = !!target?.locked
    const guard = shield ? shield.state() : undefined
    let prompt = card.name.toUpperCase() + '   /   ' + stage
    if (done)
      prompt = guard
        ? (guard.blocks === guard.total ? '★ STORMBREAKER' : 'Shields ' + guard.blocks + '/' + guard.total) +
          '   •   ' +
          Math.round(peak * 3.6) +
          ' km/h'
        : hits + ' of ' + events.length + '    •    ' + Math.round(peak * 3.6) + ' km/h'
    else if (action === 'shield')
      prompt = guard.gold ? 'SHIELD NOW!' : xr ? 'Hands close or trigger' : 'Tap to shield'
    else if (guard?.armed && guard.remaining > 0) prompt = guard.gold ? 'GOLD SHIELD' : 'Shield up'
    else if (action === 'dive') prompt = (xr ? 'Trigger' : 'Tap') + ' to dive   ' + Math.ceil(12 - time)
    else if (action === 'escape')
      prompt = (xr ? 'Trigger' : 'Tap') + ' to escape   +' + Math.round(100 + (time - 109) * 100)
    else if (action === 'fork') prompt = 'L  Tunnel    /    R  Roll'
    else if (action === 'charge')
      prompt = 'Pull ' + sideName(control.next) + '   •   ' + control.charge + '/8'
    else if (action === 'release') prompt = 'Trigger to drop   ' + Math.ceil(24 - time)
    else if (action === 'pump') prompt = 'Trigger to swing higher!'
    else if (time < until) prompt = notice
    else if (action === 'ward')
      prompt = xr
        ? locked
          ? 'TRIGGER NOW'
          : 'Raise ' + sideName(target.side) + ' or aim'
        : 'Tap ' + sideName(target.side)
    else if (howl && time >= 21 && time < 25) prompt = 'Release in ' + Math.ceil(25 - time)
    else if (time < 4) prompt = rift ? 'Choose at the edge' : 'Stay seated'
    else if (rift && control.route) prompt = control.route < 0 ? 'Furnace tunnel' : 'Death roll'
    else if (tower && time < 17) prompt = 'Cable tension rising'
    else if (key === 'kraken') prompt = 'Boosts   ' + control.swing.filter(Boolean).length + ' / 6'
    else if (guard)
      prompt =
        guard.streak > 1
          ? 'Streak ×' + guard.streak + '    •    ' + guard.blocks + '/' + guard.total
          : 'Shields  ' + guard.blocks + ' / ' + guard.total
    else prompt = 'Best   ' + best + ' pts'
    return {
      time: +time.toFixed(3),
      duration: length,
      done,
      stage,
      action,
      shield: guard,
      prompt,
      route: control.route,
      charge: control.charge,
      next: control.next,
      boosts: control.swing.filter(Boolean).length,
      release: control.release,
      escape: control.escape,
      reverseLoops: dread ? Number(time >= 154) + Number(time >= 169) : 0,
      target: target && !target.missed && !target.cleared ? target.side : 0,
      locked,
      scary,
      hits,
      misses,
      total: events.length,
      kmh: Math.round(speed * 3.6),
      peak: Math.round(peak * 3.6),
      altitude: Math.round(pose.p.y),
      drop: Math.round(top - lowest),
      score,
      best,
      medal,
    }
  }
  function place(rig, comfort, haunted, inXR, hands, pivot) {
    xr = inXR
    seat.position.copy(pose.p)
    seat.quaternion.copy(pose.q)
    rig.position.copy(pose.p)
    rig.position.x += island
    rig.quaternion.copy(pose.q)
    world(pose, time, comfort, speed)
    haunt(time, target, haunted, comfort, xr, control.escape)
    if (shield) shield.render(drawShield, haunted, comfort, inXR ? hands : null, pivot)
    if (time >= renderAt || done) {
      panel(state(), xr)
      renderAt = time + 0.067
    }
  }
  return {
    root,
    reset,
    trigger,
    step,
    state,
    place,
    get speed() {
      return speed
    },
    get reverse() {
      return (howl && time < 21) || (dread && time >= 115 && !done)
    },
    get tunnel() {
      return (
        !!path() &&
        (dread || (rift && control.route === -1)) &&
        pose.d > path().valley - 975 &&
        pose.d < path().valley - 405
      )
    },
    get complete() {
      return done && hits >= 2
    },
    get active() {
      return !done
    },
  }
}

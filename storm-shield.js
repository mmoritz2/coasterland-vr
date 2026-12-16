// These openings are between the existing control prompts and ghost waves.
// Times are ride seconds, so the approach, scoring and animation all pause
// together even when slow motion or an early drop changes the ride clock.
export const strikes = {
  dreadfall: [20.75, 43.8, 58.8, 101.2, 126, 157.2],
  rift: [21.3, 33.4, 46.9],
  howl: [26.45, 37.55, 48.8],
}
export const impact = 3.2
export const perfectWindow = 0.85
export const duration = 4.16

export function shieldRecord(key) {
  if (!strikes[key]) return 0
  try {
    return Number(localStorage.getItem('coasterland.shield.' + key)) || 0
  } catch {
    return 0
  }
}

function gripPosition(hand) {
  if (!hand?.source) return
  const point = hand.grip.visible ? hand.grip : hand.c
  if (point.visible) return point.position
}

export function stormShield(key, fx, pulse, award) {
  const starts = strikes[key]
  let best = shieldRecord(key)
  let index, active, age, armed, held, blocks, perfect, streak, longest, points, last, side, warning
  function reset() {
    index = -1
    blocks = perfect = streak = longest = points = held = 0
    active = warning = false
    last = null
    armed = null
    side = 1
    age = 0
  }
  reset()
  const ready = () => active && age < impact && armed === null
  function brace() {
    if (!ready()) return false
    armed = age
    fx('shieldUp')
    pulse(0.28, 85)
    return true
  }
  function step(time, dt, hands, camera, haunted, comfort) {
    if (!active) {
      if (index + 1 >= starts.length || time < starts[index + 1]) return
      index++
      side = index % 2 ? 1 : -1
      active = true
      armed = null
      held = 0
      warning = false
      fx(haunted ? 'stalk' : 'gold', side * 0.74)
      pulse(0.18, 90, side < 0 ? 'left' : 'right')
    }
    const before = age
    age = time - starts[index]
    if (ready()) {
      if (!warning && age >= impact - perfectWindow) {
        warning = true
        fx('parryCue')
        pulse(0.21, 65)
      }
      if (hands) {
        const left = gripPosition(hands.find((h) => h.side === 'left'))
        const right = gripPosition(hands.find((h) => h.side === 'right'))
        // Use a loose, stationary pose. No collision, clap or sweeping
        // movement is required. Keep it distinct from overhead fireworks.
        const chest = (p) =>
          p &&
          p.y > camera.position.y - 0.57 &&
          p.y < camera.position.y - 0.12 &&
          p.z < camera.position.z - 0.11
        held = chest(left) && chest(right) && left.distanceToSquared(right) < 0.32 ** 2 ? held + dt : 0
        if (held >= 0.13) brace()
      }
    }
    if (before < impact && age >= impact) {
      if (armed !== null) {
        const late = armed >= impact - perfectWindow
        blocks++
        if (late) perfect++
        longest = Math.max(longest, ++streak)
        const bonus = (late ? 600 : 250) + 100 * (streak - 1)
        points += bonus
        last = late ? 'Perfect' : 'Blocked'
        award(bonus, last + '   +' + bonus)
        fx(late ? 'reflect' : 'shieldHit', side * 0.44)
        pulse(comfort ? 0.28 : 0.58, 148)
      } else {
        last = 'Miss'
        streak = 0
        award(0, haunted ? 'Breached!' : 'Missed')
        fx(haunted ? 'bite' : 'miss', side * 0.59)
        pulse(comfort || !haunted ? 0.18 : 0.58, 150)
      }
    }
    if (age >= duration) {
      active = false
      age = 0
    }
  }
  function finish() {
    if (blocks <= best) return
    best = blocks
    try {
      localStorage.setItem('coasterland.shield.' + key, String(best))
    } catch {}
  }
  function state() {
    return {
      active,
      number: index + 1,
      total: starts.length,
      best,
      unlocked: best === starts.length,
      remaining: active ? Math.max(0, +(impact - age).toFixed(3)) : 0,
      armed: active && armed !== null,
      gold: active && (armed ?? age) >= impact - perfectWindow && age < impact,
      blocks,
      perfect,
      streak,
      longest,
      points,
      last,
    }
  }
  return {
    reset,
    step,
    state,
    ready,
    brace,
    finish,
    render(draw, haunted, comfort, hands, pivot) {
      draw(active, age, side, armed, haunted, comfort, hands, pivot)
    },
  }
}

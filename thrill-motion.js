const g = 9.81
const tau = 2 * Math.PI
const loop = (t, duration) => ((t % duration) + duration) % duration
function smooth(x, start, end) {
  const u = Math.min(1, Math.max(0, (x - start) / (end - start)))
  return u * u * (3 - 2 * u)
}

// Fall under gravity, then brake to rest exactly at the lower endpoint.
// Play this same curve in reverse for an elastic launch into a ballistic arc.
function fall(top, bottom, ratio) {
  const air = Math.sqrt((2 * (top - bottom)) / (g * (1 + ratio)))
  const duration = air * (1 + ratio)
  return {
    air,
    duration,
    height(t) {
      return t < air
        ? top - 0.5 * g * Math.max(0, t) ** 2
        : bottom + (0.5 * g * Math.max(0, duration - t) ** 2) / ratio
    },
  }
}
const tease = fall(91, 72, 0.54)
const plunge = fall(131, 2, 0.39)
export const freeFall = {
  height: 131,
  period: 37,
  ghosts: [4.2, 18.5],
  pose(time) {
    const t = loop(time, this.period)
    const yaw = -1.4 * (1 - smooth(t, 0, 13)) + 0.48 * smooth(t, 19, 24.5) - 1.88 * smooth(t, 33.7, 37)
    const tilt =
      -0.24 * (smooth(t, 12, 15) - smooth(t, 18.6, 20)) - 0.56 * (smooth(t, 23.7, 26.8) - smooth(t, 31.7, 34))
    function step(y, phase, message) {
      return { y, yaw, tilt, phase, message }
    }
    if (t < 13) return step(2 + 89 * smooth(t, 0, 13), 'lift', 'Climbing')
    if (t < 16) return step(91, 'locked', 'Hold tight')
    if (t < 16 + tease.air) return step(tease.height(t - 16), 'drop', 'Drop!')
    if (t < 20) return step(tease.height(t - 16), 'brake', 'Caught!')
    if (t < 24.5) return step(72 + 59 * smooth(t, 20, 24.5), 'launch', 'Second launch!')
    if (t < 27.5) return step(131, 'locked', 'Drop in ' + Math.ceil(27.5 - t))
    if (t < 27.5 + plunge.air) return step(plunge.height(t - 27.5), 'drop', 'Free fall!')
    if (t < 27.5 + plunge.duration) return step(plunge.height(t - 27.5), 'brake', 'Magnetic brakes')
    return step(2, 'station', 'Touchdown')
  },
}

// The elastic catch and launch meet with zero velocity at each low point.
// Each successive arc loses energy, then the winch returns the capsule to its cradle.
const hops = []
let clock = 4
for (const [low, high, next] of [
  [3, 142, 12],
  [12, 88, 19],
  [19, 50, 23],
  [23, 33, 25],
]) {
  const up = fall(high, low, 0.36),
    down = fall(high, next, 0.48)
  const apex = clock + up.duration
  clock = apex + down.duration
  hops.push({ up, down, apex, end: clock })
}
export const slingshot = {
  height: 142,
  period: Math.ceil(clock + 8),
  ghosts: [12.6, 13],
  pose(time) {
    const t = loop(time, this.period)
    const tilt =
      tau *
      (smooth(t, hops[1].apex - 3.1, hops[1].apex + 3.1) - smooth(t, hops[0].apex - 3.3, hops[0].apex + 3.3))
    if (t < 4) return { y: 3, tilt, phase: 'locked', message: 'Launch in ' + Math.ceil(4 - t) }
    for (const hop of hops) {
      if (t >= hop.end) continue
      const d = t - hop.apex
      const y = d < 0 ? hop.up.height(-d) : hop.down.height(d)
      if (d < -hop.up.air) return { y, tilt, phase: 'launch', message: 'Launch!' }
      if (d > hop.down.air) return { y, tilt, phase: 'catch', message: 'Rebound' }
      return {
        y,
        tilt,
        phase: 'air',
        message: Math.abs(d) < 1.1 ? 'Weightless' : d < 0 ? 'Going up' : 'Diving',
      }
    }
    return { y: 25 - 22 * smooth(t, clock, clock + 6.5), tilt, phase: 'station', message: 'Winch return' }
  },
}

const blasts = [60, 110, 175].map((h) => fall(h, 3, 0.38))
export const zeroPod = {
  height: 175,
  period: 45,
  ghosts: [7.5, 15],
  pose(time) {
    let t = loop(time, this.period)
    for (const flight of blasts) {
      if (t < 3) return { y: 3, phase: 'locked', message: 'Launch in ' + Math.ceil(3 - t), float: 0 }
      t -= 3
      if (t < 2 * flight.duration) {
        const d = t - flight.duration
        const y = flight.height(Math.abs(d))
        if (d < -flight.air) return { y, phase: 'launch', message: 'Liftoff', float: 0 }
        if (d < flight.air)
          return { y, phase: 'air', message: 'Zero G', float: (d + flight.air) / (2 * flight.air) }
        return { y, phase: 'brake', message: 'Braking', float: 0 }
      }
      t -= 2 * flight.duration
    }
    return { y: 3, phase: 'station', message: 'Touchdown', float: 0 }
  },
}

export const havoc = {
  height: 77,
  period: 64,
  ghosts: [6.3, 14],
  pose(time) {
    const t = loop(time, this.period)
    const u = Math.min(60, Math.max(0, t - 2))
    const ramp = Math.min(u, 60 - u)
    // The drive builds amplitude slowly. Higher harmonics let the arm linger
    // above the axle, then accelerate through the bottom of each swing.
    const a = (tau * u) / 20
    const tilt =
      (((130 * Math.PI) / 180) * smooth(ramp, 0, 21) * (Math.sin(a) + 0.052 * Math.sin(3 * a))) / 0.948
    const spool = (x) => x ** 3 * (1 - x / 2)
    const angle = u < 10 ? 10 * spool(u / 10) : u < 50 ? u - 5 : 50 - 10 * spool((60 - u) / 10)
    const yaw = (angle * 3 * tau) / 50
    if (ramp === 0) return { tilt, yaw, phase: 'station', message: 'Locking seats' }
    if (Math.abs(tilt) > Math.PI / 2) return { tilt, yaw, phase: 'air', message: 'Over the top' }
    if (Math.abs(tilt) < 0.42 && ramp > 13) return { tilt, yaw, phase: 'sweep', message: 'Low pass' }
    return {
      tilt,
      yaw,
      phase: 'swing',
      message: u < 20 ? 'Building speed' : u > 42 ? 'Slowing down' : 'Full swing',
    }
  },
}

import * as T from './assets/three.module.min.js'
import * as C from './assets/cannon-es.js'
import { group, hoop, oval, rod, chrome, ivory, ruby, bulb, weld, V, tau } from './models.js'
import {
  games,
  stand,
  bottles,
  ball,
  canModel,
  rubberDuck,
  basket,
  shadow,
  decorateShelves,
} from './booths.js'
const { sin, cos, PI, hypot } = Math
const clamp = T.MathUtils.clamp
export function record(id) {
  try {
    return Number(localStorage.getItem('coasterland.best.' + id)) || 0
  } catch {
    return 0
  }
}

// The ball and the cans share a 240 Hz rigid-body simulation. The stands have a narrow lip.
function canAlley(play, fx) {
  const cans = [],
    template = canModel()
  for (let rack = -1; rack <= 1; rack++)
    for (let row = 0; row < 3; row++)
      for (let j = 0; j < 3 - row; j++) {
        const x = rack * 1.16 + (j - 1 + row * 0.5) * 0.247
        const y = 1.0185 + row * 0.277
        const m = template.clone()
        play.add(m)
        cans.push({ x, y, m, s: shadow(play, x, 0.881, -2.67, 0.344) })
      }
  let world, orb
  function body(mass, shape, x, y, z) {
    const b = new C.Body({ mass, shape, position: new C.Vec3(x, y, z), linearDamping: 0.01 })
    world.addBody(b)
    return b
  }
  function reset() {
    world = new C.World({ gravity: new C.Vec3(0, -9.81, 0), allowSleep: true })
    world.defaultContactMaterial.friction = 0.48
    world.defaultContactMaterial.restitution = 0.12
    world.solver.iterations = 14
    body(0, new C.Box(new C.Vec3(1.81, 0.061, 0.245)), 0, 0.818, -2.674)
    body(0, new C.Box(new C.Vec3(2.55, 0.05, 1.8)), 0, 0.09, -2.5)
    body(0, new C.Box(new C.Vec3(2.55, 1.65, 0.065)), 0, 1.7, -4.03)
    for (const c of cans) {
      c.body = body(0.087, new C.Cylinder(0.112, 0.112, 0.277, 12), c.x, c.y, -2.67)
      c.body.sleep()
      c.m.position.copy(c.body.position)
      c.m.quaternion.identity()
      c.s.visible = c.y < 1.1
      c.s.position.set(c.x, 0.881, -2.67)
      c.body.addEventListener('collide', (e) => {
        const speed = Math.abs(e.contact.getImpactVelocityAlongNormal())
        if (speed > 0.9) fx('can', c.body.position.x * 0.53, Math.min(1, speed / 5))
      })
      c.fallen = false
    }
    orb = null
  }
  function toss(p, v) {
    if (orb) world.removeBody(orb)
    orb = body(0.245, new C.Sphere(0.094), p.x, p.y, p.z)
    orb.velocity.copy(v)
    orb.angularVelocity.x = 8
    orb.addEventListener('collide', (e) => {
      if (e.body.mass === 0) fx('bounce', orb.position.x * 0.42, 0.74)
    })
  }
  function step(dt, m) {
    world.step(1 / 240, dt, 24)
    if (orb) {
      m.position.copy(orb.position)
      m.quaternion.copy(orb.quaternion)
    }
    let points = 0
    for (const c of cans) {
      const { position: p, quaternion: q } = c.body
      c.m.position.copy(p)
      c.m.quaternion.copy(q)
      c.s.visible = p.y < 1.06 && p.y > 0.85 && Math.abs(p.z + 2.67) < 0.25
      c.s.position.set(p.x, 0.881, p.z)
      if (!c.fallen && (p.y < 0.84 || 1 - 2 * (q.x * q.x + q.z * q.z) < 0.45)) {
        c.fallen = true
        points += 10
      }
    }
    return points
  }
  return { reset, toss, step, cans }
}
// The stands are at rest when nobody is playing. Reuse meshes for the
// entire display instead of submitting a separate draw per can and shadow.
function idleDisplay(booth) {
  const { play, root } = booth
  play.updateWorldMatrix(true, true)
  const inv = root.matrixWorld.clone().invert()
  const parts = new Map()
  const idle = group(root)
  play.traverseVisible((o) => {
    if (!o.isMesh) return
    const g = o.geometry
    const id = g.type === 'PlaneGeometry' ? JSON.stringify(g.parameters) : g.id
    const key = id + '-' + o.material.id
    if (!parts.has(key)) parts.set(key, { geometry: g, material: o.material, poses: [] })
    parts.get(key).poses.push(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld))
  })
  for (const { geometry, material, poses } of parts.values()) {
    const batch =
      poses.length === 1
        ? new T.Mesh(geometry, material)
        : new T.InstancedMesh(geometry, material, poses.length)
    if (batch.isInstancedMesh) poses.forEach((m, i) => batch.setMatrixAt(i, m))
    else batch.applyMatrix4(poses[0])
    idle.add(batch)
  }
  idle.visible = false
  return idle
}
export function buildMidway(scene, fx, fright) {
  const light = new T.PointLight(0xffe6bd, 0, 6, 2)
  scene.add(light)
  const booths = games.map((spec) => stand(scene, spec))
  fright.decorate(booths)
  let haunted = false,
    streak = 0,
    bonus = 0
  function setFright(enabled) {
    haunted = enabled
    decorateShelves(enabled)
    for (const b of booths) b.haunted.visible = enabled
    streak = bonus = 0
    light.color.setHex(enabled ? 0xff9860 : 0xffe6bd)
    if (id >= 0) updateBoard()
  }
  const targets = bottles(booths[0].play)
  const cans = canAlley(booths[1].play, fx)
  const { b: goal, net } = basket(booths[2].play)
  const pond = booths[3].play
  const plain = rubberDuck(false),
    crowned = rubberDuck(true)
  const ducks = Array.from({ length: 10 }, (_, i) => {
    const d = (i === 1 || i === 6 ? crowned : plain).clone()
    pond.add(d)
    return d
  })
  const materials = [ruby, ivory, ruby, ivory, ruby, ivory]
  const rings = materials.map((m) => hoop(booths[0].play, m, 0, 0, 0, 0.155, 0.017))
  const small = ball(booths[1].play),
    large = ball(booths[2].play, true)
  const scoop = group(pond)
  hoop(scoop, chrome, 0, 0, 0, 0.217, 0.013)
  rod(scoop, chrome, [0.137, 0, 0.17], [0.64, 0.24, 1.16], 0.023)
  for (let i = 0; i < 12; i++) {
    const a = (tau * i) / 12
    rod(scoop, ivory, [0.212 * cos(a), 0, 0.212 * sin(a)], [0, -0.21, 0], 0.004)
  }
  for (let i = 1; i < 5; i++) hoop(scoop, ivory, 0, -i * 0.041, 0, 0.215 - i * 0.041, 0.004)
  weld(scoop)
  const guide = group(scene),
    aimMat = new T.MeshBasicMaterial({
      color: 0x7bffdf,
      depthTest: false,
      transparent: true,
      depthWrite: false,
    })
  const circle = hoop(guide, aimMat, 0, 0, 0, 0.091, 0.008)
  circle.renderOrder = 99
  const dot = oval(guide, aimMat, 0, 0, 0, 0.014)
  dot.renderOrder = 99
  const arc = Array.from({ length: 11 }, () => oval(guide, bulb, 0, 0, 0, 0.013))
  const aim = V(),
    start = V(),
    velocity = V(),
    dest = V(),
    delta = V(),
    normal = V()
  const ray = new T.Ray()
  const releasePoint = V()
  let id = -1,
    booth,
    spec,
    left,
    score,
    best,
    phase = 'idle',
    t = 0,
    elapsed = 0,
    travel,
    projectile,
    scored,
    feedback = '',
    lastBoard = '',
    xr = false,
    caught = null,
    settle = 0,
    gain = 0
  function poseDuck(d, i, t) {
    const a = t * 0.81 + (i * tau) / 10
    d.position.set(1.29 * sin(a), 1.016 + 0.015 * sin(a * 7), -2.57 + 0.742 * cos(a))
    d.rotation.set(0.065 * sin(6 * a), PI / 2 + a, 0.058 * cos(4 * a))
  }
  function moveGoal(t) {
    goal.position.set(0.945 * sin(t * 1.04), 1.937, -2.86)
    net.rotation.x = 0.31 * sin(settle * 20) * settle
    net.scale.y = 1 + 0.4 * settle
  }
  function resetModels() {
    for (const r of rings) r.visible = false
    for (const target of targets) target.caught = false
    small.visible = large.visible = scoop.visible = false
    cans.reset()
    moveGoal(0)
    ducks.forEach((d, i) => {
      d.visible = true
      poseDuck(d, i, 0)
    })
    for (const b of booths) {
      b.help.visible = b.result.visible = false
      b.facade.visible = true
    }
    light.intensity = 0
    guide.visible = false
  }
  resetModels()
  for (const b of booths) b.idle = idleDisplay(b)
  function updateBoard() {
    const message =
      feedback ||
      (haunted && streak
        ? 'HIT AGAIN FOR +10   •   STREAK ' + streak
        : 'TARGET ' + spec.goal + '     •     BEST ' + best)
    const key = [id, left, score, message, phase === 'over'].join(':')
    if (key === lastBoard) return
    booth.setStatus({ left, score, message, over: phase === 'over' })
    lastBoard = key
  }
  function begin(next, vr) {
    if (id === -1 && next === -1) return
    if (id >= 0) booth.setStatus({ left: spec.tries, score: 0, best })
    resetModels()
    id = next
    phase = 'idle'
    xr = vr
    lastBoard = ''
    if (id === -1) return
    spec = games[id]
    booth = booths[id]
    booth.help.visible = vr
    light.position.set(-0.6, 3.05, -1.59).applyQuaternion(booth.root.quaternion).add(booth.root.position)
    light.intensity = 6
    t = elapsed = score = settle = streak = bonus = 0
    best = record(id)
    left = spec.tries
    feedback = ''
    phase = 'ready'
    guide.position.copy(booth.root.position)
    guide.quaternion.copy(booth.root.quaternion)
    aim.set(0, id === 0 ? 1.27 : id === 1 ? 1.1 : id === 2 ? 1.937 : 1.04, id === 2 ? -2.86 : -2.67)
    circle.rotation.x = id === 1 || id === 2 ? 0 : PI / 2
    circle.scale.setScalar(id === 3 ? 2.25 : id === 0 ? 1.43 : 1)
    updateBoard()
  }
  function aimRay(world) {
    if (id < 0 || phase === 'over' || phase === 'flying') return false
    booth.root.updateWorldMatrix(true, false)
    ray.copy(world).applyMatrix4(new T.Matrix4().copy(booth.root.matrixWorld).invert())
    if (ray.direction.z > -0.12) return false
    if (xr) {
      // The target ray originates at the controller. Keep the prop in front of
      // the hand and clear of the counter, even with a low seated grip.
      ray.at(id === 2 ? 0.17 : 0.13, releasePoint)
      // Cradle the ball under the aiming line so the target stays visible.
      releasePoint.x = clamp(releasePoint.x, -1.45, 1.45)
      releasePoint.z = clamp(releasePoint.z, -0.85, -0.18)
      releasePoint.y = clamp(releasePoint.y - (id === 2 ? 0.17 : 0.105), 1.12, 2.35)
    }
    if (id === 0 || id === 3) {
      const y = id === 0 ? 1.27 : 1.04
      const k = ray.direction.y < -0.01 ? (y - ray.origin.y) / ray.direction.y : 100
      const z = clamp(ray.origin.z + ray.direction.z * k, id === 0 ? -3.51 : -3.58, id === 0 ? -1.76 : -1.51)
      ray.at((z - ray.origin.z) / ray.direction.z, aim)
      aim.y = y
    } else {
      ray.at(((id === 1 ? -2.67 : -2.86) - ray.origin.z) / ray.direction.z, aim)
      aim.y = clamp(aim.y, id === 1 ? 0.85 : 1.48, id === 1 ? 1.98 : 2.39)
    }
    aim.x = clamp(aim.x, -1.65, 1.65)
    return true
  }
  function trajectory() {
    if (xr && id !== 3) start.copy(releasePoint)
    else start.set(0.188, 1.285, -0.49)
    dest.copy(aim)
    travel = [0.712, 0.358, 0.866, 0.257][id]
    if (id === 0) {
      // A lightly spinning ring drifts across its target, so time the release.
      dest.x += 0.064 * sin(t * 3.13)
      dest.z += 0.061 * cos(t * 2.54)
    }
    if (id === 1 && phase === 'aiming') travel -= Math.min(0.119, elapsed * 0.161)
    if (id === 2) {
      dest.z -= 0.84 * (aim.y - 1.937)
      dest.y = 1.937
    }
    velocity.subVectors(dest, start).divideScalar(travel)
    velocity.y += 4.905 * travel
  }
  function pointAt(out, sec) {
    out.copy(start).addScaledVector(velocity, sec)
    out.y -= 4.905 * sec * sec
  }
  function press() {
    if (phase === 'over') {
      begin(id, xr)
      updateBoard()
      return
    }
    if (phase !== 'ready') return
    phase = 'aiming'
    if (xr && id !== 3) {
      projectile = [rings[spec.tries - left], small, large][id]
      projectile.visible = true
      projectile.position.copy(releasePoint)
    }
    elapsed = 0
    feedback = ''
  }
  function cancel() {
    if (phase === 'aiming') {
      if (xr && id !== 3) projectile.visible = false
      phase = 'ready'
      elapsed = 0
    }
    guide.visible = false
  }
  function release() {
    if (phase !== 'aiming') return
    trajectory()
    phase = 'flying'
    elapsed = 0
    guide.visible = false
    scored = false
    caught = null
    gain = bonus = 0
    projectile = [rings[spec.tries - left], small, large, scoop][id]
    projectile.visible = true
    projectile.position.copy(start)
    if (id === 1) cans.toss(start, velocity)
    left--
    if (id !== 3) fx('throw', aim.x * 0.42)
    updateBoard()
  }
  function award(pts) {
    if (!pts) return
    if (!gain && haunted) {
      streak++
      if (streak > 1) {
        bonus = 10
        pts += bonus
        fx('chime')
      }
    }
    score += pts
    gain += pts
    feedback = bonus ? '+' + gain + '   •   ' + streak + ' HIT STREAK' : '+' + gain + ' POINTS'
    if (gain === pts) fx('score', dest.x * 0.45)
    if (score > best) {
      best = score
      try {
        localStorage.setItem('coasterland.best.' + id, String(best))
      } catch {}
    }
    updateBoard()
  }
  function finish() {
    if (!gain) streak = 0
    if (!gain) feedback = id === 3 ? 'MISSED THE DUCK' : id === 0 ? 'RING MISSED' : 'MISS'
    if (id !== 0 || !scored) projectile.visible = false
    if (left === 0 || (id === 1 && cans.cans.every((c) => c.fallen))) {
      phase = 'over'
      booth.finishRound(score, best, xr)
      if (score >= spec.goal) fx('prize')
    } else phase = 'ready'
    elapsed = 0
    updateBoard()
  }
  function ringFlight() {
    const p = projectile.position,
      u = elapsed - travel
    if (u < 0) {
      pointAt(p, elapsed)
      projectile.rotation.set(PI / 2 + 0.18 * sin(elapsed * 8), 0.08 * cos(elapsed * 13), elapsed * 6)
    } else {
      if (!caught) {
        const target = targets.find((b) => !b.caught && hypot(b.x - dest.x, b.z - dest.z) < 0.116)
        fx('ring', dest.x * 0.53)
        if (target) {
          caught = target
          target.caught = scored = true
          award(target.bonus ? 30 : 10)
        } else caught = { x: dest.x, z: dest.z }
      }
      projectile.rotation.set(
        PI / 2 + (scored ? 0 : u * 3),
        0.12 * cos(u * 22) * Math.exp(-6 * u),
        elapsed * 7,
      )
      if (scored) {
        p.set(caught.x, Math.max(0.912, 1.27 - 3.4 * u - 4.9 * u * u), caught.z)
      } else p.set(dest.x + u * 0.55, 1.27 + 1.03 * u - 4.905 * u * u, dest.z - 1.14 * u)
      if (u > 0.4) finish()
    }
  }
  function shoot(dt) {
    const p = large.position
    const count = Math.max(1, Math.ceil(dt * 180)),
      h = dt / count
    for (let i = 0; i < count; i++) {
      const y = p.y
      p.addScaledVector(velocity, h)
      p.y -= 4.905 * h * h
      velocity.y -= 9.81 * h
      delta.subVectors(p, goal.position)
      const r = hypot(delta.x, delta.z) || 0.0001
      // Resolve the nearest point on the rim, then test the downward crossing through the net.
      normal.set(delta.x * (1 - 0.293 / r), delta.y, delta.z * (1 - 0.293 / r))
      const len = normal.length()
      if (len < 0.143 && len > 0) {
        normal.divideScalar(len)
        p.addScaledVector(normal, 0.143 - len)
        const speed = velocity.dot(normal)
        if (speed < 0) {
          velocity.addScaledVector(normal, -1.56 * speed)
          if (speed < -0.5) fx('ring', p.x * 0.38)
        }
      }
      if (
        delta.z < -0.244 &&
        Math.abs(delta.x) < 0.76 &&
        delta.y > -0.22 &&
        delta.y < 0.8 &&
        velocity.z < 0
      ) {
        velocity.z *= -0.65
        p.z = goal.position.z - 0.244
        fx('bounce', p.x * 0.5)
      }
      if (!scored && y >= goal.position.y && p.y < goal.position.y && r < 0.177) {
        scored = true
        award(20)
        fx('swish', p.x * 0.45)
        settle = 1
        velocity.z *= 0.24
        velocity.x *= 0.28
      }
      if (p.y < 0.27 && velocity.y < 0) {
        velocity.y *= -0.6
        p.y = 0.27
        fx('bounce', p.x * 0.5)
      }
    }
    large.rotation.x += dt * 8
    if (elapsed > 1.716 || p.z < -4) finish()
  }
  function scoopFlight() {
    const u = elapsed - travel
    const p = scoop.position
    p.copy(dest)
    if (u < 0) p.y += 0.34 * (-u / travel)
    else {
      if (!caught) {
        fx('water', dest.x * 0.54)
        const duck = ducks.find(
          (d) => d.visible && hypot(d.position.x - dest.x, d.position.z - dest.z) < 0.235,
        )
        if (duck) {
          caught = duck
          scored = true
          award([1, 6].includes(ducks.indexOf(duck)) ? 30 : 10)
        } else caught = true
      }
      p.y += Math.min(0.57, u * 1.78)
      if (scored) caught.position.copy(p).y -= 0.09
      if (u > 0.57) {
        if (scored) caught.visible = false
        finish()
      }
    }
  }
  function update(dt) {
    if (id < 0 || phase === 'over') return
    if (dt === 0 && phase === 'flying') return
    t += dt
    elapsed += dt
    settle = Math.max(0, settle - dt * 1.8)
    if (id === 2) moveGoal(t)
    if (id === 3) {
      ducks.forEach((d, i) => {
        if (caught !== d) poseDuck(d, i, t)
      })
      booth.root.userData.water(t)
    }
    if (phase === 'flying') {
      if (id === 0) ringFlight()
      if (id === 1) {
        award(cans.step(dt, small))
        if (elapsed > 1.54) finish()
      }
      if (id === 2) shoot(dt)
      if (id === 3) scoopFlight()
    } else {
      if (phase === 'ready' && elapsed > 1.2 && feedback) {
        feedback = ''
        updateBoard()
      }
      guide.visible = true
      trajectory()
      if (xr && phase === 'aiming' && id !== 3) projectile.position.copy(start)
      circle.position.copy(id === 0 ? dest : aim)
      dot.position.copy(circle.position)
      for (let i = 0; i < arc.length; i++) {
        arc[i].visible = phase === 'aiming' && id !== 3
        if (arc[i].visible) pointAt(arc[i].position, (travel * (i + 1)) / 12)
      }
    }
  }
  function place(rig, back) {
    booth.facade.visible = back < 0.5
    rig.position
      .set(0, 1.78 + Math.min(0.76, back * 0.27), back)
      .applyQuaternion(booth.root.quaternion)
      .add(booth.root.position)
    rig.quaternion.copy(booth.root.quaternion)
  }
  function nearby(pos) {
    return games.find((g) => Math.abs(g.x - pos.x) < 3.45 && Math.abs(g.z - pos.z) < 2.83)
  }
  function state() {
    if (id < 0) return
    const positions =
      id === 0
        ? targets.filter((b) => !b.caught).map((b) => V(b.x, 1.27, b.z))
        : id === 1
          ? cans.cans.filter((c) => !c.fallen).map((c) => c.m.position)
          : id === 2
            ? [goal.position]
            : ducks.filter((d) => d.visible).map((d) => d.position)
    const pack = (v) => v.toArray().map((n) => +n.toFixed(3))
    return {
      phase,
      score,
      left,
      best,
      goal: spec.goal,
      prize: best >= spec.goal ? spec.prize : null,
      feedback,
      streak,
      bonus,
      aim: pack(aim),
      origin: xr && id !== 3 ? pack(start) : undefined,
      targets: positions.map(pack),
      coordinates: 'booth metres, +X right, +Y up, -Z away from player',
    }
  }
  function detail(eye) {
    for (const [i, b] of booths.entries()) {
      const d = eye.distanceToSquared(b.root.position)
      b.play.visible = i === id
      b.idle.visible = i !== id && d < 48 ** 2
      b.root.visible = d < 180 ** 2
    }
  }
  return {
    setFright,
    begin,
    press,
    release,
    cancel,
    aimRay,
    update,
    state,
    nearby,
    place,
    detail,
    get score() {
      return score
    },
    get phase() {
      return phase
    },
  }
}

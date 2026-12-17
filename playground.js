import * as T from './assets/three.module.min.js'
import { group, V, label } from './models.js'
import { stop, buildStand, buildToys, rim, hoopRadius, deck, shelf, rail } from './toy-stand.js'

// Arcade coordinates are in metres. The entire playground (including loose
// toys carried out onto the midway) lives in the same local coordinate system.
const { clamp } = T.MathUtils
const up = V(0, 1, 0),
  turn = new T.Quaternion().setFromAxisAngle(up, -stop.yaw)
const recall = V(0, 1.09, shelf)
function local(out, p) {
  return out.set(p.z - stop.z, p.y, stop.x - p.x)
}
function toLocal(out, ray) {
  local(out.origin, ray.origin)
  const d = ray.direction
  out.direction.set(d.z, d.y, -d.x)
  return out
}
const help = {
  wand: 'Wave the wand  •  Touch bubbles to pop',
  fan: 'Sweep the pinwheel through the air',
  bear: 'Shake Honey for a squeak',
}
export function playground(parent, fx, pulse, notice, cheer) {
  const root = group(parent, stop.x, 0, stop.z)
  root.rotation.y = stop.yaw
  root.visible = false
  const ray = new T.Ray(),
    point = V(),
    offset = V(),
    q = new T.Quaternion()
  const mouse = { side: 'pointer', aim: new T.Ray() }
  let court,
    toys = [],
    spinner,
    effects
  let best = 0,
    score = 0,
    throws = 0,
    baskets = 0,
    popped = 0,
    bubbles = 0,
    whirls = 0,
    squeaks = 0,
    nextPop = 0,
    resetAt = 0
  try {
    best = Number(localStorage.getItem('coasterland.arcade')) || 0
  } catch {}
  function home(o) {
    o.owner = null
    o.node.position.copy(o.home)
    o.node.quaternion.identity()
    o.v.set(0, 0, 0)
    o.flight = o.scored = false
    o.age = o.sound = o.travel = 0
    o.shadow.visible = false
  }
  function reset() {
    toys.forEach(home)
    effects?.clear()
  }
  function init() {
    const booth = group(root)
    court = buildStand(booth)
    court.booth = booth
    const items = buildToys(root)
    toys = items.toys
    spinner = items.spinner
    effects = particles(root)
    const shade = label(64, 64, (g) => {
      const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      grad.addColorStop(0, '#030519b0')
      grad.addColorStop(1, '#03051900')
      g.fillStyle = grad
      g.fillRect(0, 0, 64, 64)
    })
    shade.transparent = true
    shade.depthWrite = false
    const floor = new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    for (const o of toys) {
      o.v = V()
      o.previous = V()
      o.shadow = new T.Mesh(floor, shade)
      root.add(o.shadow)
    }
    court.update(score, best)
  }
  const held = (h) => toys.find((o) => o.owner === h)
  const handle = V()
  function aim(worldRay, hand) {
    if (!root.visible || !worldRay) return
    toLocal(ray, worldRay)
    let best = 1,
      picked
    if (hand) {
      const grip = hand.grip.visible ? hand.grip : hand.c
      local(handle, grip.getWorldPosition(point))
    }
    function test(o, p, r) {
      const proximity = hand ? handle.distanceTo(p) : Infinity
      // A hand-off needs contact so a laser can't steal the other hand's toy.
      if (o?.owner && (o.owner === hand || proximity > r + 0.082)) return
      if (ray.origin.z < rail && p.z > rail && Math.abs(ray.origin.x) < 2.25) return
      const depth = offset.subVectors(p, ray.origin).dot(ray.direction)
      if (depth > 5.8 || (depth <= 0 && proximity > r + 0.09)) return
      const miss = ray.distanceToPoint(p)
      // A hand already touching a prop takes precedence over a distant ray hit.
      const d = proximity < r + 0.09 ? proximity - 0.44 : miss / (r + Math.max(0, depth) * 0.027)
      if (d >= best) return
      best = d
      picked = { id: o?.kind || 'recall', o, range: Math.max(0.04, depth - r * 0.82) }
    }
    test(null, recall, 0.134)
    for (const o of toys) {
      const p = o.node.position
      test(o, p, o.r)
      if (o.kind === 'wand' || o.kind === 'fan') {
        offset.set(0, 0.25, 0).applyQuaternion(o.node.quaternion)
        test(o, point.copy(p).add(offset), 0.162)
      }
    }
    return picked
  }
  function press(h, worldRay) {
    if (held(h || mouse)) return true
    const pick = aim(worldRay, h)
    if (!pick) return false
    if (!pick.o) {
      reset()
      notice('Toys returned')
      fx('ring')
      pulse(0.21, 59, h?.side)
      return true
    }
    const o = pick.o
    if (o.owner) pulse(0.13, 40, o.owner.side)
    o.owner = h || mouse
    if (!h) mouse.aim.copy(worldRay)
    o.flight = false
    o.age = o.travel = o.sound = 0
    o.v.set(0, 0, 0)
    o.shadow.visible = false
    follow(o, 0, 0)
    pulse(0.29, 42, h?.side)
    fx('latch', 0, 0.56)
    notice(
      help[o.kind] ||
        (h ? 'Swing to throw  •  Aim and release for assist' : 'Drag to the hoop or a star and release'),
    )
    return true
  }
  const tip = V(),
    axis = V(),
    handQ = new T.Quaternion()
  function follow(o, t, dt) {
    const h = o.owner,
      p = o.node.position
    const tool = o.kind === 'wand' || o.kind === 'fan'
    const reach = tool ? 0.062 : o.r + 0.043
    o.previous.copy(p)
    if (h === mouse) {
      toLocal(ray, mouse.aim)
      ray.at(0.692 + o.r, p)
      o.node.quaternion.setFromUnitVectors(axis.set(0, 0, -1), ray.direction)
    } else {
      const grip = h.grip.visible ? h.grip : h.c
      if (!grip.visible) return
      local(p, grip.getWorldPosition(point))
      h.c.getWorldQuaternion(handQ)
      q.copy(turn).multiply(handQ)
      p.add(offset.set(0, -0.008, -reach).applyQuaternion(q))
      o.node.quaternion.copy(q)
    }
    if (!dt) return
    const change = offset.subVectors(p, o.previous)
    const length = change.length()
    // Filter motion over ~60 ms. Reject teleport / recentre discontinuities.
    if (length > Math.max(0.32, dt * 14)) {
      o.v.set(0, 0, 0)
      return
    }
    o.v.lerp(change.multiplyScalar(1 / dt), 1 - Math.exp(-dt * 18))
    const speed = o.v.length()
    if (o.kind === 'wand') {
      o.travel += length
      if (o.travel > 0.085 && t > o.sound) {
        tip.set(0, 0.263, 0).applyQuaternion(o.node.quaternion).add(p)
        effects.bubble(tip, o.v)
        bubbles++
        o.travel = 0
        o.sound = t + 0.043
        if (bubbles % 5 === 1) {
          fx('toyPop', 0, 0.4)
          pulse(0.08, 20, h.side)
        }
      }
    } else if (o.kind === 'fan') {
      const spin = Math.min(30, 13 * speed) * dt
      spinner.rotation.z -= spin
      whirls += spin / (2 * Math.PI)
      if (speed > 0.4 && t > o.sound) {
        o.sound = t + 0.28
        fx('pinwheel')
        pulse(0.09, 25, h.side)
      }
    } else if (o.kind === 'bear' && speed > 1 && t > o.sound) {
      squeaks++
      fx('squeak')
      pulse(0.17, 65, h.side)
      o.sound = t + 0.44
    } else if (o.kind === 'comet' && length > 0.004) effects.spark(p)
  }
  function goal(ray) {
    // A steady release directed at a target uses a ballistic arc. A real
    // wrist throw keeps its measured velocity even when aimed at a target.
    if (ray.direction.z > -0.33 || ray.origin.z < -1.64 || ray.origin.z > 4.5) return
    for (const target of court.aimPoints) {
      const depth = (target.z - ray.origin.z) / ray.direction.z
      if (ray.at(depth, point).distanceTo(target) < (target === rim ? 0.55 : 0.38)) return target
    }
  }
  function release(h, worldRay) {
    const o = held(h || mouse)
    if (!o) return false
    const p = o.node.position
    const target = worldRay && (h == null || o.v.length() < 1.1) && goal(toLocal(ray, worldRay))
    if (!worldRay) o.v.set(0, 0, 0)
    else if (target) {
      const duration = target === rim ? 0.97 : 0.61
      o.v.subVectors(target, p).divideScalar(duration)
      o.v.y += o.gravity * duration * 0.5
    } else if (!h) {
      o.v.copy(ray.direction).multiplyScalar(5.4)
      o.v.y += 1.65
    } else o.v.multiplyScalar(1.55).clampLength(0, 14)
    if (o.v.length() > 1) {
      throws++
      fx('throw')
      pulse(0.19, 44, h?.side)
    }
    o.side = h?.side
    o.owner = null
    o.scored = false
    o.age = 0
    o.sound = 0
    o.flight = true
    return true
  }

  function award(o, n, msg, p) {
    score += n
    if (score > best) {
      best = score
      try {
        localStorage.setItem('coasterland.arcade', String(best))
      } catch {}
    }
    court.update(score, best)
    notice(msg + '   +' + n + '    •    ' + score + ' points')
    pulse(0.43, 123, o.side)
    fx(n >= 3 ? 'prize' : 'score')
    effects.burst(p)
    cheer(stop.x - p.z, stop.z + p.x)
  }
  function impact(o, t, k, sound = 'bounce') {
    if (k < 0.76 || o.sound > t) return
    fx(sound, 0, clamp(k / 6, 0.14, 1))
    o.sound = t + 0.085
  }
  const normal = V(),
    nearRim = V()
  function advance(o, t, dt) {
    const {
      v,
      r,
      node: { position: p },
    } = o
    const startY = p.y,
      startZ = p.z
    p.addScaledVector(v, dt)
    v.y -= o.gravity * dt
    o.node.rotateX(dt * v.z * 3)
    o.node.rotateZ(-dt * v.x * 3)
    const onCourt = Math.abs(p.x) < 2.26 && p.z < -0.515 && p.z > rail - 0.2
    if (onCourt) {
      for (const target of court.targets) {
        const a = target.pivot.position
        if (startZ > a.z + r && p.z <= a.z + r && Math.hypot(p.x - a.x, p.y - a.y) < 0.274 + r * 0.76) {
          p.z = a.z + r
          v.z *= -0.56
          if (!target.hit && !resetAt) {
            target.hit = true
            target.light.material.color.setHex(0x6effca)
            const full = court.targets.every((g) => g.hit)
            if (full) resetAt = t + 1.6
            award(o, full ? 5 : 1, full ? 'All three!' : 'Star hit', a)
          } else impact(o, t, v.z, 'can')
        }
      }
      // Check a downward crossing through the inside of the ring. Project
      // onto its centreline for bank shots that clip the lip.
      const gap = Math.hypot(p.x, p.z - rim.z)
      if (!o.scored && startY >= rim.y && p.y < rim.y && gap < hoopRadius - r * 0.75) {
        baskets++
        o.scored = true
        award(o, 3, 'Basket!', rim)
      }
      if (gap > 0.001 && Math.abs(p.y - rim.y) < r + 0.035) {
        nearRim
          .set(p.x, 0, p.z - rim.z)
          .setLength(hoopRadius)
          .add(rim)
        normal.subVectors(p, nearRim)
        const d = normal.length()
        if (d < r + 0.03) {
          normal.normalize()
          const speed = -normal.dot(v)
          p.addScaledVector(normal, r + 0.03 - d)
          if (speed > 0) {
            v.addScaledVector(normal, speed * 1.62)
            impact(o, t, speed, 'can')
          }
        }
      }
      const wall = Math.abs(p.x) < 0.96 && Math.abs(p.y - 2.48) < 0.5 ? -3.43 : rail
      if (p.z < wall + r && p.y < 3.76 && v.z < 0) {
        p.z = wall + r
        impact(o, t, -v.z, 'can')
        v.z *= -0.57
      }
    }
    const floor = onCourt ? deck + 0.024 : 0.097
    if (p.y < floor + r) {
      p.y = floor + r
      if (v.y < 0) {
        impact(o, t, -v.y, o.kind === 'bear' ? 'squeak' : 'bounce')
        v.y = Math.abs(v.y) < 0.48 ? 0 : -v.y * o.bounce
        const drag = v.y === 0 ? Math.exp(-dt * 2.6) : 0.84
        v.x *= drag
        v.z *= drag
      }
    }
    o.shadow.position.set(p.x, floor + 0.012, p.z)
    o.shadow.scale.setScalar(r * 3.7)
    o.shadow.visible = true
    o.age += dt
    if (o.age > 14 || (onCourt && o.age > 3.2)) home(o)
  }
  const tips = [V(), V()]
  function tick(pos, t, dt, hands) {
    const near = Math.hypot(pos.x - stop.x, pos.z - stop.z) < 40
    court.booth.visible = near
    for (const o of toys) {
      o.node.visible = near || !!o.owner || o.flight
      if (o.owner) follow(o, t, dt)
      if (o.flight) {
        // Keep a fast throw from passing through the rim on a slow frame.
        const steps = Math.ceil(dt * 144)
        for (let i = 0; i < steps && o.flight; i++) advance(o, t, dt / steps)
        if (o.kind === 'comet' && o.v.lengthSq() > 1) effects.spark(o.node.position)
      }
    }
    if (resetAt && t >= resetAt) {
      resetAt = 0
      for (const target of court.targets) {
        target.hit = false
        target.light.material.color.setHex(0xffac3e)
      }
    }
    for (const target of court.targets) {
      target.angle = Math.min(Math.PI * 2, target.angle + dt * 12)
      if (!target.hit) target.angle = 0
      target.pivot.rotation.x = target.hit ? target.angle : 0
    }
    let count = 0
    for (const h of hands) {
      if (!h.c.visible || held(h)) continue
      local(tips[count], h.c.getWorldPosition(point))
      tips[count++].addScaledVector(
        axis.set(0, 0, -1).applyQuaternion(q.copy(turn).multiply(h.c.getWorldQuaternion(handQ))),
        0.095,
      )
    }
    effects.tick(dt, tips, count, () => {
      popped++
      if (t >= nextPop) {
        fx('toyPop')
        pulse(0.11, 21)
        nextPop = t + 0.08
      }
    })
  }
  return {
    enable(value) {
      root.visible = value
      if (value && !court) init()
      reset()
    },
    aim,
    press,
    held,
    assist(h, worldRay) {
      if (held(h).v.length() >= 1.1) return
      const target = goal(toLocal(ray, worldRay))
      if (target)
        return {
          id: 'assist' + court.aimPoints.indexOf(target),
          depth: (target.z - ray.origin.z) / ray.direction.z,
        }
    },
    playing(pos) {
      return Math.hypot(pos.x - stop.x, pos.z - stop.z) < 2.1 || toys.some((o) => o.owner)
    },
    release,
    tick,
    reset,
    move(ray) {
      mouse.aim.copy(ray)
    },
    near(p) {
      return Math.hypot(p.x - stop.x, p.z - stop.z) < 2.1 ? stop : null
    },
    clear(x, z) {
      return x < stop.x + 0.285 || x > stop.x + 4.2 || Math.abs(z - stop.z) > 2.56
    },
    state() {
      const world = (p) => [stop.x - p.z, p.y, stop.z + p.x]
      return {
        score,
        best,
        baskets,
        throws,
        bubbles,
        popped,
        squeaks,
        whirls,
        targets: court.targets.map((a) => ({ at: world(a.pivot.position), hit: a.hit })),
        rim: world(rim),
        recall: world(recall),
        toys: toys.map((o) => ({
          kind: o.kind,
          name: o.name,
          at: world(o.node.position),
          hand: o.owner?.side,
          loose: o.flight,
        })),
      }
    },
  }
}

// Two small pools keep a fast swipe or a shower of stars at two draw calls.
function particles(root) {
  function pool(n, material) {
    const draw = new T.InstancedMesh(new T.SphereGeometry(1, 14, 10), material, n)
    draw.visible = draw.frustumCulled = false
    root.add(draw)
    const slots = Array.from({ length: n }, () => ({ p: V(), v: V(), life: 0 }))
    let i = 0
    return {
      slots,
      draw,
      next() {
        i = (i + 1) % n
        return slots[i]
      },
    }
  }
  const film = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec3 n;
    void main(){
      n=normalMatrix*normal;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
    fragmentShader: `varying vec3 n;
    void main(){
      vec3 v=normalize(n);
      float edge=pow(1.-abs(v.z),1.4);
      vec3 c=.65+.35*cos(12.*v.z+4.*v.y+vec3(2.,0.,4.));
      float shine=smoothstep(.978,.994,dot(v,normalize(vec3(-.51,.6,.7))));
      gl_FragColor=vec4(c+shine,.18+edge+shine);
      #include <colorspace_fragment>
    }`,
  })
  const soap = pool(34, film),
    dust = pool(76, new T.MeshBasicMaterial({ color: 0xffe28a }))
  const m = new T.Matrix4()
  function spark(p, burst = false) {
    const s = dust.next()
    s.life = burst ? 0.62 : 0.29
    s.p.copy(p)
    s.v.randomDirection().multiplyScalar(burst ? 2.55 : 0.22)
    s.r = burst ? 0.032 : 0.024
  }
  return {
    clear() {
      for (const pool of [dust, soap]) {
        pool.draw.visible = false
        for (const s of pool.slots) s.life = 0
      }
    },
    spark,
    burst(p) {
      for (let i = 0; i < 35; i++) spark(p, true)
    },
    bubble(p, v) {
      const s = soap.next()
      s.life = 4.7
      s.r = 0.037 + Math.random() * 0.059
      s.p.copy(p)
      s.v.copy(v).multiplyScalar(0.26).addScaledVector(V().randomDirection(), 0.21)
      s.v.y = 0.16 + Math.random() * 0.17
    },
    tick(dt, tips, count, pop) {
      for (const pool of [soap, dust]) {
        const draw = pool.draw
        draw.count = 0
        for (const s of pool.slots) {
          if (s.life <= 0) continue
          s.life -= dt
          if (pool === soap) {
            s.v.y += 0.03 * dt
            for (let i = 0; i < count; i++)
              if (s.p.distanceTo(tips[i]) < s.r + 0.102) {
                s.life = 0
                pop(s.p)
                for (let j = 0; j < 5; j++) spark(s.p)
                break
              }
          } else s.v.y -= 4 * dt
          if (s.life <= 0) continue
          s.p.addScaledVector(s.v, dt)
          const r = s.r * Math.min(1, s.life * 3.8)
          m.makeScale(r, r, r).setPosition(s.p)
          draw.setMatrixAt(draw.count++, m)
        }
        draw.visible = draw.count > 0
        draw.instanceMatrix.needsUpdate = draw.visible
      }
    },
  }
}

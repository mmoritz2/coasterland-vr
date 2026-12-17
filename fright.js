import * as T from './assets/three.module.min.js'
import { group, mesh, oval, rod, pipe, weld, label, finish, V, tau, drum, box } from './models.js'

const { sin, cos, PI } = Math
const { clamp, smoothstep } = T.MathUtils
const dark = finish(0x1d1428, 0.16, 0.86),
  skin = finish(0xf5500b, 0.16, 0.52),
  russet = finish(0x96310a),
  bone = finish(0xffda94),
  mantle = finish(0x541449),
  glow = new T.MeshBasicMaterial({ color: 0xffab32 }),
  hot = new T.MeshBasicMaterial({ color: 0xfff3a1 }),
  voidMat = new T.MeshBasicMaterial({ color: 0x070315 }),
  eyes = new T.MeshBasicMaterial({ color: 0x76fff5 })
const sides = [-1, 1]
// First appearance and interval in seconds. Keep the final tower drop clear.
const encounterTimes = {
  redline: [4.4, 11],
  sky: [5, 10],
  wing: [3.45, 9],
  bolt: [2.9, 8.8],
  lake: [6.1, 12.5],
  abyss: [6.5, 13],
  recoil: [10.5, 10],
  orbit: [4.5, 14],
  comet: [4.5, 14],
  eclipse: [7, 13],
  stratos: [12, 17],
  'Sky Wheel': [5, 13],
  Carousel: [4.2, 10],
  'Sky Swing': [5.7, 9.5],
}
const walkTiming = [3.4, 11]
function spike(g, mat, x, y, z, len, r, tilt = 0) {
  const tip = drum(g, mat, x, y, z, r, len, 0.005, 9)
  tip.rotation.z = tilt
  return tip
}
function face(g, mat, points, z) {
  const s = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)))
  const geometry = new T.ShapeGeometry(s)
  // ShapeGeometry is indexed in Three. Give both sides a face on mirrored assemblies.
  return mesh(g, geometry, mat, 0, 0, z)
}
function lantern() {
  const root = group()
  for (let j = 0; j < 10; j++) {
    const a = (j * tau) / 10
    const lobe = oval(root, skin, 0.63 * sin(a), 0, 0.63 * cos(a), 0.4, 0.81, 0.4)
    lobe.rotation.y = a
  }
  pipe(
    root,
    dark,
    [
      [0, 0.64, 0],
      [0, 0.94, 0],
      [0.18, 1.15, 0],
    ],
    0.1,
    6,
  )
  for (const s of sides) {
    const poly = [
      [0.08, 0.09],
      [0.63, 0.39],
      [0.52, 0.035],
      [0.22, 0.005],
    ]
    face(
      root,
      glow,
      poly.map(([x, y]) => [s * x, y]),
      1.026,
    )
    oval(root, hot, 0.32 * s, 0.104, 1.04, 0.085, 0.05, 0.02)
    for (let j = 0; j < 3; j++)
      oval(
        root,
        glow,
        s * (0.1 + 0.18 * j),
        -0.265 + 0.036 * j * j,
        0.98 - 0.029 * j,
        0.114,
        0.085,
        0.034,
      ).rotation.z = 0.33 * s
  }
  return weld(root)
}
function maw() {
  const gate = group()
  // The train passes between the upper teeth and the banks of side fangs.
  for (let j = -5; j <= 5; j++) {
    const a = j * 0.28
    const l = oval(
      gate,
      j % 2 === 0 ? skin : russet,
      3.34 * sin(a),
      2.27 + 3.36 * cos(a),
      -0.02,
      1,
      1.5,
      1.52,
    )
    l.rotation.z = -a
    const len = 0.96 + 0.37 * (j % 2 === 0)
    spike(gate, bone, 2.77 * sin(a), 1.61 + 2.61 * cos(a), 0.92, len, 0.35, -a)
    spike(gate, glow, 2.73 * sin(a), 1.61 + 2.53 * cos(a), 1.057, len * 0.91, 0.243, -a)
    oval(gate, hot, 3.2 * sin(a), 1.62 + 3 * cos(a), 1.1, 0.115)
  }
  for (const s of sides) {
    oval(gate, skin, s * 3.48, 1.05, 0, 1.26, 2.24, 1.42)
    spike(gate, bone, s * 2.68, 0.56, 1.06, 1.88, 0.32, PI + s * 0.29)
    const points = [
      [0.33, 5.12],
      [2.64, 5.96],
      [2.29, 5.1],
      [1.76, 4.79],
      [0.93, 4.84],
    ]
    for (const [mat, size, z] of [
      [voidMat, 1.15, 1.53],
      [glow, 1, 1.55],
      [hot, 0.75, 1.57],
    ])
      face(
        gate,
        mat,
        points.map(([x, y]) => [s * (1.4 + (x - 1.4) * size), 5.22 + (y - 5.22) * size]),
        z,
      )
    pipe(
      gate,
      russet,
      [
        [s * 0.2, 5.42, 1.26],
        [s * 1.86, 6.13, 1.32],
        [s * 3.21, 6.18, 0.41],
      ],
      0.21,
      9,
    )
    pipe(
      gate,
      dark,
      [
        [s * 2.11, 5.82, 0],
        [s * 3.95, 6.32, 0],
        [s * 4.62, 7.7, -0.87],
      ],
      0.27,
      9,
    )
    for (const h of [0.5, 2.4]) oval(gate, glow, s * 3.58, h, 1.45, 0.07, 0.59, 0.06)
  }
  face(
    gate,
    glow,
    [
      [0, 4.95],
      [-0.34, 4.45],
      [0.34, 4.45],
    ],
    1.54,
  )
  pipe(
    gate,
    dark,
    [
      [0, 6.75, 0],
      [0.12, 7.73, 0],
      [-0.72, 8.22, 0],
    ],
    0.4,
    9,
  )
  return weld(gate)
}
function ribs() {
  const root = group()
  const curve = new T.TorusGeometry(3.57, 0.274, 6, 22, PI + 1.14)
  mesh(root, curve, dark, 0, 1.34, 0).rotation.z = -0.57
  mesh(root, new T.TorusGeometry(3.34, 0.055, 5, 22, PI + 1.14), glow, 0, 1.34, 0).rotation.z = -0.57
  for (const s of sides) {
    rod(root, russet, [s * 3.1, -0.6, 0], [s * 3.52, 1.36, 0], 0.24)
    for (let i = 0; i < 4; i++) {
      const a = 0.29 + i * 0.37
      spike(root, bone, s * 3.17 * sin(a), 1.34 + 3.17 * cos(a), 0, 0.66, 0.16, -s * a)
    }
  }
  return weld(root)
}
function gates(root, tracks) {
  const giant = maw(),
    rib = ribs(),
    gates = []
  for (const [id, c] of tracks.entries()) {
    const q = new T.Quaternion(),
      p = V()
    const top = c.iCrest * c.ds
    // Position each rib along the actual banked spline, including on inversions.
    for (const [j, distance] of [
      c.swing ? (c.zones[2].i1 + 95) * c.ds : c.sStop + 27,
      c.summit
        ? c.zones[1].i1 * c.ds + 172
        : c.swing
          ? (c.zones[3].i1 + 115) * c.ds
          : c.cliff
            ? c.tunnelEnd + 35
            : top + 24,
      c.cliff ? (c.zones[2].i0 + 65) * c.ds : top + (c.iBrake * c.ds - top) * (0.44 + id * 0.033),
    ].entries()) {
      const section = group(root)
      c.sampleAt(distance, section.position, section.quaternion)
      if (c.backwards) section.rotateY(PI)
      section.add(giant.clone())
      if (j !== 0) {
        const inv = section.quaternion.clone().invert()
        for (let i = 1; i <= 9; i++) {
          const g = rib.clone()
          c.sampleAt(distance + i * (c.backwards ? -3.45 : 3.45), p, q)
          g.position.copy(p).sub(section.position).applyQuaternion(inv)
          g.quaternion.copy(inv).multiply(q)
          section.add(g)
        }
        weld(section)
      }
      gates.push({ section, ride: c })
    }
  }
  return gates
}
// A hollow-eyed, horned figure with folded robes and articulated claws.
function phantom(parent) {
  const root = group(parent),
    body = group(root)
  const robe = new T.CylinderGeometry(0.38, 1.12, 2.75, 32, 9, true)
  const pos = robe.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i),
      r = 1 + 0.12 * sin((i * 12 * tau) / 32)
    pos.setXYZ(
      i,
      pos.getX(i) * r,
      y + (y < -1 ? 0.31 * sin(i * 3.75) : 0),
      pos.getZ(i) * r * 0.54 - (1.38 - y) ** 2 * 0.17,
    )
  }
  robe.computeVertexNormals()
  mesh(body, robe, mantle, 0, -1.66, 0)
  oval(body, dark, 0, 0.03, -0.14, 0.86, 1.09, 0.78)
  oval(body, voidMat, 0, 0.012, 0.35, 0.77, 0.91, 0.51)
  oval(body, bone, 0, 0.12, 0.665, 0.6, 0.68, 0.463)
  oval(body, voidMat, 0, -0.33, 0.93, 0.332, 0.292, 0.197)
  oval(body, voidMat, 0, -0.09, 1.119, 0.092, 0.1, 0.05)
  for (const s of sides) {
    pipe(
      body,
      dark,
      [
        [0.43 * s, 0.51, 0],
        [0.99 * s, 0.79, -0.11],
        [1.07 * s, 1.25, -0.24],
      ],
      0.168,
      8,
    )
    spike(body, bone, 1.018 * s, 1.423, -0.28, 0.51, 0.145, PI + s * 0.35)
    oval(body, voidMat, s * 0.279, 0.155, 1.067, 0.236, 0.17, 0.082).rotation.z = 0.35 * s
    oval(body, eyes, s * 0.279, 0.155, 1.15, 0.124, 0.067, 0.052).rotation.z = s * 0.38
    oval(body, voidMat, s * 0.279, 0.155, 1.203, 0.019, 0.067, 0.009)
    oval(body, bone, s * 0.292, 0.337, 1.082, 0.321, 0.067, 0.078).rotation.z = s * 0.4
    oval(body, mantle, s * 0.57, -0.47, 0, 0.46, 0.35, 0.44)
    for (let j = 0; j < 3; j++) {
      spike(body, bone, s * (0.048 + 0.097 * j), -0.291, 1.114, 0.13 + j * 0.049, 0.05)
      spike(body, bone, s * (0.048 + 0.097 * j), -0.512, 1.095, 0.103, 0.043, PI)
    }
  }
  weld(body)
  const arms = sides.map((s) => {
    const arm = group(root, s * 0.73, -0.42, 0)
    pipe(
      arm,
      mantle,
      [
        [0, 0, 0],
        [s * 0.51, -0.46, 0.4],
        [s * 0.54, 0.11, 1.17],
      ],
      0.224,
      8,
    )
    oval(arm, bone, s * 0.51, 0.19, 1.26, 0.203, 0.185, 0.171)
    for (let i = 0; i < 4; i++) {
      const x = (0.315 + i * 0.128) * s
      pipe(
        arm,
        bone,
        [
          [s * 0.51, 0.22, 1.31],
          [x, 0.505, 1.59],
          [x, 0.41, 1.79],
        ],
        0.048,
        6,
      )
      spike(arm, bone, x, 0.337, 1.79, 0.21, 0.045)
    }
    return weld(arm)
  })
  const ring = mesh(root, new T.RingGeometry(1.27, 1.33, 64), eyes, 0, 0, 1.26)
  const burst = group(root)
  const shards = new T.InstancedMesh(new T.OctahedronGeometry(0.065), eyes, 27)
  shards.frustumCulled = false
  burst.add(shards)
  const m = new T.Matrix4()
  return {
    root,
    pose(time, aim, won) {
      body.visible = ring.visible = won === 0
      ring.geometry.setDrawRange(0, Math.floor(aim * 64) * 6)
      for (let j = 0; j < 2; j++) {
        arms[j].visible = won === 0
        arms[j].rotation.z = sides[j] * (0.215 * sin(3 * time) + 0.45)
      }
      burst.visible = won > 0
      if (won)
        for (let i = 0; i < 27; i++) {
          const a = i * 2.4,
            r = won * ((i % 3) + 2)
          m.makeScale(1 - won, 1 - won, 1 - won).setPosition(cos(a) * r, sin(a) * r, 1 - (i % 4) * won)
          shards.setMatrixAt(i, m)
        }
      shards.instanceMatrix.needsUpdate = won > 0
    },
  }
}

// One instanced draw for all 32 flapping wings.
function bats(parent) {
  const points = [
    [0, 0],
    [0.25, 0.23],
    [0.69, 0.37],
    [1, 0.25],
    [0.81, 0.14],
    [0.76, -0.12],
    [0.57, -0.04],
    [0.46, -0.21],
    [0.32, -0.12],
    [0.2, -0.28],
    [0, -0.14],
  ]
  const wing = new T.ShapeGeometry(new T.Shape(points.map(([x, y]) => new T.Vector2(x, y))))
  const flock = new T.InstancedMesh(
    wing,
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0x0c0617 }),
    32,
  )
  flock.frustumCulled = false
  parent.add(flock)
  const o = new T.Object3D()
  return (time) => {
    const phase = time % 12
    flock.visible = phase < 4.6
    if (!flock.visible) return
    for (let i = 0; i < 16; i++) {
      const u = (phase - i * 0.085) / 3
      o.position.set(
        12 * u - 6 + 2.25 * sin(i * 7),
        1.17 + 1.24 * sin(i * 3.8 + u * 2) + 0.1 * sin(time * 26 + i),
        -11 + 10 * u + 1.1 * sin(i),
      )
      for (const s of sides) {
        o.rotation.set(0.12, 0.26, s * (0.12 + 0.8 * sin(time * 21 + i)))
        o.scale.set(0.43 * s, 0.43, 0.43)
        o.updateMatrix()
        flock.setMatrixAt(2 * i + (s === 1 ? 1 : 0), o.matrix)
      }
    }
    flock.instanceMatrix.needsUpdate = true
  }
}
function street(root, template) {
  const lane = group(root, 42, 0, -46)
  for (const s of sides) {
    for (const z of [-13, -7, 0, 7, 14]) {
      const item = template.clone()
      item.position.set(s * 3.93, 0.74, z)
      item.scale.setScalar(0.63)
      item.rotation.y = PI + s * 0.48
      lane.add(item)
    }
  }
  for (const z of [-7, 7]) {
    for (const s of sides) {
      rod(lane, dark, [4.5 * s, 0, z], [4.5 * s, 5.4, z], 0.14)
      const x = template.clone()
      x.scale.setScalar(0.59)
      x.position.set(s * 4.5, 5.94, z)
      x.rotation.y = PI
      lane.add(x)
    }
    const arch = mesh(lane, new T.TorusGeometry(4.5, 0.11, 5, 30, PI), glow, 0, 4.22, z)
    arch.scale.y = 0.345
  }
  weld(lane)
  return lane
}
export function buildFright(scene, rig, tracks, fx, rumble) {
  const root = group(scene),
    local = group(rig),
    head = phantom(local),
    flap = bats(local)
  const gatesList = gates(root, tracks),
    prop = lantern(),
    lane = street(root, prop)
  const light = new T.PointLight(0xff631d, 0, 14, 1.6)
  root.add(light)
  const sign = label(1024, 108, () => {})
  const banner = mesh(local, new T.PlaneGeometry(1.59, 0.17), sign, 0, 0.8, -2.22)
  const position = V(),
    direction = V(),
    quat = new T.Quaternion(),
    basis = new T.Quaternion()
  let enabled = false,
    age = 0,
    cycle = 0,
    found = 0,
    focus = 0,
    winTime = 0,
    status = '',
    active = false,
    previous = null,
    beat = 0,
    caught = false,
    best = 0,
    attempts = 0,
    notice = 0,
    remaining = 0
  function say(text, life) {
    status = text
    notice = life
    sign.write((g, w, h) => {
      g.fillStyle = '#140c24'
      g.fillRect(0, 0, w, h)
      g.fillStyle = '#ff9f45'
      g.fillRect(0, h - 6, w, 6)
      g.font = 'bold 49px Inter, Arial'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = '#fff0cb'
      g.fillText(text, w / 2, 53, w - 52)
    })
  }
  function reset() {
    age = cycle = found = focus = winTime = beat = attempts = notice = remaining = best = 0
    previous = null
    local.quaternion.identity()
    caught = active = false
    banner.visible = head.root.visible = false
    light.intensity = 0
    status = ''
  }
  function enable(value) {
    enabled = value
    root.visible = local.visible = enabled
    reset()
  }
  enable(false)
  function update(a, id, dt, camera, seated, xr, comfort, playing = false) {
    if (!enabled) return
    if (previous !== a) {
      reset()
      previous = a
      // Match the initial desktop viewing angle, including the drop tower's downward view.
      if (!xr && a.kind === 'flat') local.rotation.set(a.pitch ?? -0.15, id === 6 ? 0.43 : 0, 0, 'YXZ')
      try {
        best = Number(localStorage.getItem('fright.' + a.name)) || 0
      } catch {}
    }
    const game = a.kind === 'game',
      ride = a.ref
    // Keep the view down the shaft and through the inverted hill clear in every row.
    const clear = playing || ride?.clearView()
    if (!clear) age += dt
    local.visible = !game && !clear
    // In Explore, a ghost arrives from the direction the player was facing.
    // Keep that direction fixed throughout the encounter so looking around can catch it.
    if (a.kind === 'walk' && !active) {
      camera.getWorldDirection(direction)
      direction.applyQuaternion(quat.copy(rig.quaternion).invert())
      local.rotation.y = Math.atan2(-direction.x, -direction.z)
    }
    basis.multiplyQuaternions(rig.quaternion, local.quaternion)
    const narrow = !xr && camera.aspect < 0.88
    banner.scale.setScalar(narrow ? Math.min(1, camera.aspect * 1.82) : 1)
    let nearest = Infinity,
      gate = null
    for (const info of gatesList) {
      const d = info.section.position.distanceToSquared(rig.position)
      info.section.visible = d < 90 ** 2
      if (d < nearest && info.ride === ride) {
        nearest = d
        gate = info
      }
    }
    lane.visible = rig.position.distanceToSquared(lane.position) < 70 ** 2
    if (game || clear) {
      light.intensity = 0
      return
    }
    const [startAt, period] = a.motion?.ghosts ?? encounterTimes[ride?.key || a.name] ?? walkTiming
    const phase = age < startAt ? -1 : Math.floor((age - startAt) / period)
    const u = phase < 0 ? -1 : age - startAt - phase * period
    const approach = phase < 0 ? startAt - age : period - u
    const side = (Math.max(phase, 0) + id) % 2 === 0 ? 1 : -1
    if (phase >= 0 && phase + 1 !== cycle) {
      cycle = phase + 1
      focus = winTime = 0
      caught = false
      attempts++
      fx('whisper', side * 0.82)
      say(xr ? 'Look at the glowing eyes to banish the ghost' : 'Drag to center the glowing eyes', 2.7)
    }
    const warning = approach < 2.6
    if (warning) {
      beat -= dt
      if (beat <= 0) {
        fx('heart', 0)
        beat = 0.42 + approach * 0.21
      }
    } else beat = 0
    flap(age + id * 0.32)
    if (age > 1 && Math.floor((age + id * 0.32) / 12) !== Math.floor((age + id * 0.32 - dt) / 12))
      fx('flutter', -0.8)
    active = u >= 0 && u < 3.78
    const ghost = head.root
    ghost.visible = active && (!caught || winTime < 0.62)
    if (ghost.visible) {
      const travel = smoothstep(u, 0, 2.75),
        attack = smoothstep(u, 2.68, 3.55)
      const scale = xr || narrow ? 0.77 : 0.91
      const depth = 10 - 5.15 * travel - attack * 1.76
      ghost.scale.setScalar(scale * (0.4 + 0.6 * smoothstep(u, 0, 0.45)) * (1 - smoothstep(u, 3.52, 3.78)))
      ghost.position.set(
        side *
          (depth * (0.48 - 0.25 * travel) * (narrow ? 0.72 : 1) + 0.29 * sin(3 * u) + attack * attack * 4),
        0.24 + 0.37 * sin(3.56 * u) + attack * 1.12,
        -depth,
      )
      ghost.rotation.set(-0.06, -side * (0.34 + 0.11 * cos(u * 2)), 0.09 * sin(4 * u))
      if (caught) {
        winTime += dt
      } else if (seated && u < 3.24) {
        // Compare the actual head-forward vector to the mask in the seat's local frame.
        camera.getWorldDirection(direction)
        direction.applyQuaternion(quat.copy(basis).invert())
        position
          .set(0, 0.155, 1.15)
          .multiplyScalar(ghost.scale.x)
          .applyQuaternion(ghost.quaternion)
          .add(ghost.position)
          .normalize()
        const aligned = direction.dot(position) > Math.cos(xr ? 0.205 : 0.18)
        focus = clamp(focus + dt * (aligned ? 1.85 : -0.85), 0, 1)
        if (focus >= 1) {
          caught = true
          winTime = 0.001
          found++
          if (found > best) {
            best = found
            try {
              localStorage.setItem('fright.' + a.name, String(best))
            } catch {}
          }
          fx('banish', side * 0.56)
          rumble(0.27, 81)
          say('BANISHED   ' + found + ' / ' + attempts + '     •     BEST   ' + best, 2.35)
        }
      }
      if (!caught && u >= 2.78 && u - dt < 2.78) {
        fx('howl', side * 0.58)
        rumble(comfort ? 0.16 : 0.32, 96)
        say('It escaped!     •     ' + found + ' of ' + attempts + ' ghosts caught', 1.8)
      }
      head.pose(age, focus, clamp(winTime / 0.62, 0, 1))
    }
    remaining = active ? 3.78 - u : approach
    notice = Math.max(0, notice - dt)
    banner.visible = seated && notice > 0
    if (ghost.visible) {
      light.color.setHex(caught ? 0x59ffd1 : 0xff6845)
      light.position
        .copy(ghost.position)
        .add(position.set(-1, 1, 2))
        .applyQuaternion(basis)
        .add(rig.position)
      light.intensity = 9 * (1 - clamp(winTime / 0.62, 0, 1))
    } else if (ride && nearest < 520) {
      light.color.setHex(0xff631d)
      light.position.set(0, 3.12, 3.72).applyQuaternion(gate.section.quaternion).add(gate.section.position)
      light.intensity = 36 * (1 - smoothstep(nearest, 100, 520))
    } else light.intensity = 0
  }
  function decorate(booths) {
    for (const b of booths) {
      const props = group(b.root)
      for (const s of sides) {
        const jack = prop.clone()
        jack.position.set(s * 2.1, 1.47, -2.57)
        jack.rotation.y = -s * 0.68
        jack.scale.setScalar(0.3)
        props.add(jack)
        for (let i = 0; i < 5; i++)
          spike(props, bone, s * (2.37 - 0.098 * i), 3.02, -2.33, 0.16 + 0.095 * i, 0.069)
      }
      weld(props)
      b.haunted = props
    }
  }
  return {
    enable,
    update,
    decorate,
    state: () => ({
      enabled,
      active: enabled && local.visible && active,
      found,
      best,
      attempts,
      focus: +focus.toFixed(2),
      caught,
      message: banner.visible ? status : '',
      remaining: +remaining.toFixed(2),
    }),
  }
}

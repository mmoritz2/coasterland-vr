import { celebration } from './passport.js'
import * as T from './assets/three.module.min.js'
import { V, tau, group, box, mesh, iron, rod, weld, label, photo } from './models.js'

// Local metres, origin at the departure platform. The return leg crosses
// the caldera twice. Both lanes wind around the same axis in the barrel roll.
export function infernoTrack() {
  const loop = []
  for (let i = 0; i <= 32; i++) {
    const u = i / 32,
      a = u * tau
    loop.push([35 * (u - Math.sin(a) / tau), 14 + 62 * (1 - Math.cos(a)), 740 + 62 * Math.sin(a)])
  }
  const points = [
    [0, 3, -30],
    [0, 3, -10],
    [0, 3, 14],
    [0, 3, 75],
    [0, 3, 145],
    [0, 6, 200],
    [0, 20, 244],
    [0, 59, 286],
    [0, 129, 330],
    [0, 169, 365],
    [0, 185, 394],
    [0, 188, 407],
    [0, 185, 420],
    [0, 169, 443],
    [0, 129, 465],
    [0, 71, 487],
    [0, 39, 510],
    [0, 20, 541],
    [0, 14, 581],
    [0, 14, 665],
    ...loop,
    [35, 14, 818],
    [42, 22, 870],
    [73, 49, 927],
    [124, 74, 958],
    [178, 89, 961],
    [238, 87, 942],
    [282, 67, 899],
    [301, 32, 835],
    [302, 19, 777],
    [302, 22, 722],
    [302, 31, 650],
    [302, 34, 600],
    [302, 31, 550],
    [302, 21, 480],
    [302, 16, 428],
    [291, 17, 370],
    [251, 29, 311],
    [181, 57, 257],
    [140, 93, 192],
    [134, 98, 131],
    [157, 80, 82],
    [218, 40, 18],
    [245, 22, -39],
    [249, 15, -108],
    [249, 15, -222],
    [241, 24, -288],
    [205, 55, -344],
    [141, 81, -373],
    [81, 75, -365],
    [31, 45, -329],
    [6, 13, -276],
    [0, 3, -222],
    [0, 3, -166],
    [0, 3, -76],
  ]
  return {
    key: 'inferno',
    name: 'Inferno',
    offset: { x: -4600, z: 0 },
    vLift: 8,
    launch: 64,
    acceleration: 11,
    brakeLen: 196,
    duel: 10,
    inversions: 2,
    glow: 0xffbc4b,
    loop: [loop[0], loop.at(-1)],
    twists: [
      [
        [302, 22, 722],
        [302, 21, 480],
      ],
    ],
    pts: points.map((p) => V(...p)),
    mats: {
      rail: 0xff5312,
      spine: 0xc82908,
      tie: 0xe4420e,
      support: 0x3c3941,
      body: 0xff4914,
      trim: 0xffa629,
      seat: 0x1b1c24,
    },
    sign: { text: 'INFERNO', bg: '#421719', fg: '#fff3c5', roof: 0xc23918, post: 0x241c24 },
    zones: [
      [[0, 3, 75], [0, 6, 200], 'Launch'],
      [[0, 188, 407], [0, 14, 665], 'Crater dive'],
      [[302, 22, 722], [302, 16, 428], 'Barrel roll'],
      [[218, 40, 18], [249, 15, -222], 'Lava chute'],
    ].map(([from, to, text]) => ({ from, to, text })),
  }
}

const recordKey = 'coasterland.inferno.v1'
export function raceController(c, fx, pulse) {
  const gates = c.zones.map((z) => (z.i1 - 12) * c.ds)
  const finish = c.iBrake * c.ds - 6
  let best = 0,
    wins = 0
  try {
    const saved = JSON.parse(localStorage.getItem(recordKey))
    best = Number(saved?.best) || 0
    wins = Number(saved?.wins) || 0
  } catch {}
  const outcomes = []
  let rival,
    speed,
    time,
    boost,
    gate,
    hits,
    perfect,
    attempted,
    ready,
    result,
    feedback,
    until,
    lock,
    ranked,
    lead
  function reset() {
    outcomes.length = 0
    rival = c.sStop
    speed = time = boost = gate = hits = perfect = until = lock = lead = 0
    ready = attempted = false
    ranked = true
    feedback = result = ''
  }
  reset()
  function seek() {
    reset()
    rival = c.s
    speed = c.v
    ranked = false
    while (gate < gates.length && gates[gate] < c.s) gate++
  }
  const gap = () => gates[gate] - c.s
  const inRange = () => !attempted && gap() > 0 && gap() <= 132
  function hint(text, duration) {
    feedback = text
    until = time + duration
  }
  function fire() {
    if (c.hold || result || attempted || gate === gates.length || time < lock) return
    if (!inRange()) {
      hint('Wait for gold', 0.7)
      lock = time + 0.4
      return
    }
    const precise = gap() <= 54
    attempted = true
    hits++
    if (precise) perfect++
    outcomes[gate] = precise ? 'perfect' : 'hit'
    boost = precise ? 6.1 : 4.35
    hint(precise ? 'Perfect boost!' : 'Boost!', 2)
    fx(precise ? 'perfect' : 'nitro')
    pulse(precise ? 0.64 : 0.4, 190)
  }
  function step(prev, dt) {
    if (!dt) return
    if (c.laps && prev < c.sStop && c.s >= c.sStop) {
      reset()
      return
    }
    if (result) {
      // Pull both trains into the station together on the brake run.
      rival = c.s - lead * T.MathUtils.clamp((c.L - c.s) / (c.L - finish), 0, 1) * (c.s >= finish ? 1 : 0)
      return
    }
    time += dt
    boost = Math.max(0, boost - dt * 1.05)
    // Opponent accelerates independently, trading an early lead for a
    // slower loop before a hard final sprint. Never rubber-band to the player.
    const pace = 1.0045 + 0.016 * Math.sin(((tau * rival) / c.L) * 3) + 0.038 * Math.cos((tau * rival) / c.L)
    speed = Math.min(c.arrAt(c.spd, rival) * pace, speed + 12 * dt)
    rival += speed * dt
    if (!ready && inRange()) {
      ready = true
      lock = 0
      fx('gold')
      pulse(0.24, 95)
    }
    if (gap() <= 0) {
      if (!attempted) {
        outcomes[gate] = 'miss'
        hint('Missed gate', 1.1)
        fx('miss')
      }
      gate++
      attempted = ready = false
    }
    if (c.s >= finish) {
      time = Math.max(0, time - (c.s - finish) / Math.max(1, c.v))
      lead = c.s - rival
      result = lead > 0 ? 'Victory' : 'Second place'
      if (ranked) {
        wins += Number(lead > 0)
        if (!best || time < best) best = time
        try {
          localStorage.setItem(recordKey, JSON.stringify({ best, wins }))
        } catch {}
      }
      fx(lead > 0 ? 'prize' : 'brake')
      pulse(0.5, 230)
    }
  }
  const ahead = () => (result ? lead : c.s - rival)
  function hud(xr) {
    const d = ahead()
    const split = Math.abs(d) < 0.5 ? 'Tied' : Math.round(Math.abs(d)) + ' m ' + (d > 0 ? 'ahead' : 'behind')
    const action = xr ? 'Trigger' : 'Boost'
    if (result)
      return [
        result + '  ' + time.toFixed(2) + ' s',
        hits + '/4 gates  ·  ' + (ranked ? 'Best ' + best.toFixed(2) + ' s' : 'Practice'),
      ]
    if (c.hold)
      return [
        'Race in ' + Math.ceil(c.hold),
        xr ? 'Trigger on gold  ·  Grip for menu' : 'Press B or tap on gold',
      ]
    if (!attempted && inRange())
      return [
        action + ' now!',
        gap() <= 54 ? 'PERFECT ZONE' : 'Gate ' + (gate + 1) + '  ·  ' + Math.ceil(gap()) + ' m',
      ]
    if (time < until) return [feedback, split]
    if (gate === gates.length) return [split, 'Finish   ' + Math.ceil(finish - c.s) + ' m']
    return [split, 'Gate ' + (gate + 1) + '/4   ·   ' + Math.max(0, Math.ceil(gap())) + ' m']
  }
  return {
    step,
    reset,
    seek,
    fire,
    hud,
    gates,
    finish,
    get extra() {
      return result ? 0 : boost
    },
    get glow() {
      return boost > 2.25 && !result
    },
    get rival() {
      return rival
    },
    get open() {
      return inRange()
    },
    get won() {
      return result === 'Victory'
    },
    state: () => ({
      gates: [...outcomes],
      gate: Math.min(gates.length, gate + 1),
      meters: Math.round(gap()) || 0,
      hits,
      perfect,
      ready: inRange(),
      lead: +ahead().toFixed(2),
      seconds: +time.toFixed(3),
      result,
      ranked,
      best,
      wins,
    }),
  }
}

// A separate scene district keeps the valley and its lights off the GPU
// while racing. All volcanic rock shares one texture and one terrain draw.
function landscape(root, c) {
  const skyMat = photo('caldera')
  skyMat.side = T.BackSide
  skyMat.depthWrite = skyMat.fog = false
  const sky = mesh(root, new T.SphereGeometry(2050, 48, 26), skyMat)
  sky.rotation.y = -1.14
  sky.renderOrder = -100
  const rock = photo('basalt').map
  rock.wrapT = T.RepeatWrapping
  const clock = { value: 0 }
  const lava = new T.ShaderMaterial({
    uniforms: { stone: { value: rock }, clock },
    vertexShader: `varying vec2 v;
    void main(){v=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `uniform sampler2D stone;
    varying vec2 v;uniform float clock;
    void main(){
      vec2 p=v*.021;
      vec3 grit=texture2D(stone,p*.52).rgb;
      vec3 r=texture2D(stone,p+vec2(.002,.009)*clock+grit.bg*.074).rgb;
      float current=sin(v.y*.107+sin(.2*v.x)+clock*.34)+.55*cos(v.x*.14-clock*.35+grit.r);
      float heat=1.-smoothstep(.003,.117,r.g*.64+grit.g*.36-.018*current);
      vec3 col=mix(grit*vec3(.66,.29,.35),vec3(1.,.083,.002)*heat,heat);
      col+=vec3(.63,.57,.038)*pow(heat,12.);
      col=mix(col,vec3(.176,.046,.054),smoothstep(100.,950.,gl_FragCoord.z/gl_FragCoord.w));
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  })
  mesh(root, new T.PlaneGeometry(3300, 3800), lava, 150, 0, 260).rotation.x = -Math.PI / 2
  let seed = 93
  const rng = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const pos = [],
    uv = [],
    colors = [],
    ix = []
  function mountain(x, z, h, r, top = 0.19, volcanic = false) {
    const n = volcanic ? 66 : r > 16 ? 12 : 9,
      m = volcanic ? 13 : 3
    const start = pos.length / 3
    const spokes = Array.from({ length: n }, () => 0.8 + rng() * 0.35)
    const cracks = Array.from({ length: n }, (_, i) => volcanic && (i % 9 === 0 || i % 17 === 0))
    for (let j = 0; j <= m; j++)
      for (let i = 0; i <= n; i++) {
        const v = j / m,
          a = (i / n) * tau
        const k = i % n
        const ridge = spokes[k]
        const slope = volcanic ? (1 - v) ** 1.6 : 1 - v
        const w = r * (top + (1 - top) * slope) * ridge * (k === 0 ? 1 : 0.94 + 0.12 * rng())
        const y = h * (v * 1.05 * (0.47 + 0.53 * ridge) - 0.055)
        pos.push(x + w * Math.cos(a), y, z + w * Math.sin(a))
        uv.push((i / n) * Math.ceil(r * 0.17), v * h * 0.051)
        const heat = volcanic ? Math.max(v ** 12, cracks[k] ? v : 0) : 0
        colors.push(0.65 + heat * 10, 0.48 + heat ** 2 * 1.8, 0.53 - heat * 0.38)
        const o = start + j * (n + 1) + i
        if (j < m && i < n) ix.push(o, o + n + 1, o + 1, o + 1, o + n + 1, o + n + 2)
      }
    const last = start + m * (n + 1)
    const center = pos.length / 3
    pos.push(x, h * (volcanic ? 0.92 : 1.08), z)
    uv.push(0.5, 0.5)
    colors.push(volcanic ? 12 : 0.6, volcanic ? 4 : 0.47, 0.38)
    for (let i = 0; i < n; i++) {
      const a = (i / n) * tau,
        b = ((i + 1) / n) * tau
      const j = pos.length / 3
      for (const [k, angle] of [
        [i, a],
        [i + 1, b],
      ]) {
        pos.push(...pos.slice((last + k) * 3, (last + k) * 3 + 3))
        uv.push(0.5 + Math.cos(angle) * r * 0.021, 0.5 + Math.sin(angle) * r * 0.021)
        colors.push(0.65, 0.5, 0.55)
      }
      ix.push(center, j + 1, j)
    }
  }
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * tau
    mountain(
      150 + Math.cos(a) * (545 + rng() * 230),
      300 + Math.sin(a) * (975 + rng() * 280),
      65 + rng() ** 2 * 238,
      80 + rng() * 112,
    )
  }
  mountain(-265, 560, 267, 221, 0.12, true)
  mountain(434, -40, 194, 134, 0.1, true)
  mountain(90, 1280, 229, 247, 0.16, true)
  // Broken columns and hot vents between the launch and return lanes.
  for (let i = 0; i < 340; i++) {
    const x = -155 + rng() * 610,
      z = -475 + rng() * 1515,
      r = 3 + rng() ** 2 * 44
    if (
      !c.P.some(
        (p, j) => j % 8 === 0 && (p.x - root.position.x - x) ** 2 + (p.z - z) ** 2 < (r * 1.18 + 22) ** 2,
      )
    )
      mountain(x, z, r * (0.44 + rng() * 1.32), r, 0.17 + rng() * 0.48)
  }
  const geom = new T.BufferGeometry()
  for (const [name, data, count] of [
    ['position', pos, 3],
    ['color', colors, 3],
    ['uv', uv, 2],
  ])
    geom.setAttribute(name, new T.Float32BufferAttribute(data, count))
  geom.setIndex(ix)
  geom.computeVertexNormals()
  mesh(
    root,
    geom,
    new T.MeshLambertMaterial({ map: rock, vertexColors: true, emissiveMap: rock, emissive: 0x9a4c49 }),
  )
  const glows = []
  const glow = label(128, 128, (g) => {
    const f = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    f.addColorStop(0, '#ffed97')
    f.addColorStop(0.18, '#ff7709aa')
    f.addColorStop(0.5, '#fe35003b')
    f.addColorStop(1, '#ff220000')
    g.fillStyle = f
    g.fillRect(0, 0, 128, 128)
  })
  const halo = new T.SpriteMaterial({
    map: glow.map,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    fog: false,
  })
  const paths = [],
    scale = [],
    time = []
  function vent(x, z, y, r) {
    const sprite = new T.Sprite(halo)
    sprite.position.set(x, y, z)
    root.add(sprite)
    glows.push([sprite, r])
    for (let j = 0; j < 64; j++) {
      const a = rng() * tau,
        d = r * (0.08 + rng() * 0.3)
      paths.push(x, y, z)
      scale.push(Math.cos(a) * d, r * (0.12 + rng() ** 2 * 0.71), Math.sin(a) * d)
      time.push(rng(), 0.41 + rng() * 0.37, r)
    }
  }
  vent(-265, 560, 259, 155)
  vent(434, -40, 190, 114)
  vent(90, 1280, 218, 122)
  for (const [x, z] of [
    [7, 75],
    [-20, 132],
    [7, 175],
    [-10, 423],
    [11, 574],
    [-18, 618],
    [8, 709],
    [49, 825],
    [272, 699],
    [324, 506],
    [272, 407],
    [228, -98],
    [269, -162],
    [8, -186],
    [-18, -153],
  ])
    vent(x, z, 1.5, 29)
  const sparks = new T.BufferGeometry()
  for (const [key, data] of [
    ['position', paths],
    ['scaleBy', scale],
    ['cycle', time],
  ])
    sparks.setAttribute(key, new T.Float32BufferAttribute(data, 3))
  const embers = new T.Points(
    sparks,
    new T.ShaderMaterial({
      uniforms: { clock },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `uniform float clock;attribute vec3 scaleBy,cycle;varying float heat;
      void main(){
        float s=fract(cycle.x+clock*cycle.y*min(1.,35./cycle.z));
        heat=1.-s;
        vec4 p=modelViewMatrix*vec4(position+scaleBy*vec3(s,4.*s*(1.-s),s),1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=clamp(cycle.z*5./max(.1,-p.z),1.,26.);
      }`,
      fragmentShader: `varying float heat;void main(){
        float f=1.-2.*length(gl_PointCoord-.5);
        gl_FragColor=vec4(1.,.28+heat*.57,.11,heat*smoothstep(0.,.46,f));
      }`,
    }),
  )
  sparks.computeBoundingSphere()
  sparks.boundingSphere.radius += 150
  root.add(embers)
  return (eye, t, comfort) => {
    sky.position.copy(eye)
    sky.position.x -= root.position.x
    clock.value = t
    for (const [s, r] of glows) {
      const size = r * (1 + 0.08 * Math.sin(t * 3 + s.position.z))
      s.scale.set(size, size * 1.27, 1)
    }
    embers.visible = !comfort
  }
}

export function buildCaldera(parent, c, cfg) {
  const root = group(parent, cfg.offset.x)
  const update = landscape(root, c)
  const fireworks = celebration(root, 0, -91)
  let victoryAt = null
  const steel = group(parent)
  const coal = new T.MeshStandardMaterial({ color: 0x272633, metalness: 0.48 })
  const amber = new T.MeshBasicMaterial({ color: 0xff600f })
  const cyan = new T.MeshBasicMaterial({ color: 0x2cdfff })
  const cream = new T.MeshBasicMaterial({ color: 0xffefbc })
  const q = new T.Quaternion(),
    p = V(),
    right = V(),
    up = V()
  // Project the same banked axis as the twin rails. Support only upright
  // spans and leave both paths clear beneath the inside of the loop.
  for (let s = 4; s < c.L; s += 25) {
    c.sampleAt(s, p, q)
    right.set(1, 0, 0).applyQuaternion(q)
    up.set(0, 1, 0).applyQuaternion(q)
    if (up.y < 0.47) continue
    const b = p.clone().addScaledVector(right, cfg.duel).addScaledVector(up, -0.72)
    if (b.y < 0.4) continue
    if (
      !c.P.some((pt, i) => i % 6 === 0 && pt.y < b.y - 4 && (pt.x - b.x) ** 2 + (pt.z - b.z) ** 2 < 15 ** 2)
    ) {
      rod(steel, iron, [b.x, 0, b.z], b.toArray(), 0.25, Math.min(1.2, 0.33 + b.y * 0.008))
    }
    if (b.y > 12) rod(steel, coal, p.clone().addScaledVector(up, -0.73).toArray(), b.toArray(), 0.21)
  }
  const dock = group(steel, cfg.offset.x - cfg.duel, 0, -10)
  box(dock, coal, 0, 1.25, 0, 8.7, 2.5, 47)
  box(dock, iron, 0, 8.2, 0, 9, 0.4, 47)
  for (const side of [-1, 1]) {
    box(dock, cyan, side * 1.47, 2.52, 0, 0.11, 0.05, 47)
    box(dock, cyan, side * 2.9, 7.94, 0, 0.22, 0.12, 47)
    for (let j = -21; j <= 21; j += 6) box(dock, iron, 4 * side, 5.25, j, 0.2, 5.5, 0.2)
  }
  const gates = []
  function portal(s, n) {
    const g = group(steel)
    c.sampleAt(s, g.position, g.quaternion)
    const finish = n === 4
    const mat = finish ? cream : new T.MeshBasicMaterial({ color: 0xf64a0b })
    const decal = label(640, 128, (ctx, w, h) => {
      ctx.fillStyle = '#151423'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#ffefb9'
      ctx.textAlign = 'center'
      ctx.font = '900 87px Arial'
      ctx.fillText(finish ? 'FINISH' : 'BOOST   0' + (n + 1), w / 2, 94)
    })
    gates.push({ s, mat })
    for (const lane of [0, cfg.duel]) {
      const arch = group(g, lane, 1)
      for (const [radius, r, paint] of [
        [4.67, 0.39, coal],
        [4.25, 0.143, lane ? cyan : mat],
        [4.96, 0.09, lane ? cyan : mat],
      ]) {
        mesh(arch, new T.TorusGeometry(radius, r, 6, 40), paint)
      }
      mesh(arch, new T.PlaneGeometry(5.8, 1.16), decal, 0, 4.28, 0.4)
      for (const sign of [-1, 1]) {
        for (let n = 0; n < 3; n++) {
          for (const dir of [-1, 1]) {
            box(
              arch,
              lane ? cyan : mat,
              sign * (3.8 - n * 0.46),
              dir * 0.41,
              0.56,
              0.19,
              1,
              0.21,
            ).rotation.z = sign * dir * -0.57
          }
        }
      }
    }
    if (finish) {
      for (let i = -6; i <= 26; i++)
        for (let j = 0; j < 2; j++)
          box(g, (i + j) % 2 ? cream : coal, i * 0.5, 6 + j * 0.5, 0, 0.51, 0.5, 0.25)
    }
  }
  c.race.gates.forEach(portal)
  portal(c.race.finish, 4)
  for (const [lo, hi, count] of [
    [c.sStop + 29, c.sStop + 155, 13],
    [c.race.gates[3] - 136, c.race.gates[3] - 38, 11],
  ]) {
    for (let j = 0; j < count; j++) {
      const g = group(steel)
      c.sampleAt(T.MathUtils.lerp(lo, hi, j / count), g.position, g.quaternion)
      for (const lane of [0, cfg.duel]) {
        const hoop = group(g, lane, 1)
        for (const [r, thick, mat] of [
          [3.77, 0.21, coal],
          [3.53, 0.073, lane ? cyan : amber],
        ])
          mesh(hoop, new T.TorusGeometry(r, thick, 5, 10), mat)
        for (const sign of [-1, 1]) {
          box(hoop, lane ? cyan : amber, sign * 2.91, 0, 0, 0.09, 0.8, 4)
          box(hoop, coal, sign * 3.16, 0, 0, 0.36, 0.93, 5)
        }
      }
    }
  }
  weld(steel)
  return (eye, t, comfort) => {
    update(eye, t, comfort)
    if (!c.race.won) victoryAt = null
    else victoryAt ??= t
    fireworks(comfort || victoryAt === null ? -1 : t - victoryAt)
    amber.color.setHex(c.race.glow ? 0xffefa1 : 0xff600f)
    for (let i = 0; i < 4; i++) {
      const { s, mat } = gates[i]
      const d = s - c.s
      mat.color.setHex(d > 132 ? 0xff4714 : d > 0 && c.race.open ? (d < 54 ? 0xfff9a3 : 0xffc500) : 0x63ffcf)
    }
  }
}

// The side pods taper toward each coupling. Each strip runs along the same
// cross sections so the paint, air intakes and light pipes meet edge to edge.
export function racingShell(car, front, body, trim, dark, light) {
  const sections = [
    [-1.53, 0.69, 0.82],
    [-1.26, 0.81, 0.94],
    [-0.86, 0.74, 1.02],
    [-0.36, 0.62, 0.985],
    [0.12, 0.63, 0.973],
    [0.52, 0.91, 1.016],
    [0.92, 0.96, 0.93],
    [1.04, 0.82, 0.84],
  ]
  for (const side of [-1, 1]) {
    const ribs = sections.map(([z, h, w]) => [
      [side * 0.782, h - 0.1, z],
      [side * 0.81, h - 0.029, z],
      [side * (w - 0.04), h, z],
      [side * w, h - 0.028, z],
      [side * (w + 0.015), h - 0.071, z],
      [side * (w + 0.038), h - 0.18, z],
      [side * (w - 0.036), 0.292, z],
      [side * (w - 0.053), 0.234, z],
      [side * (w - 0.124), 0.115, z],
      [side * 0.62, 0.071, z],
    ])
    const strips = [dark, body, light, trim, body, body, dark, body, dark]
    strips.forEach((mat, i) => {
      const geom = new T.BufferGeometry(),
        indices = []
      const pos = ribs.flatMap((r) => [...r[i], ...r[i + 1]])
      for (let j = 0; j < ribs.length - 1; j++) {
        const n = j * 2
        indices.push(n, n + 2, n + 1, n + 1, n + 2, n + 3)
      }
      geom.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
      geom.setIndex(side > 0 ? indices : indices.reverse())
      geom.computeVertexNormals()
      mesh(car, geom, mat)
    })
    for (let j = 0; j < 4; j++) {
      const v = box(car, dark, side * 1.039, 0.42 + j * 0.019, -0.96 + j * 0.094, 0.034, 0.171, 0.055)
      v.rotation.x = 0.47
    }
    for (const z of [-1, 0.71]) {
      box(car, dark, 0.63 * side, 0.052, z, 0.3, 0.18, 0.63)
      box(car, trim, 0.79 * side, 0.087, z, 0.038, 0.077, 0.44)
    }
    box(car, body, 0.42 * side, 1.46, 0.32, 0.51, 0.32, 0.14)
    box(car, light, 0.42 * side, 1.55, 0.4, 0.38, 0.028, 0.018)
    box(car, dark, 0.42 * side, 1.48, 0.398, 0.19, 0.06, 0.025)
    if (!front) continue
    // Sloped nose, paired running lamps and a recessed instrument panel.
    const bonnet = box(car, body, 0.389 * side, 0.63, -1.806, 0.806, 0.14, 0.81)
    bonnet.rotation.set(-0.337, 0, -side * 0.078)
    box(car, dark, 0.389 * side, 0.415, -2.174, 0.774, 0.23, 0.088)
    box(car, light, 0.401 * side, 0.458, -2.226, 0.655, 0.048, 0.034).rotation.z = 0.126 * side
    box(car, trim, 0.767 * side, 0.64, -1.778, 0.098, 0.086, 0.776).rotation.x = -0.34
    box(car, dark, 0.403 * side, 0.727, -1.766, 0.43, 0.04, 0.326).rotation.x = -0.33
    for (let j = 0; j < 4; j++)
      box(car, trim, 0.403 * side, 0.696 + j * 0.024, -1.897 + j * 0.07, 0.346, 0.029, 0.028).rotation.x =
        -0.3
  }
  if (front) {
    box(car, dark, 0, 0.803, -1.48, 1.54, 0.055, 0.162)
    for (const s of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        box(car, j < 4 ? light : trim, s * (0.15 + j * 0.098), 0.833, -1.453, 0.074, 0.011, 0.035)
      }
    }
  }
}

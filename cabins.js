import * as T from './assets/three.module.min.js'
import { V, group, box, rod, mesh, pipe, finish, label, weld, chrome, leather, iron } from './models.js'

// Rounded, changing cross sections along a part's local Z axis. The subtle
// rolled edges catch the park environment even when the car is in shade.
function mould(parent, mat, sections, round = 0.44) {
  const n = 24,
    p = [],
    idx = []
  const curve = (a) => Math.sign(a) * Math.abs(a) ** round
  for (const [z, w, h, y = 0, x = 0] of sections) {
    for (let j = 0; j < n; j++) {
      const a = (j * 2 * Math.PI) / n
      const i = p.length / 3,
        next = i + (j === n - 1 ? 1 - n : 1)
      p.push(x + w * curve(Math.cos(a)), y + h * curve(Math.sin(a)), z)
      if (i >= n) idx.push(i - n, next - n, i, next - n, next, i)
    }
  }
  for (const k of [0, p.length / 3 - n]) {
    for (let j = 1; j < n - 1; j++) idx.push(k, k + j + (k ? 0 : 1), k + j + (k ? 1 : 0))
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  geo.setIndex(idx)
  geo.computeVertexNormals()
  return mesh(parent, geo, mat)
}
const carbon = finish(0x303542, 0.39, 0.32)
carbon.onBeforeCompile = (shader) => {
  shader.vertexShader =
    'varying vec3 fibre;\n' +
    shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfibre=position;')
  shader.fragmentShader =
    'varying vec3 fibre;\n' +
    shader.fragmentShader.replace(
      '#include <color_fragment>',
      `
    #include <color_fragment>
    vec2 q=vec2(fibre.x+.27*fibre.z,fibre.y-.81*fibre.z)*650.;
    float weave=sin(q.x+q.y)*sin(q.y-q.x);
    diffuseColor.rgb*=.85+.34*weave*(1.-smoothstep(.45,2.8,length(fwidth(q))));
  `,
    )
}
const gunmetal = finish(0x677487, 0.63, 0.28)
const rubber = finish(0x10141c, 0.055, 0.66)
function bolt(parent, x, y, z, r) {
  rod(parent, rubber, [x, y, z], [x, y, z + 0.006], r * 1.28, r * 1.28, 14)
  rod(parent, chrome, [x, y, z + 0.006], [x, y, z + 0.012], r, r, 6)
  rod(parent, rubber, [x, y, z + 0.012], [x, y, z + 0.013], r * 0.43, r * 0.43, 6)
}
function grip(parent, a, b, r, led) {
  const axis = V(...b).sub(V(...a))
  const point = (u) =>
    V(...a)
      .addScaledVector(axis, u)
      .toArray()
  const section = (m, u, w, rad) => rod(parent, m, point(u - w), point(u + w), rad, rad, 16)
  section(rubber, 0.5, 0.51, r)
  for (let j = 0; j < 18; j++)
    section(leather, 0.13 + 0.0435 * j, 0.0175, r * (1 + 0.092 * Math.sin((j * Math.PI) / 17)))
  for (const u of [0, 0.96]) {
    section(gunmetal, u + 0.02, 0.039, r * 1.15)
    section(chrome, u + 0.022, 0.01, r * 1.165)
    section(led, u ? 0.919 : 0.081, 0.013, r * 1.094)
  }
}
export function cabin(rig) {
  // One interior shared by all standard trains. It only travels with the occupied row.
  const root = group(rig)
  root.visible = false
  const shell = finish(0xff3312, 0.35, 0.22),
    led = new T.MeshBasicMaterial()
  const fixed = group(root)
  for (const s of [-1, 1]) {
    const edge = s * 0.815 - 0.42
    const side = group(fixed, edge, 0, 0)
    // Recessed side liner below the lip with an anodised inset and a footwell.
    box(side, carbon, -s * 0.062, -0.794, -0.633, 0.094, 0.6, 1.518)
    pipe(
      side,
      gunmetal,
      [
        [-s * 0.127, -0.902, -1.335],
        [-s * 0.128, -0.699, -1.19],
        [-s * 0.129, -0.622, -0.88],
        [-s * 0.128, -0.533, -0.449],
        [-s * 0.123, -0.627, 0.063],
      ],
      0.029,
      20,
    )
    for (let j = 0; j < 6; j++)
      box(side, iron, -s * 0.121, -0.819, -0.961 + 0.101 * j, 0.024, 0.245, 0.051).rotation.x = -0.23
    mould(side, shell, [
      [-1.58, 0.057, 0.04, -0.52],
      [-1.44, 0.094, 0.112, -0.463],
      [-1.16, 0.102, 0.155, -0.452],
      [-0.87, 0.091, 0.174, -0.46],
      [-0.48, 0.095, 0.19, -0.47],
      [0.1, 0.093, 0.15, -0.479],
      [0.64, 0.1, 0.138, -0.46],
    ])
    mould(side, carbon, [
      [-1.48, 0.068, 0.024, -0.393],
      [-1.25, 0.094, 0.046, -0.334],
      [-0.91, 0.097, 0.058, -0.31],
      [-0.61, 0.099, 0.065, -0.31],
      [-0.45, 0.101, 0.048, -0.311],
      [0.44, 0.102, 0.046, -0.36],
    ])
    for (const [mat, y, r] of [
      [chrome, -0.355, 0.012],
      [led, -0.334, 0.007],
    ]) {
      pipe(
        side,
        mat,
        [
          [-s * 0.08, y - 0.083, -1.51],
          [-s * 0.097, y, -1.2],
          [-s * 0.098, y + 0.024, -0.84],
          [-s * 0.098, y + 0.015, -0.49],
          [-s * 0.106, y - 0.017, -0.2],
        ],
        20,
      )
    }
    pipe(
      side,
      led,
      [
        [0, -0.378, -1.455],
        [0, -0.286, -1.249],
        [0, -0.25, -0.942],
        [-s * 0.071, -0.249, -0.78],
        [-s * 0.074, -0.24, -0.6],
        [-s * 0.07, -0.278, -0.3],
      ],
      0.006,
      28,
    )
    for (let i = 0; i < 7; i++)
      box(side, gunmetal, 0, -0.253, -0.92 + i * 0.046, 0.093, 0.012, 0.017).rotation.y = -s * 0.14
  }
  const deck = group(root, -0.42, 0, 0)
  mould(deck, carbon, [
    [-1.725, 0.64, 0.054, -0.59],
    [-1.563, 0.809, 0.096, -0.53],
    [-1.41, 0.812, 0.164, -0.53],
    [-1.342, 0.79, 0.161, -0.546],
    [-1.288, 0.75, 0.116, -0.562],
  ])
  for (const s of [-1, 1]) {
    const x = 0.421 * s
    const base = group(deck, x, 0, 0)
    box(base, rubber, 0, -0.891, -1.416, 0.807, 0.51, 0.126)
    mould(base, iron, [
      [-1.376, 0.369, 0.085, -0.61],
      [-1.308, 0.35, 0.131, -0.591],
      [-1.274, 0.335, 0.109, -0.593],
      [-1.268, 0.304, 0.078, -0.59],
    ])
    mould(base, rubber, [
      [-1.291, 0.319, 0.081, -0.59],
      [-1.248, 0.305, 0.068, -0.59],
    ])
    for (const k of [-1, 1]) {
      const a = k * 0.232
      box(base, gunmetal, a, -0.788, -1.325, 0.14, 0.226, 0.099)
      box(base, carbon, a, -0.798, -1.291, 0.109, 0.198, 0.092)
      bolt(base, a, -0.839, -1.237, 0.029)
      pipe(
        base,
        gunmetal,
        [
          [a, -0.999, -1.356],
          [k * 0.141, -0.943, -1.265],
          [0, -0.944, -1.26],
        ],
        0.042,
        10,
      )
      for (let i = 0; i < 5; i++) box(base, iron, k * 0.037 * i, -0.835, -1.348, 0.017, 0.129, 0.018)
      const profile = [
        [a, -0.812, -1.34],
        [a, -0.74, -1.29],
        [a, -0.676, -1.25],
        [a, -0.57, -1.076],
        [a * 0.88, -0.54, -1.039],
        [a * 0.68, -0.54, -1.04],
      ]
      pipe(base, chrome, profile, 0.028, 22)
      rod(base, gunmetal, [a, -0.709, -1.285], [a, -0.654, -1.211], 0.044, 0.048, 14)
      bolt(base, a, -0.709, -1.247, 0.023)
      bolt(base, k * 0.293, -0.573, -1.249, 0.012)
      pipe(
        base,
        shell,
        [
          [k * 0.374, -0.59, -1.28],
          [k * 0.355, -0.426, -1.291],
          [k * 0.281, -0.389, -1.303],
          [k * 0.113, -0.381, -1.312],
          [0, -0.381, -1.316],
        ],
        0.031,
        18,
      )
      pipe(
        base,
        led,
        [
          [k * 0.368, -0.526, -1.241],
          [k * 0.335, -0.43, -1.251],
          [k * 0.235, -0.401, -1.26],
          [k * 0.018, -0.4, -1.266],
        ],
        0.008,
        14,
      )
    }
    grip(base, [-0.165, -0.54, -1.04], [0.165, -0.54, -1.04], 0.035, led)
    for (let i = -4; i <= 4; i++)
      box(base, gunmetal, i * 0.043, -0.576, -1.246, 0.023, 0.061, 0.011).rotation.z = -0.27
  }
  weld(root)
  const badge = label(768, 152, () => {})
  const plate = mesh(deck, new T.PlaneGeometry(0.539, 0.107), badge, -0.42, -0.478, -1.231)
  plate.rotation.x = -0.22
  const metal = new T.Color(),
    white = new T.Color(1, 1, 1)
  let previous
  return (c, visible) => {
    root.visible = visible && !!c
    if (!root.visible) return
    if (previous !== c) {
      previous = c
      badge.write((g, w, h) => {
        const ink = '#' + metal.setHex(c.accent).getHexString()
        g.fillStyle = '#080d14'
        g.fillRect(0, 0, w, h)
        g.fillStyle = ink
        for (const side of [-1, 1]) {
          for (let j = 0; j < 3; j++) {
            const x = w / 2 + side * (282 + j * 27)
            g.beginPath()
            g.moveTo(x, 29)
            g.lineTo(x + 17, 29)
            g.lineTo(x - 16, 119)
            g.lineTo(x - 33, 119)
            g.fill()
          }
        }
        g.textAlign = 'center'
        g.font = 'italic 900 84px Inter, Arial'
        g.fillStyle = '#e8f0f1'
        g.fillText(c.name.toUpperCase(), w * 0.5, 108, 443)
      })
    }
    shell.color.setHex(c.trim)
    shell.emissive.copy(shell.color).multiplyScalar(0.093)
    metal.setHex(c.accent)
    led.color.copy(metal).lerp(white, Math.min(0.23, c.v * 0.0022))
  }
}

export function stormTrim(parent, color) {
  const g = group(parent),
    paint = finish(color, 0.32, 0.22)
  const lamps = new T.MeshBasicMaterial({ color })
  paint.emissive.copy(paint.color).multiplyScalar(0.09)
  for (const s of [-1, 1]) {
    const x = s * 0.426
    const arm = group(g, x, 0, 0)
    mould(arm, carbon, [
      [-0.914, 0.081, 0.056, -0.513],
      [-0.762, 0.105, 0.093, -0.476],
      [-0.486, 0.108, 0.107, -0.458],
      [-0.21, 0.113, 0.09, -0.438],
      [0.24, 0.1, 0.075, -0.453],
    ])
    mould(arm, paint, [
      [-0.831, 0.104, 0.037, -0.46],
      [-0.638, 0.118, 0.06, -0.425],
      [-0.383, 0.12, 0.065, -0.41],
      [0.156, 0.115, 0.068, -0.43],
    ])
    pipe(
      arm,
      lamps,
      [
        [-s * 0.094, -0.437, -0.83],
        [-s * 0.116, -0.391, -0.6],
        [-s * 0.121, -0.38, -0.25],
        [-s * 0.113, -0.395, 0.13],
      ],
      0.007,
    )
    for (let i = 0; i < 6; i++)
      box(arm, gunmetal, 0, -0.346, -0.463 + i * 0.057, 0.13, 0.011, 0.019).rotation.y = -0.21 * s
    const high = [x, -0.19, -0.62],
      low = [s * 0.367, -0.4, -0.88]
    grip(g, high, low, 0.0435, lamps)
    rod(arm, gunmetal, [0, -0.352, -0.56], [0, -0.214, -0.612], 0.039, 0.047, 16)
    bolt(arm, 0, -0.189, -0.572, 0.021)
    rod(g, chrome, [s * 0.362, -0.389, -0.887], [s * 0.313, -0.402, -1.062], 0.031, 0.036, 14)
    bolt(g, s * 0.331, -0.397, -0.965, 0.016)
  }
  weld(g)
}

// Moving light along the steel follows each rail in 3D. Reuse the same
// marked section on any track by sampling only when the train passes a tie.
export function runway(scene) {
  const lights = group(scene)
  const count = 184
  const housing = new T.InstancedMesh(new T.BoxGeometry(0.126, 0.1, 1.81), gunmetal, count)
  const beam = new T.InstancedMesh(new T.BoxGeometry(0.091, 0.068, 1.62), new T.MeshBasicMaterial(), count)
  lights.add(housing, beam)
  housing.frustumCulled = beam.frustumCulled = false
  const p = V(),
    q = new T.Quaternion(),
    offset = V(),
    m = new T.Matrix4(),
    unit = V(1, 1, 1),
    c0 = new T.Color()
  let last, at
  return (c, t, night) => {
    lights.visible = !!c
    if (!c) return
    const center = Math.floor(c.s / 2.45)
    const sign = c.backwards ? -1 : 1
    const changed = last !== c || center !== at
    for (let j = 0; j < count / 2; j++) {
      const n = center + (j - 20) * sign
      if (changed) c.sampleAt(2.45 * n, p, q)
      const wave = 0.5 + 0.5 * Math.cos(0.47 * (n * sign - t * 10))
      c0.setHex(c.accent).multiplyScalar((night ? 0.66 : 0.4) + 1.46 * wave ** 4)
      for (let i = 0; i < 2; i++) {
        const k = 2 * j + i
        beam.setColorAt(k, c0)
        if (!changed) continue
        const x = (i ? 1 : -1) * 0.71
        offset.set(x, -0.167, 0).applyQuaternion(q).add(p)
        housing.setMatrixAt(k, m.compose(offset, q, unit))
        offset.set(x, -0.109, 0).applyQuaternion(q).add(p)
        beam.setMatrixAt(k, m.compose(offset, q, unit))
      }
    }
    if (changed) {
      beam.instanceMatrix.needsUpdate = housing.instanceMatrix.needsUpdate = true
      last = c
      at = center
    }
    beam.instanceColor.needsUpdate = true
  }
}

// Grip-space racing gloves. Handedness mirrors the thumb and the finger
// lengths. Only the index finger hinges so no finger tracking is assumed.
export function glove(controller) {
  const root = group(controller.grip)
  const glove = group(root)
  const piping = controller.led
  const fabric = finish(0x232836),
    guard = finish(0x4f5a70),
    stitch = finish(0xbecad4)
  const palm = group(glove)
  mould(
    palm,
    fabric,
    [
      [-0.054, 0.033, 0.013, 0.001, -0.004],
      [-0.041, 0.046, 0.018],
      [-0.018, 0.048, 0.022],
      [0.012, 0.045, 0.021],
      [0.045, 0.035, 0.019, 0.001, -0.002],
      [0.074, 0.034, 0.018],
    ],
    0.71,
  )
  mould(
    palm,
    rubber,
    [
      [0.028, 0.037, 0.023],
      [0.035, 0.04, 0.025],
      [0.058, 0.042, 0.029],
      [0.076, 0.041, 0.028],
      [0.079, 0.038, 0.025],
    ],
    0.79,
  )
  for (const z of [0.035, 0.065]) {
    mould(
      palm,
      piping,
      [
        [z, 0.041, 0.029],
        [z + 0.003, 0.042, 0.029],
      ],
      0.8,
    )
  }
  // Reinforced strap and reflective chevrons over the wrist.
  mould(
    palm,
    guard,
    [
      [0.032, 0.022, 0.003, 0.024],
      [0.04, 0.031, 0.004, 0.025],
      [0.057, 0.03, 0.004, 0.028],
      [0.062, 0.019, 0.002, 0.028],
    ],
    0.48,
  )
  for (let i = -1; i <= 1; i++)
    for (const s of [-1, 1]) {
      const z = 0.044 + i * 0.006
      rod(palm, i === 0 ? piping : stitch, [0, 0.031, z], [0.012 * s, 0.032, z + 0.006], 0.0016)
    }
  mould(
    palm,
    guard,
    [
      [-0.041, 0.032, 0.004, 0.016, -0.005],
      [-0.033, 0.041, 0.005, 0.019],
      [-0.014, 0.034, 0.004, 0.022],
      [0.016, 0.022, 0.003, 0.02],
    ],
    0.59,
  )
  for (const s of [-1, 1])
    pipe(
      palm,
      piping,
      [
        [s * 0.036, 0.019, -0.032],
        [s * 0.034, 0.023, -0.016],
        [s * 0.022, 0.022, 0.007],
        [s * 0.013, 0.021, 0.018],
      ],
      0.00165,
      10,
    )
  const index = group(glove, -0.032, 0.001, -0.039)
  for (let j = 0; j < 4; j++) {
    const finger = j ? group(palm, -0.032 + 0.0215 * j, 0.001, -0.039 + 0.002 * j * j) : index
    const length = [1, 1.04, 0.97, 0.8][j]
    finger.scale.set(j === 3 ? 0.91 : 1, 1, length)
    finger.rotation.x = -0.7 - 0.033 * j
    const skin = group(finger)
    mould(
      skin,
      fabric,
      [
        [-0.042, 0.009, 0.009, -0.001],
        [-0.032, 0.011, 0.011],
        [-0.009, 0.0115, 0.012],
        [0.009, 0.0105, 0.01],
      ],
      0.79,
    )
    mould(
      skin,
      guard,
      [
        [-0.022, 0.007, 0.003, 0.009],
        [-0.009, 0.008, 0.004, 0.011],
        [0.005, 0.006, 0.002, 0.009],
      ],
      0.7,
    )
    box(skin, j === 0 ? piping : stitch, 0, 0.011, -0.025, 0.014, 0.002, 0.0024)
    const mid = group(skin, 0, -0.001, -0.036)
    mid.rotation.x = -1.04
    mould(
      mid,
      fabric,
      [
        [-0.031, 0.008, 0.009],
        [-0.024, 0.01, 0.01],
        [-0.003, 0.011, 0.012],
        [0.007, 0.009, 0.009],
      ],
      0.84,
    )
    for (const z of [-0.008, -0.014, -0.02]) box(mid, guard, 0, 0.0102, z, 0.015, 0.002, 0.003)
    const end = group(mid, 0, 0, -0.025)
    end.rotation.x = -0.88
    mould(
      end,
      fabric,
      [
        [-0.025, 0.004, 0.004],
        [-0.021, 0.009, 0.008],
        [-0.011, 0.009, 0.009],
        [0.003, 0.009, 0.01],
      ],
      0.76,
    )
  }
  const thumb = group(palm, -0.032, -0.013, 0.024)
  thumb.rotation.set(-0.61, 0.34, 0)
  mould(
    thumb,
    fabric,
    [
      [-0.076, 0.006, 0.006, 0.012],
      [-0.069, 0.012, 0.011, 0.01],
      [-0.047, 0.013, 0.014, 0.001],
      [-0.028, 0.016, 0.016],
      [0, 0.017, 0.016],
      [0.008, 0.011, 0.01],
    ],
    0.89,
  )
  pipe(
    thumb,
    guard,
    [
      [-0.013, 0, -0.011],
      [-0.015, 0, -0.031],
      [-0.012, 0.003, -0.046],
      [-0.009, 0.009, -0.064],
    ],
    0.003,
  )
  weld(palm)
  weld(index)
  root.visible = false
  return (menu, dt) => {
    const tracked = !!controller.source?.gripSpace
    controller.model.visible = tracked && menu
    root.visible = tracked && !menu
    if (!root.visible) return
    const s = controller.side === 'left' ? -1 : 1
    root.scale.x = s
    glove.rotation.set(0.04, -0.046, -0.44)
    const pull = controller.source?.gamepad?.buttons[0]?.value || 0
    index.rotation.x = T.MathUtils.damp(index.rotation.x, -0.12 - 0.89 * pull, 28, dt)
  }
}

import * as T from './assets/three.module.min.js'
import { V, label, tau } from './models.js'

const { sin, cos, PI } = Math
const faces = new T.TextureLoader().load('assets/faces.webp')
faces.colorSpace = T.SRGBColorSpace
faces.anisotropy = 4

// Joint coordinates are in metres. All the guests in each detail tier share a
// single mesh, with independent poses, fabric colours and accessories.
const skin = 0,
  top = 1,
  jeans = 2,
  hair = 3,
  accent = 4,
  shoe = 5,
  linen = 6,
  trim = 7
const body = 0,
  head = 1,
  pack = 12,
  cap = 13,
  ponytail = 14
function figure(detail) {
  const high = detail === 2,
    near = detail > 0,
    n = high ? 12 : near ? 7 : 5
  const vertices = [],
    features = [],
    eyes = [],
    triangles = []
  // Each ring is [height, half width, half depth, forward offset, shade].
  function form(joint, part, rows, x = 0, sides = n, sculpt = null) {
    const first = vertices.length / 3
    rows.forEach(([y, w, d, z = 0, tint = 1], k) => {
      for (let j = 0; j < sides; j++) {
        const angle = (tau * j) / sides,
          a = sin(angle),
          b = cos(angle)
        const u = x + w * a
        const face = sculpt && sculpt(u, y, b)
        vertices.push(u, y, z + d * b + (face?.[3] || 0))
        eyes.push(face?.[0] || 0, face?.[1] || 0, face?.[2] || 0)
        features.push(joint, part, tint * (1 + 0.035 * sin(j * 8 + k * 4.4)), near ? 1 : 0)
        if (!k) continue
        const i = first + (k - 1) * sides + j,
          next = first + (k - 1) * sides + ((j + 1) % sides)
        triangles.push(i, next, i + sides, next, next + sides, i + sides)
      }
    })
  }
  function egg(j, p, x, y, z, w, h, d, segments = 7) {
    form(
      j,
      p,
      [
        [-1, 0.02],
        [-0.64, 0.78],
        [0, 1],
        [0.69, 0.76],
        [1, 0.01],
      ].map(([dy, r]) => [y + h * dy, w * r, d * r, z, 0.95 + dy * 0.14]),
      x,
      segments,
    )
  }
  form(body, jeans, [
    [-0.074, 0.125, 0.081],
    [-0.01, 0.161, 0.109],
    [0.074, 0.15, 0.113, 0, 0.65],
  ])
  form(
    body,
    top,
    near
      ? [
          [0.012, 0.16, 0.111, 0, 0.57],
          [0.027, 0.17, 0.122],
          [0.064, 0.165, 0.126, 0, 0.87],
          [0.1, 0.169, 0.123, 0.002, 1.04],
          [0.17, 0.154, 0.113],
          [0.29, 0.175, 0.123, 0.009],
          [0.367, 0.19, 0.137, 0.006],
          [0.442, 0.205, 0.115, -0.009],
          [0.49, 0.173, 0.087, -0.009],
          [0.515, 0.078, 0.073, -0.009, 0.68],
        ]
      : [
          [0.015, 0.17, 0.112],
          [0.24, 0.16, 0.117],
          [0.44, 0.206, 0.117],
          [0.52, 0.066, 0.077],
        ],
  )
  form(
    body,
    skin,
    [
      [0.475, 0.076, 0.069, -0.004, 0.54],
      [0.57, 0.057, 0.064, 0.006, 0.78],
      [0.62, 0.064, 0.068, 0.013],
    ],
    0,
    near ? 8 : 4,
  )
  if (near) {
    form(
      body,
      trim,
      [
        [0.49, 0.094, 0.084, -0.005],
        [0.517, 0.076, 0.074, -0.002],
      ],
      0,
      n,
    )
    form(
      body,
      accent,
      [
        [0.045, 0.169, 0.127],
        [0.056, 0.17, 0.128],
      ],
      0,
      n,
    )
    // Padded day pack, piping and webbing, only worn when on foot.
    egg(pack, accent, 0, 0.253, -0.168, 0.152, 0.235, 0.084, 9)
    egg(pack, jeans, 0, 0.187, -0.223, 0.127, 0.109, 0.045, 8)
    form(pack, linen, [
      [0.203, 0.061, 0.006, -0.266],
      [0.22, 0.061, 0.006, -0.264],
    ])
    for (const s of [-1, 1]) {
      form(
        pack,
        jeans,
        [
          [0.135, 0.019, 0.014, 0.088],
          [0.36, 0.027, 0.016, 0.118],
          [0.48, 0.029, 0.022, 0.073],
          [0.501, 0.027, 0.018, -0.004],
        ],
        0.112 * s,
        6,
      )
      form(
        pack,
        jeans,
        [
          [0.345, 0.026, 0.019, -0.115],
          [0.49, 0.027, 0.021, -0.069],
          [0.501, 0.027, 0.018, -0.003],
        ],
        0.112 * s,
        5,
      )
    }
  }
  // The jaw, cheekbones, bridge of the nose and eye sockets follow a frontal UV projection.
  const skull = high
    ? [
        [0.002, 0.029, 0.049, 0.042],
        [0.014, 0.05, 0.068, 0.025],
        [0.044, 0.069, 0.082, 0.016],
        [0.066, 0.077, 0.09, 0.012],
        [0.082, 0.082, 0.092, 0.01],
        [0.09, 0.084, 0.093, 0.009],
        [0.109, 0.087, 0.093, 0.006],
        [0.126, 0.089, 0.094, 0.004],
        [0.143, 0.09, 0.097, 0.003],
        [0.174, 0.09, 0.097],
        [0.205, 0.078, 0.085],
        [0.227, 0.048, 0.059],
        [0.235, 0.006, 0.009],
      ]
    : [
        [0, 0.04, 0.05, 0.031],
        [0.052, 0.077, 0.09, 0.011],
        [0.13, 0.091, 0.098],
        [0.201, 0.083, 0.086],
        [0.229, 0.034, 0.049],
      ]
  form(head, skin, skull, 0, high ? 28 : near ? 12 : 6, (x, y, b) => {
    const nose = Math.exp(-((x * x) / 0.00016 + (y - 0.087) ** 2 / 0.00072))
    const socket = Math.exp(-((Math.abs(x) - 0.034) ** 2 / 0.00021 + (y - 0.125) ** 2 / 0.0002))
    const blend = T.MathUtils.smoothstep(b, 0.18, 0.66) * (1 - T.MathUtils.smoothstep(y, 0.177, 0.205))
    return [0.502 + x * 3.49, 0.009 + y * 4.68, blend, (nose * 0.027 - 0.006 * socket) * blend]
  })
  // Hair line sweeps behind the ears.
  form(
    head,
    hair,
    [
      [0.042, 0.045, 0.028, -0.063],
      [0.107, 0.093, 0.071, -0.034],
      [0.146, 0.098, 0.086, -0.025],
      [0.199, 0.092, 0.106, -0.008],
      [0.229, 0.076, 0.087, -0.004],
      [0.251, 0.029, 0.041, 0.005],
      [0.253, 0, 0],
    ],
    0,
    n,
  )
  if (near) {
    for (const s of [-1, 1]) egg(head, skin, s * 0.087, 0.101, -0.004, 0.014, 0.034, 0.024)
    egg(ponytail, hair, 0.012, 0.052, -0.108, 0.063, 0.147, 0.052, 9)
    egg(ponytail, hair, 0, 0.158, -0.1, 0.076, 0.066, 0.055)
    form(cap, accent, [
      [0.15, 0.104, 0.124, -0.003, 0.63],
      [0.173, 0.104, 0.122, -0.003],
      [0.234, 0.09, 0.093],
      [0.266, 0.035, 0.046],
      [0.269, 0, 0],
    ])
    egg(cap, accent, 0, 0.163, 0.115, 0.097, 0.009, 0.089, 10)
    egg(cap, linen, 0, 0.203, 0.108, 0.019, 0.017, 0.007)
    if (high) {
      egg(head, hair, -0.031, 0.211, 0.041, 0.059, 0.041, 0.071, 9)
      egg(head, hair, 0.024, 0.218, 0.053, 0.057, 0.036, 0.059, 9)
    }
  }
  for (const [side, s] of [-1, 1].entries()) {
    const thigh = side * 5 + 2,
      shin = thigh + 1,
      foot = thigh + 2,
      arm = thigh + 3,
      fore = thigh + 4
    const m = high ? 9 : near ? 6 : 4
    form(
      thigh,
      jeans,
      near
        ? [
            [-0.46, 0.05, 0.058],
            [-0.426, 0.068, 0.076],
            [-0.37, 0.071, 0.079],
            [-0.219, 0.087, 0.086],
            [-0.083, 0.093, 0.108],
            [0, 0.086, 0.102, 0, 0.69],
            [0.045, 0.071, 0.077],
          ]
        : [
            [-0.44, 0.067, 0.067],
            [0, 0.094, 0.104],
          ],
      0,
      m,
    )
    form(
      shin,
      jeans,
      near
        ? [
            [-0.42, 0.052, 0.057],
            [-0.39, 0.059, 0.062],
            [-0.37, 0.053, 0.057],
            [-0.19, 0.067, 0.077, -0.012],
            [-0.097, 0.073, 0.076, -0.006],
            [0, 0.066, 0.073],
            [0.04, 0.059, 0.055],
          ]
        : [
            [-0.418, 0.052, 0.055],
            [-0.16, 0.071, 0.075],
            [0, 0.069, 0.069],
          ],
      0,
      m,
    )
    form(
      foot,
      shoe,
      [
        [-0.067, 0.061, 0.133, 0.053],
        [-0.027, 0.057, 0.139, 0.055],
        [0.032, 0.054, 0.073, 0.01],
        [0.052, 0.041, 0.048],
      ],
      0,
      m,
    )
    if (near) {
      form(
        foot,
        linen,
        [
          [-0.083, 0.056, 0.127, 0.05, 0.58],
          [-0.073, 0.064, 0.14, 0.053],
          [-0.056, 0.064, 0.14, 0.053],
        ],
        0,
        m,
      )
      if (high)
        for (let k = 0; k < 3; k++)
          egg(foot, linen, 0, 0.019 - 0.008 * k, 0.084 + k * 0.021, 0.034, 0.004, 0.004, 6)
    }
    form(
      arm,
      top,
      near
        ? [
            [-0.205, 0.061, 0.062],
            [-0.178, 0.073, 0.075],
            [-0.071, 0.082, 0.084],
            [0.01, 0.076, 0.078],
            [0.05, 0.047, 0.052],
            [0.059, 0.014, 0.02],
          ]
        : [
            [-0.205, 0.062, 0.065],
            [0, 0.078, 0.083],
            [0.052, 0.026, 0.032],
          ],
      0,
      m,
    )
    if (near)
      form(
        arm,
        trim,
        [
          [-0.194, 0.068, 0.068],
          [-0.18, 0.074, 0.076],
        ],
        0,
        m,
      )
    form(
      arm,
      skin,
      [
        [-0.312, 0.042, 0.043],
        [-0.255, 0.054, 0.054],
        [-0.182, 0.057, 0.056, 0, 0.76],
      ],
      0,
      m,
    )
    form(
      fore,
      skin,
      [
        [-0.283, 0.032, 0.033],
        [-0.097, 0.048, 0.053],
        [0, 0.047, 0.05],
        [0.03, 0.039, 0.041],
      ],
      0,
      m,
    )
    egg(fore, skin, 0, -0.321, 0.006, 0.031, 0.087, 0.048, m)
    if (near) {
      egg(fore, skin, -s * 0.022, -0.305, 0.041, 0.018, 0.049, 0.019, 5)
      if (s === 1)
        form(
          fore,
          accent,
          [
            [-0.25, 0.038, 0.038],
            [-0.224, 0.04, 0.04],
          ],
          0,
          m,
        )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geo.setAttribute('part', new T.Float32BufferAttribute(features, 4))
  geo.setAttribute('portrait', new T.Float32BufferAttribute(eyes, 3))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  return geo
}

// Each row holds 15 joint transforms followed by eight linear colours with
// the portrait number in the first alpha channel. No draw per guest or bone.
const stride = 68,
  capacity = 160
function batch(scene, detail, limit) {
  const values = new Float32Array(limit * stride * 4)
  const poses = new T.DataTexture(values, stride, limit, T.RGBAFormat, T.FloatType)
  const material = new T.MeshLambertMaterial({ color: 0xffffff })
  material.onBeforeCompile = (shader) => {
    shader.uniforms.poses = { value: poses }
    shader.uniforms.faces = { value: faces }
    shader.vertexShader =
      `
      uniform highp sampler2D poses;
      attribute vec4 part;
      attribute vec3 portrait;
      varying vec3 albedo,faceUV;
      varying vec4 outfit;
      vec4 texel(int column) { return texelFetch(poses, ivec2(column, gl_InstanceID), 0); }
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      int j=int(part.x)*4;
      mat4 joint=mat4(texel(j),texel(j+1),texel(j+2),texel(j+3));
      vec3 objectNormal=mat3(joint)*normal;
      int piece=int(part.y);
      float style=texel(61).a;
      bool sleeve=part.x==5. || part.x==10.;
      bool elbow=part.x==6. || part.x==11.;
      if(style==3. && (sleeve || (elbow && position.y>-.284))) piece=1;
      if(style==2. && (part.x==3. || part.x==8.) && piece==2)piece=0;
      outfit=vec4(position.xy,style,(part.x==0. && piece==1)?part.w:0.);
      albedo=texel(60+piece).rgb*part.z;
      float who=texel(60).a;
      faceUV=vec3((vec2(mod(who,4.),1.-floor(who*.25))+portrait.xy)*vec2(.25,.5),portrait.z);
    `,
        )
        .replace(
          '#include <begin_vertex>',
          `
      vec3 local=position;
      if(part.x==0. && position.y<.48) local.xz*=1.+texel(62).a*(1.-smoothstep(.12,.45,position.y));
      if(style==3. && (sleeve || (elbow && position.y>-.284)))local.xz*=1.09;
      vec3 transformed = (joint*vec4(local,1.)).xyz;
    `,
        )
    shader.fragmentShader =
      'uniform sampler2D faces; varying vec3 albedo,faceUV; varying vec4 outfit;\n' +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      vec3 dye=albedo;
      if(outfit.w>.5){
        vec2 p=outfit.xy;
        int style=int(outfit.z+.5);
        if(style==1 && abs(p.y-.342)<.05){
          dye=mix(dye,vec3(.94,.9,.8),abs(p.y-.342)<.029?.82:.32);
        }else if(style==2 && p.y<.39){
          dye*=.77+.21*smoothstep(.06,.16,abs(fract(p.y*22.)-.5));
        }else if(style==3 && abs(p.x)<.004) dye*=.43;
        if(style==4 && abs(p.x+.095)<.046 && abs(p.y-.376)<.026)
          dye=vec3(1.,.67,.19);
      }
      if(faceUV.z>.01) dye=mix(dye,texture2D(faces,faceUV.xy).rgb,faceUV.z);
      diffuseColor.rgb*=dye;
    `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      outgoingLight+=dye*vec3(.31,.24,.20);
      #include <opaque_fragment>
    `,
        )
  }
  const mesh = new T.InstancedMesh(figure(detail), material, limit)
  mesh.frustumCulled = false
  mesh.count = 0
  scene.add(mesh)
  return { mesh, values, poses, limit }
}

const capFit = new T.Matrix4().makeScale(1.07, 1.05, 1.08)
const torso = new T.Matrix4(),
  upper = new T.Matrix4(),
  lower = new T.Matrix4(),
  joint = new T.Matrix4()
const euler = new T.Euler(),
  vanish = new T.Matrix4().makeScale(0.0001, 0.0001, 0.0001)
function turn(out, parent, x, y, z, rx, ry = 0, rz = 0) {
  out.makeRotationFromEuler(euler.set(rx, ry, rz, 'YXZ')).setPosition(x, y, z)
  if (parent) out.premultiply(parent)
  return out
}
function animate(batch, p, t) {
  const at = batch.mesh.count * stride * 4,
    buffer = batch.values
  const moving = p.speed > 0,
    seated = !!p.mount,
    step = ((t * p.speed) / (1.24 * p.height) + p.id * 0.413) % 1
  const phase = t * 1.8 + p.id,
    idle = sin(phase),
    gait = moving ? cos(tau * step) : 0
  const bounce = moving ? 0.018 * cos(2 * tau * step) : 0
  const wave = p.wave && !moving && !seated ? T.MathUtils.smoothstep(sin(0.79 * t + p.id), 0.32, 0.84) : 0
  turn(
    torso,
    null,
    0,
    bounce,
    0,
    seated ? -0.075 + 0.014 * idle : 0.055 + 0.013 * idle,
    gait * 0.106 + 0.047 * idle,
    -0.037 * gait,
  )
  torso.toArray(buffer, at)
  const neck = turn(
    joint,
    torso,
    0,
    0.54,
    0.019,
    0.012 + 0.043 * sin(phase * 1.31),
    0.27 * sin(0.57 * phase) - gait * 0.08,
    0.05 * idle,
  )
  neck.toArray(buffer, at + 16)
  ;(p.cap ? upper.multiplyMatrices(neck, capFit) : vanish).toArray(buffer, at + 13 * 16)
  ;(p.pony ? neck : vanish).toArray(buffer, at + 14 * 16)
  ;(p.pack ? torso : vanish).toArray(buffer, at + 12 * 16)
  for (let side = 0; side < 2; side++) {
    const s = side ? 1 : -1,
      index = at + (side * 5 + 2) * 16
    let knee = 0.135,
      hip = -0.076 + s * 0.078,
      ankle = 0
    if (moving) {
      const u = (step + 0.5 * side) % 1
      const swing = Math.max(0, (u - 0.5) * 2)
      const forward = u < 0.5 ? 0.31 - 1.24 * u : -0.31 * cos(PI * swing)
      const down = 0.812 + bounce - 0.114 * sin(PI * swing)
      // Two-link inverse kinematics. The stance foot travels opposite the hip
      // at path speed so its shoe stays planted until the heel lifts.
      knee = Math.acos(
        T.MathUtils.clamp(
          (forward * forward + down * down - 0.43 ** 2 - 0.41 ** 2) / (2 * 0.43 * 0.41),
          -1,
          1,
        ),
      )
      hip = -Math.atan2(forward, down) - Math.atan2(0.41 * sin(knee), 0.43 + 0.41 * cos(knee))
      ankle = 0.31 * sin(2 * PI * swing)
    } else if (seated) {
      hip = p.saddle ? -1.12 : -1.512 + 0.044 * idle
      knee = p.saddle ? 1.33 : 1.33 + 0.084 * cos(phase + s)
      ankle = 0.12
    }
    turn(upper, null, s * 0.087, bounce, 0, hip, 0, s * (p.saddle ? 0.41 : 0.052))
    turn(lower, upper, 0, -0.43, 0, knee)
    turn(joint, lower, 0, -0.41, 0, ankle - knee - hip, s * 0.069)
    upper.toArray(buffer, index)
    lower.toArray(buffer, index + 16)
    joint.toArray(buffer, index + 32)
    const up = seated ? p.up : side ? wave : 0
    const arm = seated ? -0.4 : moving ? -0.02 - s * 0.42 * gait : -0.04 + 0.08 * sin(phase + s)
    const flex = seated ? -1.12 : p.chat && !moving ? -0.73 + 0.37 * sin(phase + s) : -0.29
    turn(upper, torso, s * 0.199, 0.424, 0.001, arm - up * 2.38, 0, s * (0.09 + up * 0.18))
    turn(
      lower,
      upper,
      0,
      -0.287,
      0,
      flex * (1 - up) - up * 0.76,
      s * (seated ? -0.15 : 0.03),
      s * up * 0.15 * sin(phase * 2.7),
    )
    upper.toArray(buffer, index + 48)
    lower.toArray(buffer, index + 64)
  }
  buffer.set(p.palette, at + 240)
}

const skins = [0xd29476, 0xd09675, 0x794734, 0xe1a88b, 0xb57350, 0xb97a5b, 0xd19474, 0x966245]
const hairColors = [0x49332b, 0x201a1b, 0x241c19, 0xb88955, 0x251a1a, 0x362625, 0x723f2f, 0x231b1c]
const shirts = [
  0x226765, 0xd64835, 0xeff0e3, 0xf5a842, 0x284766, 0x81568b, 0x1d3146, 0x64a9ad, 0xf78069, 0x96a255,
  0x294991,
]
const pants = [0x24334b, 0x465b71, 0xb19772, 0x38353e, 0x567997]
function outfit(id, uniform) {
  const face = (id * 5 + Math.floor(id / 7)) % 8
  const palette = new Float32Array(32)
  const shirt = uniform ? 0x007a82 : shirts[(id * 7 + Math.floor(id / 8)) % shirts.length]
  const fabric = [
    skins[face],
    shirt,
    pants[id % pants.length],
    hairColors[face],
    uniform ? 0xeab24d : shirts[(id * 3 + 2) % shirts.length],
    id % 3 ? 0x2c2932 : 0xb97243,
    0xfff6db,
    id % 2 ? 0xe4dec9 : 0x16212e,
  ]
  fabric.forEach((c, i) => new T.Color(c).toArray(palette, i * 4))
  palette[3] = face
  palette[7] = uniform ? 4 : id % 4
  palette[11] = uniform ? 0 : (((id * 17) % 11) - 3) * 0.033
  return {
    id,
    palette,
    pony: [1, 3, 4, 6].includes(face),
    cap: uniform || id % 5 === 1,
    height: 0.925 + ((id * 47) % 41) * 0.0035,
    width: 0.82 + ((id * 19) % 31) * 0.011,
    speed: 0,
    up: 0,
  }
}

// A continuous loop with semicircular turns keeps the same walkers on the
// avenue. A companion walks on a wider radius at the same pace.
function boulevard(p, t) {
  const r = p.outer ? 2.53 : 1.4,
    h = 138,
    turn = PI * r,
    length = 2 * (turn + h)
  const s = (((p.along + t * p.speed) % length) + length) % length
  if (s < h) {
    p.x = 42 - r
    p.z = -68 + s
    p.yaw = 0
  } else if (s < h + turn) {
    p.yaw = (s - h) / r
    p.x = 42 - r * cos(p.yaw)
    p.z = 70 + r * sin(p.yaw)
  } else if (s < 2 * h + turn) {
    p.x = 42 + r
    p.z = 70 - (s - h - turn)
    p.yaw = PI
  } else {
    p.yaw = PI + (s - 2 * h - turn) / r
    p.x = 42 - r * cos(p.yaw)
    p.z = -68 + r * sin(p.yaw)
  }
}
export function createVisitors(scene, coasters, rides, shops) {
  const tiers = [batch(scene, 0, capacity), batch(scene, 1, 48), batch(scene, 2, 16)]
  const guests = []
  function add(x, z, yaw, props = {}, staff = false) {
    const p = { ...outfit(guests.length + 1, staff), x, y: 0.083, z, yaw, ...props }
    guests.push(p)
    return p
  }
  for (let i = 0; i < 48; i++) {
    const outer = i >= 26
    add(0, 0, 0, {
      outer,
      along: outer ? (i - 26) * 13.24 + 9.3 : i * 10.96 + 2.4,
      speed: outer ? 1.14 : 1.28,
      pack: i % 3 === 0,
    })
  }
  for (const z of [-53, -39])
    for (const side of [-1, 1]) {
      add(42 + side * 3.34, z - 0.93, (side * PI) / 2, { pack: true })
      add(42 + side * 3.27, z + 0.91, (side * PI) / 2 + 0.27, { chat: true })
    }
  for (const z of [-23, -7, 12, 29, 44, 61])
    for (const s of [-1, 1]) {
      add(42 + s * 3.68, z, -s * 0.71, { chat: true })
      add(42 + s * 3.46, z + 1.13, PI + s * 0.21, { pack: true })
    }
  for (let i = 0; i < 30; i++) {
    const a = (i * tau) / 30,
      r = 11 + ((i * 17) % 9)
    const x = 55 + cos(a) * r,
      z = 110 + sin(a) * r
    if (Math.hypot(x - 71, z - 110) > 6.4) add(x, z, -a - PI / 2, { chat: i % 2 === 0, pack: i % 3 === 1 })
  }
  for (const [x, z, yaw] of shops) {
    const at = (side, forward) => [
      x + cos(yaw) * side + sin(yaw) * forward,
      z - sin(yaw) * side + cos(yaw) * forward,
    ]
    add(...at(0.36, 0.41), yaw, { chat: true }, true)
    for (const s of [-1, 1]) add(...at(0.76 * s, 2.47), yaw + PI, { pack: s < 0, chat: s > 0 })
  }
  for (const [x, z, a] of [
    [-79, 102, -PI / 2],
    [152, 108, 0],
    [140, 50, 1.87],
    [-60, 151, 0],
    [94, -32, 1.22],
    [42, -137, PI],
  ]) {
    for (let i = 0; i < 8; i++)
      add(
        x + cos(a) * ((i % 2) - 0.5) - sin(a) * Math.floor(i / 2) * 1.06,
        z - sin(a) * ((i % 2) - 0.5) - cos(a) * Math.floor(i / 2) * 1.06,
        a,
        { pack: i % 3 === 0, chat: i % 2 === 0 },
      )
  }
  function rideGuest(mount, x, y, z, yaw = PI, extra = {}) {
    const p = add(0, 0, 0, {
      mount,
      offset: new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z),
      ...extra,
    })
    // High-backed swing chairs and shoulder restraints sit above the lap-bar seats.
    p.height *= p.train || p.saddle ? 0.91 : 1.055
    p.width = Math.min(p.width, 0.93)
    p.cap = false
  }
  for (const c of coasters) {
    const { x, z } = c.P[c.idxAt(c.sStop)]
    const offshore = !!c.summit
    for (const s of [-1, 1]) {
      for (let k = 0; k < 8; k++)
        add(x + s * 3.48, z + 2.2 - 2.28 * k, (-s * PI) / 2, {
          y: 2.62,
          offshore,
          chat: k % 3 === 0,
          pack: k % 2 === 0,
        })
      add(x + s * 2.28, z + 5.9, PI + s * 0.35, { offshore, y: 2.62, wave: true }, true)
    }
    c.cars.forEach((car, i) => {
      rideGuest(car, -0.42, 0.661, 0.024, PI, { offshore, train: c, cheer: i % 2 === 0 })
      if (i % 2 === 1) rideGuest(car, 0.42, 0.661, 0.024, PI, { offshore, train: c })
    })
  }
  for (const r of rides) for (const guest of r.guests || []) rideGuest(...guest)
  const shade = label(96, 96, (g) => {
    const glow = g.createRadialGradient(48, 48, 0, 48, 48, 47)
    glow.addColorStop(0, '#130b09ad')
    glow.addColorStop(0.52, '#1d100e50')
    glow.addColorStop(1, '#15080b00')
    g.fillStyle = glow
    g.fillRect(0, 0, 96, 96)
  })
  shade.transparent = true
  shade.depthWrite = false
  const shadows = new T.InstancedMesh(new T.PlaneGeometry(1.32, 0.78).rotateX(-PI / 2), shade, capacity)
  shadows.frustumCulled = false
  scene.add(shadows)
  // Project the moving joints onto the pavement along the park's sunlight.
  // All the soft shadows share one transparent draw, including the two feet.
  const penumbra = shade.clone()
  const cast = new T.InstancedMesh(new T.PlaneGeometry().rotateX(-PI / 2), penumbra, 48 * 7)
  cast.frustumCulled = false
  scene.add(cast)
  const shadowTransform = new T.Matrix4(),
    scale = V(),
    hip = V(),
    ankle = V(),
    knee = V(),
    shoulder = V(),
    head = V()
  function segment(a, b, width) {
    const x = b.x - a.x,
      z = b.z - a.z
    shadowTransform
      .makeRotationY(-Math.atan2(z, x))
      .scale(scale.set(Math.hypot(x, z) * 1.37 + width * 0.73, 1, width))
    shadowTransform.setPosition((a.x + b.x) * 0.5, 0.103, (a.z + b.z) * 0.5)
    cast.setMatrixAt(cast.count++, shadowTransform)
  }
  function silhouette(b) {
    const start = b.mesh.count * stride * 4
    function project(v, j, height = 0) {
      v.fromArray(b.values, start + j * 16 + 12)
      v.y += height
      v.applyMatrix4(matrix)
      v.x += 0.768 * (v.y - 0.08)
      v.z -= 0.493 * (v.y - 0.08)
    }
    project(hip, 0)
    project(shoulder, 1, -0.136)
    project(head, 1, 0.128)
    segment(hip, shoulder, 0.61)
    segment(shoulder, shoulder, 0.74)
    segment(head, head, 0.403)
    for (const j of [3, 8]) {
      project(knee, j)
      project(ankle, j + 1)
      segment(hip, knee, 0.327)
      segment(knee, ankle, 0.234)
    }
  }
  const matrix = new T.Matrix4(),
    size = V(),
    here = V()
  const nearby = [],
    facing = V(),
    relative = V()
  let passengers = 0
  function update(eye, t, offshore, inXR, game, camera) {
    camera.getWorldDirection(facing)
    for (const b of tiers) b.mesh.count = 0
    passengers = shadows.count = cast.count = nearby.length = 0
    penumbra.opacity = 0.35 * Math.min(1, scene.backgroundIntensity)
    for (const p of guests) {
      if (game || !!p.offshore !== offshore) continue
      if (p.mount) {
        if (!p.mount.visible) continue
        p.mount.updateWorldMatrix(true, false)
        here.setFromMatrixPosition(p.mount.matrixWorld)
        if (eye.distanceToSquared(here) > 70 ** 2) continue
        here.setFromMatrixPosition(matrix.multiplyMatrices(p.mount.matrixWorld, p.offset))
        if (p.train && p.cheer) p.up = T.MathUtils.smoothstep(p.train.v, 14, 28)
      } else {
        if (p.speed) boulevard(p, t)
        here.set(p.x, p.y + (p.speed ? 0.895 : 0.91) * p.height, p.z)
      }
      p.d = here.distanceToSquared(eye)
      if (p.d > (inXR ? 83 : 113) ** 2 || p.d < 0.36) continue
      if (p.d > 25 && relative.subVectors(here, eye).dot(facing) < -0.38 * Math.sqrt(p.d)) continue
      nearby.push(p)
    }
    nearby.sort((a, b) => a.d - b.d)
    for (const p of nearby) {
      const tier =
        p.d < 10 ** 2 && tiers[2].mesh.count < 16 ? 2 : p.d < 29 ** 2 && tiers[1].mesh.count < 48 ? 1 : 0
      const b = tiers[tier]
      if (b.mesh.count >= b.limit) continue
      if (p.mount) {
        matrix.multiplyMatrices(p.mount.matrixWorld, p.offset)
        passengers++
      } else {
        let x = p.x
        if (p.speed && p.d < 12) x += Math.sign(p.x - 42) * 0.61 * (1 - T.MathUtils.smoothstep(p.d, 0.55, 11))
        if (shadows.count < capacity) {
          matrix.makeRotationY(0.45).setPosition(x + 0.084, p.y + 0.024, p.z - 0.08)
          shadows.setMatrixAt(shadows.count++, matrix)
        }
        matrix.makeRotationY(p.yaw).setPosition(x, p.y + (p.speed ? 0.895 : 0.91) * p.height, p.z)
      }
      matrix.scale(size.set(p.width, p.height, p.height))
      animate(b, p, t)
      if (!p.mount && p.y < 0.1 && p.d < 24 ** 2 && cast.count < 48 * 7) silhouette(b)
      b.mesh.setMatrixAt(b.mesh.count++, matrix)
    }
    shadows.visible = !!shadows.count
    shadows.instanceMatrix.needsUpdate = true
    cast.visible = cast.count > 0
    cast.instanceMatrix.needsUpdate = true
    for (const b of tiers) {
      b.mesh.visible = b.mesh.count > 0
      if (!b.mesh.visible) continue
      b.mesh.instanceMatrix.needsUpdate = true
      b.poses.needsUpdate = true
    }
  }
  return { update, state: () => ({ visitors: shadows.count, passengers, close: tiers[2].mesh.count }) }
}

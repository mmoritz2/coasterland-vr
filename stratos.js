import * as T from './assets/three.module.min.js'
import { V, group, mesh, box, rod, finish, label, weld } from './models.js'

// Tileable value noise with a shared set of octaves for the spray and water.
function turbulence(random) {
  const field = new Float32Array(256 * 256)
  for (let n = 4; n <= 128; n *= 2) {
    const grid = Float32Array.from({ length: n * n }, () => random() - 0.5)
    const value = (x, y) => grid[(x % n) + (y % n) * n]
    const blend = (u) => u * u * (3 - 2 * u)
    for (let i = 0; i < field.length; i++) {
      const x = ((i % 256) * n) / 256,
        y = ((i >> 8) * n) / 256
      const a = Math.floor(x),
        b = Math.floor(y),
        u = blend(x - a),
        v = blend(y - b)
      field[i] +=
        ((1 - v) * ((1 - u) * value(a, b) + u * value(a + 1, b)) +
          v * ((1 - u) * value(a, b + 1) + u * value(a + 1, b + 1))) *
        Math.pow(4 / n, 0.65)
    }
  }
  return field
}

// A bank of soft cloud puffs, generated once and reused for spray. Keep the
// quads in world space so the two headset eyes see the same depth.
function vapor(parent, random, field) {
  const material = label(512, 512, (ctx) => {
    for (let i = 0; i < 240; i++) {
      const x = 105 + 302 * random(),
        y = 155 + 200 * random()
      const r = 16 + 86 * random()
      const g = ctx.createRadialGradient(x, y, 0, x, y, r)
      const l = Math.round(226 + (250 - y) * 0.22)
      g.addColorStop(0, 'rgba(' + l + ',' + l + ',255,.36)')
      g.addColorStop(1, 'rgba(' + l + ',' + l + ',255,0)')
      ctx.fillStyle = g
      ctx.fillRect(x - r, y - r, r * 2, r * 2)
    }
    ctx.globalCompositeOperation = 'destination-in'
    const fade = ctx.createRadialGradient(256, 256, 100, 256, 256, 253)
    fade.addColorStop(0, 'white')
    fade.addColorStop(1, 'transparent')
    ctx.fillStyle = fade
    ctx.fillRect(0, 0, 512, 512)
    const data = ctx.getImageData(0, 0, 512, 512)
    for (let i = 0; i < 512 * 512; i++) {
      const k = ((i >> 1) & 255) + ((i >> 10) << 8)
      const edge = field[k] + 0.33 * field[((i & 255) + (i >> 9) * 256) & 65535]
      const shade = 0.93 + 0.22 * field[k] + 0.41 * (field[k] - field[(k + 1023) & 65535])
      for (let c = 0; c < 3; c++) data.data[4 * i + c] *= shade
      data.data[4 * i + 3] = Math.max(0, data.data[4 * i + 3] * (0.74 + edge * 0.87))
    }
    ctx.putImageData(data, 0, 0)
  })
  material.transparent = true
  material.depthWrite = false
  const wind = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 center = instanceMatrix[3];
      float span = instanceMatrix[0].x;
      if (center.y>100.) center.x += 9.*sin(wind*.13+center.z);
      else center.y+=.32*sin(wind*4.+center.z);
      vec4 mvPosition = modelViewMatrix*center;
      mvPosition.xy += position.xy*vec2(span,instanceMatrix[1].y);
      gl_Position=projectionMatrix*mvPosition;
      `,
      )
  }
  const clouds = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, 260)
  clouds.frustumCulled = false
  parent.add(clouds)
  const transform = new T.Matrix4()
  let count = 0
  function puff(x, y, z, w, h) {
    clouds.setMatrixAt(count++, transform.makeScale(w, h, 1).setPosition(x, y, z))
  }
  // Three distinct decks with an open sightline down the centre of the drop.
  for (const height of [545, 968, 1330]) {
    for (let j = 0; j < 32; j++) {
      const side = j % 2 ? 1 : -1
      const d = 210 + random() * 850
      const w = Math.min(1.55 * d, 320 + random() * 440)
      puff(
        1050 + side * d,
        height + random() * 90 - 45,
        random() * 1570 - 880,
        w,
        w * (0.67 + 0.45 * random()),
      )
    }
  }
  for (let j = 0; j < 36; j++) {
    const side = j % 2 ? 1 : -1
    const y = 480 + (j % 3) * 420 + random() * 122
    puff(1050 + side * (89 + random() * 120), y, -82 - y * 0.05, 105 + 65 * random(), 145)
  }
  for (let j = 0; j < 42; j++) {
    const z = 384 + j * 4
    for (const side of [-1, 1])
      puff(1050 + side * (4.5 + random() * 2), 2 + random() * 2, z, 6 + random() * 5, 8 + random() * 7)
  }
  clouds.count = count
  return (time, night) => {
    wind.value = time
    material.color.set(night ? 0xb8afff : 0xfff5ed)
    material.opacity = night ? 0.54 : 0.8
  }
}

function ocean(parent, scene, field) {
  const foam = new T.DataTexture(
    Uint8Array.from(field, (x) => T.MathUtils.clamp(128 + 135 * x, 0, 255)),
    256,
    256,
    T.RedFormat,
  )
  foam.magFilter = T.LinearFilter
  foam.minFilter = T.LinearMipmapLinearFilter
  foam.generateMipmaps = true
  foam.wrapS = foam.wrapT = T.RepeatWrapping
  foam.needsUpdate = true
  const uniforms = {
    foam: { value: foam },
    sky: { value: scene.background },
    sun: { value: 1 },
    seconds: { value: 0 },
    haze: { value: scene.fog.color },
    density: { value: 0.001 },
  }
  const sea = mesh(
    parent,
    new T.PlaneGeometry(9000, 9000),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 point;
    void main(){
      point=(modelMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
    }`,
      fragmentShader: `varying vec3 point;
    uniform sampler2D sky,foam;
    uniform vec3 haze;
    uniform float density,seconds,sun;
    void main(){
      vec3 ray=point-cameraPosition;
      float d=length(ray);
      vec3 dir=normalize(ray);
      vec2 uv=point.xz;
      float k=seconds*1.7;
      float wave=sin(uv.x*1.1+uv.y*1.7+k)+sin(uv.y*2.3-uv.x*.4-k)+cos(uv.y*.4-uv.x*.7+k);
      float broad=texture2D(foam,uv*.0031+vec2(k*.007,0.)).r*3.-1.5;
      broad+=texture2D(foam,uv.yx*vec2(.013,.029)-vec2(0.,k*.018)).r*2.-1.;
      float n=.11*(wave*(1.-smoothstep(25.,260.,d))+.55*broad);
      vec3 r=reflect(dir,normalize(vec3(n*.55,1.,n)));
      vec3 reflection=texture2D(sky,vec2(atan(r.z,r.x)*.159155+.5,asin(clamp(r.y,0.,1.))*.31831+.5)).rgb;
      vec3 water=mix(sun*vec3(.005,.16,.205)*(1.+.13*broad),reflection,.16+.58*pow(1.-abs(dir.y),3.));
      water+=sun*pow(max(0.,dot(r,normalize(vec3(.32,.32,.86)))),160.);
      gl_FragColor=vec4(mix(water,haze,1.-exp(-density*d*density*d)),1.);
      #include <colorspace_fragment>
    }`,
    }),
    1150,
    -0.32,
    510,
  )
  sea.rotation.x = -Math.PI / 2
  return (time, night) => {
    uniforms.seconds.value = time
    uniforms.sky.value = scene.background
    uniforms.sun.value = night ? 0.27 : 1
    uniforms.density.value = scene.fog.density
  }
}

export function buildStratos(scene, sampleAt, points, peaks, ds, ox, oz) {
  const root = group(scene),
    steel = finish(0x20435b),
    bright = finish(0x9ac9d1)
  const glow = new T.MeshBasicMaterial({ color: 0x6efbff })
  const amber = new T.MeshBasicMaterial({ color: 0xff9638 })
  let seed = 6187
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  box(root, steel, ox, -0.16, oz - 10, 20, 0.34, 68)
  const p = V(),
    q = new T.Quaternion()
  const [drop, first, second, roll] = peaks
  function arch(i, r, light) {
    const frame = group(root)
    sampleAt(i * ds, frame.position, frame.quaternion)
    for (const s of [-1, 1]) {
      box(frame, steel, s * r, 1, 0, 0.72, 2 * r + 0.8, 1.4)
      box(frame, light, s * (r - 0.37), 1, 0, 0.12, 2 * r, 0.65)
      for (const sign of [-1, 1]) {
        box(frame, bright, s * r * 0.75, 1 + sign * r * 0.75, 0, 0.63, 0.72 * r, 1.2).rotation.z =
          (s * sign * Math.PI) / 4
        box(frame, light, s * r * 0.75, 1 + sign * r * 0.75, 0.65, 0.17, 0.72 * r, 0.14).rotation.z =
          (s * sign * Math.PI) / 4
      }
    }
    for (const s of [-1, 1]) {
      box(frame, steel, 0, 1 + s * r, 0, 2 * r, 0.74, 1.4)
      box(frame, light, 0, 1 + s * (r - 0.37), 0, 2 * r, 0.12, 0.7)
    }
    return frame
  }
  // A tapered lattice tower carries the lift and vertical dive.
  for (const s of [-1, 1]) {
    for (const offset of [315, 536]) {
      const at = (y) => [ox + s * (9 + (1600 - y) * 0.012), y, oz + offset]
      rod(root, steel, at(0), at(1600), 2.1, 3.1)
      for (let j = 0; j < 32; j++) {
        const y = j * 50
        const [x, , z] = at(y)
        box(root, j % 4 ? glow : amber, x, y, z, 6.1, 1.8, 6.1)
        const other = at(y + 50)
        other[0] = 2 * ox - other[0]
        if (offset !== 315 || y < 700 || y > 750) rod(root, bright, at(y), other, 0.72)
      }
    }
    for (let j = 0; j < 16; j++) {
      const y = 100 * j
      const x = ox + s * (9 + (1600 - y) * 0.012)
      rod(root, steel, [x, y, oz + 315], [x - 1.2, y + 100, oz + 536], 1.24)
      rod(root, steel, [x, y, oz + 536], [x - 1.2, y + 100, oz + 315], 1.24)
    }
  }
  for (let i = 0; i < drop.start - 85; i += 115) {
    if (points[i].y < 130) continue
    const g = arch(i, 5.1, glow)
    for (const s of [-1, 1]) box(g, glow, 6 * s, 1, 0, 1.5, 0.44, 3)
  }
  for (const [j, feet] of [1320, 2640, 3960, 5280].entries()) {
    const idx = points.findIndex((v) => v.y >= 3 + feet * 0.3048 - 0.02)
    if (idx < 0) continue
    const g = arch(idx, 5.6, amber)
    const sign = label(768, 192, (ctx, w, h) => {
      ctx.fillStyle = '#092033'
      ctx.fillRect(0, 0, w, h)
      ctx.fillStyle = '#9afcff'
      ctx.fillRect(0, 0, 13, h)
      ctx.fillRect(w - 13, 0, 13, h)
      ctx.font = 'bold 122px Arial'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(feet.toLocaleString('en-US') + ' FT', 384, 103)
    })
    mesh(g, new T.PlaneGeometry(8, 2), sign, 0, 5.74, 0.8)
  }
  for (let i = drop.start + 110; i < drop.end - 125; i += 138) arch(i, 6.9, glow)
  for (const region of [first, second, roll]) {
    for (let j = 1; j < 10; j++) {
      const i = region.start + ((region.end - region.start) * j) / 10
      arch(i, 6, j === 5 ? amber : glow)
    }
  }
  // Both loops have open centres. Support them from the sides at the quarter turns.
  for (const loop of [first, second]) {
    for (const u of [0.22, 0.78]) {
      sampleAt((loop.start + (loop.end - loop.start) * u) * ds, p, q)
      for (const s of [-1, 1]) {
        rod(root, steel, [p.x + s * 84, 0, p.z + 60], [p.x + s * 10, p.y, p.z], 2.4, 4)
        rod(root, steel, [p.x + s * 84, 0, p.z - 60], [p.x + s * 10, p.y, p.z], 2.4, 4)
      }
    }
  }
  weld(root)
  const field = turbulence(random)
  const water = ocean(root, scene, field),
    fog = vapor(root, random, field)
  const islands = new T.InstancedMesh(
    new T.DodecahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 1, flatShading: true }),
    520,
  )
  const m = new T.Object3D(),
    color = new T.Color()
  for (let i = 0; i < 520; i++) {
    const a = (i / 520) * Math.PI * 2
    m.position.set(
      1400 + Math.cos(a) * (750 + 420 * random()),
      -9,
      580 + Math.sin(a) * (1770 + 470 * random()),
    )
    m.scale.set(34 + random() * 93, 24 + random() ** 2 * 215, 46 + random() * 112)
    m.rotation.set(0.12 * random(), random() * Math.PI, 0.18 * random())
    m.updateMatrix()
    islands.setMatrixAt(i, m.matrix)
    islands.setColorAt(i, color.set(0x35546b).multiplyScalar(0.56 + 0.7 * random()))
  }
  root.add(islands)
  return {
    update(active, eye, time, night) {
      root.visible = active || eye.x > 840
      if (!root.visible) return
      fog(time, night)
      water(time, night)
    },
  }
}

import * as T from './assets/three.module.min.js'
import { buildIslands } from './islands.js'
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
  material.side = T.DoubleSide
  material.forceSinglePass = true
  const wind = { value: 0 }
  material.onBeforeCompile = (shader) => {
    shader.uniforms.wind = wind
    shader.vertexShader =
      'uniform float wind;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      vec4 center = instanceMatrix[3];
      if (center.y>100.) center.x += 9.*sin(wind*.13+center.z);
      else center.y+=.32*sin(wind*4.+center.z);
      // Fixed crossed planes. Turning your head cannot rotate a cloud across the rails.
      vec3 offset=mat3(instanceMatrix)*position;
      vec4 mvPosition = modelViewMatrix*vec4(center.xyz+offset,1.);
      gl_Position=projectionMatrix*mvPosition;
      `,
      )
  }
  const clouds = new T.InstancedMesh(new T.PlaneGeometry(1, 1), material, 600)
  clouds.frustumCulled = false
  parent.add(clouds)
  const transform = new T.Matrix4()
  let count = 0
  function puff(x, y, z, w, h) {
    const angle = random() * Math.PI
    const scale = V(w, h, 1)
    for (const tilt of [0, Math.PI / 2]) {
      transform
        .makeRotationFromEuler(new T.Euler(0, angle + tilt, 0))
        .scale(scale)
        .setPosition(x, y, z)
      clouds.setMatrixAt(count++, transform)
    }
    if (y > 100) {
      transform
        .makeRotationFromEuler(new T.Euler(-Math.PI / 2, angle, 0, 'YXZ'))
        .scale(scale)
        .setPosition(x, y, z)
      clouds.setMatrixAt(count++, transform)
    }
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
    material.color.set(night ? 0x9dc7f6 : 0xfff5ed)
    material.opacity = night ? 0.45 : 0.58
  }
}

// One continuous sky and ocean. Trace the sea plane from each eye, so the horizon
// never ends at a square mesh boundary or a camera far plane, even at 5,280 feet.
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
  const aurora = new T.TextureLoader().load('assets/aurora.webp')
  const day = new T.TextureLoader().load('assets/daybreak.webp')
  day.colorSpace = aurora.colorSpace = T.SRGBColorSpace
  const uniforms = {
    foam: { value: foam },
    sky: { value: day },
    storm: { value: false },
    brightness: { value: 1 },
    seconds: { value: 0 },
    haze: { value: scene.fog.color },
    density: { value: 0.001 },
  }
  const dome = mesh(
    parent,
    new T.SphereGeometry(1, 32, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 ray;
    void main(){
      ray=position;
      vec4 clip=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position=clip.xyww;
    }`,
      fragmentShader: `varying vec3 ray;
    uniform sampler2D sky,foam;
    uniform vec3 haze;
    uniform bool storm;
    uniform float density,seconds,brightness;
    vec3 above(vec3 d,float lod){
      float h=asin(clamp(d.y,0.,1.));
      float a=atan(-d.x,d.z)*.15915494;
      float u=fract(a+.555);
      float v=.074+h*.585;
      vec3 cloud=textureLod(sky,vec2(u,v),lod).rgb;
      if (u<.04) cloud=mix(textureLod(sky,vec2(1.-u,v),lod).rgb,cloud,smoothstep(0.,.04,u));
      vec3 zenith=storm?vec3(.002,.006,.032):vec3(.002,.035,.158);
      return brightness*mix(cloud,zenith,smoothstep(1.28,1.57,h));
    }
    void main(){
      vec3 d=normalize(ray);
      vec3 color;
      if(d.y>=0.){
        color=above(d,0.);
      }else{
        float dist=(cameraPosition.y+.32)/max(.000001,-d.y);
        vec2 uv=cameraPosition.xz+dist*d.xz;
        float k=seconds*1.4;
        vec2 slope=texture2D(foam,uv*vec2(.016,.032)+vec2(k*.009,0.)).rr;
        slope.y=texture2D(foam,uv.yx*vec2(.028,.05)-vec2(k*.013,0.)).r;
        float farWave=texture2D(foam,uv*.002+vec2(0.,k*.0006)).r;
        float ripple=(sin(uv.x*.7+uv.y*1.7+k)+sin(uv.y*2.3-uv.x*.4-k))*(1.-smoothstep(22.,145.,dist));
        float detail=1.-smoothstep(25.,200.,dist);
        vec2 n=(slope-.5)*(.08+.19*detail)+vec2(.033,.064)*ripple+.045*(farWave-.5);
        vec3 r=reflect(d,normalize(vec3(n.x,1.,n.y)));
        r.y=abs(r.y);
        vec3 reflected=above(r,3.4-1.75*detail);
        float fresnel=pow(1.-abs(d.y),4.);
        float banks=texture2D(foam,uv*.00045).r;
        vec3 sea=mix(vec3(.002,.023,.078),vec3(.004,.255,.317),smoothstep(.32,.87,banks));
        sea*=.65+.56*farWave;
        color=mix(sea,reflected,.17+.65*fresnel);
        color+=vec3(.18,.8,1.)*smoothstep(.81,1.,slope.y+.11*ripple)*.42*detail;
        color+=vec3(1.,.74,.47)*pow(max(0.,dot(r,normalize(vec3(.28,.34,.9)))),240.);
        // A rotating tidal eye directly beneath the summit. Resolve the spiral in
        // ocean coordinates so it stays anchored during the vertical drop.
        vec2 toEye=uv-vec2(1050.,-110.);
        float radius=length(toEye);
        if(radius<335.){
          float arc=atan(toEye.y,toEye.x)+log(1.+radius)*1.56-seconds*.115;
          vec2 spiral=vec2(cos(arc),sin(arc))*(radius*.0017+.11);
          float tide=texture2D(foam,spiral*vec2(1.4,2.)).r;
          float froth=texture2D(foam,spiral*5.).r;
          float crest=smoothstep(.38,.94,tide+.23*froth+.09*cos(arc*5.));
          vec3 whirl=mix(vec3(.003,.054,.15),vec3(.008,.69,.78),crest);
          whirl+=vec3(.65,1.,1.)*smoothstep(.73,.97,froth)*crest;
          whirl*=smoothstep(8.,64.,radius);
          color=mix(color,whirl,1.-smoothstep(168.,335.,radius));
        }
        color=mix(color,haze,.58*(1.-exp(-density*dist*.8)));
        color=mix(color,above(vec3(d.x,0.,d.z),1.),1.-smoothstep(.0,.026,-d.y));
      }
      gl_FragColor=vec4(color,1.);
      #include <colorspace_fragment>
    }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 10
  return {
    foam,
    update(time, night) {
      uniforms.seconds.value = time
      uniforms.storm.value = night || scene.backgroundIntensity < 0.5
      uniforms.sky.value = uniforms.storm.value ? aurora : day
      uniforms.brightness.value = night ? 1 : scene.backgroundIntensity
      uniforms.density.value = scene.fog.density
    },
  }
}

export function buildStratos(parent, scene, sampleAt, points, peaks, ds, ox, oz) {
  const root = group(parent),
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
  const falls = buildIslands(root, random, water.foam, scene)
  return {
    update(active, eye, time, night) {
      root.visible = active || eye.x > 840
      if (!root.visible) return
      fog(time, night)
      water.update(time, night)
      falls(time, night)
    },
  }
}

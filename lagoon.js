import * as T from './assets/three.module.min.js'
import { V, tau, group, mesh, box, rod, oval, finish, iron, chrome, photo, weld } from './models.js'
import { celebration } from './passport.js'

const { sin, cos, PI } = Math
const red = finish(0xff3e1a),
  white = finish(0xfff1d6),
  yellow = finish(0xfaae21),
  teal = finish(0x03797b)
const neon = new T.MeshBasicMaterial({ color: 0x7cfff2 })

function sea(parent) {
  const skyMat = photo('tropics')
  skyMat.depthWrite = skyMat.fog = false
  skyMat.side = T.BackSide
  const sky = mesh(parent, new T.SphereGeometry(2070, 56, 36), skyMat)
  sky.rotation.y = -0.61
  sky.renderOrder = -100
  const time = { value: 0 }
  // Lock the reflection to the sky but leave the small wavelets at world
  // coordinates. No mirrored scene renders are required for either eye.
  const water = new T.ShaderMaterial({
    uniforms: { sky: { value: skyMat.map }, time },
    vertexShader: `varying vec3 v;void main(){vec4 p=modelMatrix*vec4(position,1.);v=p.xyz;
    gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: `varying vec3 v;uniform sampler2D sky;uniform float time;
    void main(){
      vec3 view=normalize(v-cameraPosition);
      float far=smoothstep(180.,1620.,distance(cameraPosition,v));
      vec2 p=v.xz*.08;
      vec3 ripples=texture2D(sky,vec2(p.x*.017+.001*time,.135+.083*sin(p.y*.22+time*.05))).rgb;
      float wave=.018*sin(2.*p.y+1.54*time+sin(p.x*3.))+.009*sin(p.x*7.+p.y*14.-time*2.)+.11*(ripples.g-.16);
      vec3 r=reflect(view,normalize(vec3(wave*.43,1.,wave)));
      vec2 uv=vec2(fract(.75+(atan(r.x,-r.z)-.61)*.159155),.50+asin(clamp(r.y,0.,1.))*.31831);
      vec3 clouds=texture2D(sky,uv).rgb;
      vec3 col=mix(vec3(.004,.129,.195),vec3(.008,.565,.548),.46+.26*sin(v.x*.037+sin(v.z*.053))+wave*2.);
      float glint=pow(max(dot(r,normalize(vec3(.53,.19,-.84))),0.),480.);
      col=mix(col,clouds,.17+.7*pow(1.-abs(view.y),5.))+vec3(1.,.69,.32)*glint;
      col=mix(col,vec3(.53,.743,.773),far);
      gl_FragColor=vec4(col,1.);
      #include <colorspace_fragment>
    }`,
  })
  const sheet = mesh(parent, new T.PlaneGeometry(3900, 3900), water)
  sheet.rotation.x = -PI / 2
  return (p, t) => {
    sky.position.copy(p)
    sheet.position.set(p.x, 0, p.z)
    time.value = t
  }
}

function islands(root, route, end) {
  let seed = 523
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const stone = photo('karst').map
  stone.wrapT = T.RepeatWrapping
  const mat = new T.MeshLambertMaterial({ map: stone, vertexColors: true })
  const leaves = new T.TextureLoader().load('assets/grass.jpg')
  leaves.colorSpace = T.SRGBColorSpace
  const canopy = new T.MeshLambertMaterial({
    map: leaves,
    color: 0xe7ffc9,
    emissiveMap: leaves,
    emissive: 0x627527,
  })
  const foam = new T.MeshBasicMaterial({
    color: 0xc6fff5,
    transparent: true,
    opacity: 0.57,
    depthWrite: false,
  })
  const cascades = [],
    sectors = []
  const flow = { value: 0 }
  const mist = new T.ShaderMaterial({
    uniforms: { time: flow },
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 v;uniform float time;void main(){
      float p=sin(89.*v.x+cos(v.y*13.+time*4.))+sin(33.*v.x+v.y*3.);
      gl_FragColor=vec4(.91,1.,1.,(.43+p*.11+.15*sin(v.y*63.+time*17.+p))*(1.-smoothstep(.19,.5,abs(v.x-.5))));
    }`,
  })
  for (let chunk = -1; chunk <= 6; chunk++) {
    const cliff = group(root)
    const points = [],
      uv = [],
      tints = [],
      faces = []
    const shrubs = [],
      rims = []
    function island(x, z, r, h, fall) {
      const count = r > 68 ? 10 : 15,
        n = 8,
        base = points.length / 3
      const radius = Array.from({ length: count }, () => 0.79 + rand() * 0.26)
      const slope = Array.from({ length: count }, () => 0.81 + rand() * 0.19)
      for (let j = 0; j <= n; j++) {
        const f = j / n
        for (let k = 0; k <= count; k++) {
          const a = (tau * k) / count,
            i = k % count
          const w = r * radius[i] * [1, 0.86, 0.83, 0.81, 0.72, 0.69, 0.56, 0.34, 0.002][j]
          const y = h * (1 - (1 - f) ** 1.24) * (0.28 + 0.72 * slope[i]) - 2
          const xx = x + cos(a) * w,
            zz = z + sin(a) * w
          points.push(xx, y, zz)
          uv.push((k / count) * Math.ceil(r * 0.124), (f * h) / 44)
          const green = j >= 5 || j === 1
          const shade = 0.66 + 0.25 * rand()
          tints.push(green ? 0.42 : shade, green ? 0.92 : shade * 0.94, green ? 0.31 : shade * 0.85)
          const u = base + j * (count + 1) + k
          if (j < n && k < count) faces.push(u, u + count + 1, u + 1, u + 1, u + count + 1, u + count + 2)
          if ((j === 6 || (j === 7 && i % 2 === 0) || (j === 4 && i % 4 === 0)) && k < count) {
            const s = (0.094 + 0.13 * rand()) * r
            shrubs.push([
              xx,
              y,
              zz,
              s,
              new T.Color().setHSL(0.18 + rand() * 0.13, 0.34, 0.46 + rand() * 0.24),
            ])
          }
        }
      }
      rims.push([x, z, r])
      if (fall) {
        const side = Math.sign(route(-z).x - x)
        const start = x + side * 0.56 * r,
          stop = x + side * 1.25 * r
        // Curved sheet accelerates away from the lip before falling.
        const curtain = new T.PlaneGeometry(1, 1, 1, 16)
        const attr = curtain.attributes.position
        for (let i = 0; i < attr.count; i++) {
          const t = 1 - Math.sqrt(0.5 + attr.getY(i))
          attr.setXYZ(
            i,
            T.MathUtils.lerp(start, stop, Math.sqrt(t)),
            h * 0.71 * (1 - t * t),
            z + attr.getX(i) * (10 + 9 * t),
          )
        }
        mesh(cliff, curtain, mist)
        cascades.push([stop, z])
      }
    }
    for (let i = 0; i < 9; i++) {
      const d = chunk * 510 + i * 57
      for (const s of [-1, 1]) {
        const r = 21 + rand() * 42,
          h = 45 + rand() * 172
        const close = i % 4 === 0
        const offset = (close ? 64 : 93 + rand() * 88) + r * 1.32
        island(route(d).x + s * offset, -d, r, h, close && i === 4)
        if (i % 2 === 0)
          island(s * (310 + rand() * 410), -d - 76, 69 + rand() * 103, 102 + rand() * 174, false)
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setAttribute('color', new T.Float32BufferAttribute(tints, 3))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    mesh(cliff, geo, mat)
    const trees = new T.InstancedMesh(new T.IcosahedronGeometry(1, 0), canopy, shrubs.length)
    const m = new T.Matrix4()
    shrubs.forEach(([x, y, z, r, tint], i) => {
      trees.setMatrixAt(i, m.makeScale(r, 0.84 * r, r).setPosition(x, y, z))
      trees.setColorAt(i, tint)
    })
    const edge = new T.InstancedMesh(new T.RingGeometry(0.83, 1.015, 24).rotateX(-PI / 2), foam, rims.length)
    rims.forEach(([x, z, r], i) => edge.setMatrixAt(i, m.makeScale(r, 1, r).setPosition(x, 0.16, z)))
    cliff.add(trees, edge)
    sectors.push({ cliff, trees, edge, center: chunk * 510 + 247 })
  }
  const plumes = new T.InstancedMesh(new T.IcosahedronGeometry(1, 1), foam, cascades.length * 5)
  root.add(plumes)
  const m = new T.Matrix4()
  return (time, d) => {
    // Beyond the haze omit the whole sector. Drop the canopy first.
    for (const r of sectors) {
      const gap = Math.abs(r.center - d)
      r.cliff.visible = gap < 1420
      r.trees.visible = gap < 970
      r.edge.visible = gap < 820
    }
    flow.value = time
    cascades.forEach(([x, z], i) => {
      for (let j = 0; j < 5; j++) {
        const h = 2.2 + 0.7 * sin(time * 4 + j * 3)
        plumes.setMatrixAt(
          i * 5 + j,
          m.makeScale(4, h, 3.1).setPosition(x + 2 * sin(j * 3), 1, z + 3.6 * (j - 2)),
        )
      }
    })
    plumes.instanceMatrix.needsUpdate = true
  }
}
function festival(root, route) {
  const balloons = []
  for (let i = 0; i < 22; i++) {
    const d = i * 133 + 70,
      s = i % 2 ? 1 : -1
    const p = route(d),
      base = p.y + cos(i * 2.2) * 21 + 16
    const balloon = group(root, p.x + s * (64 + 12 * sin(i * 6.32)), base, -d)
    const color = [red, yellow, teal][i % 3]
    const profile = [
      [1, 1.3],
      [2.5, 5],
      [6, 9],
      [8, 14],
      [7.8, 17],
      [6, 20],
      [3, 22],
      [0.02, 22.5],
    ].map((a) => new T.Vector2(...a))
    for (let j = 0; j < 12; j++) {
      mesh(balloon, new T.LatheGeometry(profile, 3, (j * tau) / 12, tau / 12), j % 3 ? color : white)
    }
    box(balloon, iron, 0, -0.7, 0, 2, 1.45, 2)
    for (const s of [-1, 1]) rod(balloon, chrome, [s, -0.7, 0], [s, 2, 0], 0.067)
    weld(balloon)
    balloons.push({ balloon, base, d })
  }
  const bridges = group(root)
  for (const [d, y] of [
    [552, 24],
    [1250, 154],
    [1915, 25],
    [2460, 78],
  ]) {
    const p = route(d),
      arch = group(bridges, p.x, y, -d)
    box(arch, iron, 0, 0, 0, 520, 3, 10)
    for (const s of [-1, 1]) {
      box(arch, red, s * 70, 38 - y / 2, 0, 5, y + 82, 13)
      box(arch, neon, s * 70, 78, 0, 5.2, 2, 13.2)
      for (const side of [-1, 1]) {
        const z = side * 5
        box(arch, red, 0, 1.8, z, 520, 1.2, 1)
        for (let j = 0; j < 32; j++) {
          const a = j / 16,
            b = (j + 1) / 16
          const top = (u) => 20 + 56 * Math.min(u, 2 - u) ** 2
          rod(arch, white, [s * a * 70, top(a), z], [s * b * 70, top(b), z], 0.43)
          rod(arch, red, [s * a * 70, 2, z], [s * a * 70, top(a), z], 0.14)
        }
      }
    }
  }
  weld(bridges)
  return (t, d) => {
    balloons.forEach(({ balloon, base, d: at }, i) => {
      balloon.visible = Math.abs(at - d) < 570
      balloon.position.y = base + sin(t * 0.42 + i) * 2
      balloon.rotation.z = 0.047 * cos(t * 0.73 + i)
    })
  }
}
export function lagoon(root, route, end) {
  const water = sea(root)
  const falls = islands(root, route, end)
  const festivalDay = festival(root, route)
  const parade = celebration(root, route(end).x, -end - 156)
  const finish = group(root, route(end).x, route(end).y, -end)
  for (const side of [-1, 1]) {
    box(finish, iron, side * 49, 0, 0, 2, 112, 3)
    box(finish, neon, side * 47.9, 0, 0, 0.4, 106, 2)
    box(finish, yellow, side * 49, 56, 0, 4, 6, 5)
  }
  for (let i = 0; i < 24; i++)
    for (let j = 0; j < 2; j++) box(finish, (i + j) % 2 ? white : iron, i * 4 - 46, 35 + j * 4, 0, 4.02, 4, 1)
  weld(finish)
  const launch = group(root, 0, route(0).y - 1.24, 0)
  box(launch, iron, 0, 0, 12, 14, 0.33, 58)
  for (const s of [-1, 1]) {
    box(launch, neon, s * 1.53, 0.18, 12, 0.1, 0.05, 57)
    for (let i = 0; i < 12; i++) {
      box(launch, white, s * 5.4, 0.19, 4 * i - 15, 0.23, 0.07, 2.3)
      box(launch, yellow, s * 6.5, 0.22, 4 * i - 15, 0.92, 0.08, 1.72)
    }
  }
  weld(launch)
  let show = 0
  return (eye, d, t, phase, dt, comfort) => {
    finish.visible = d > end - 850
    water(eye, t)
    falls(t, d)
    festivalDay(t, d)
    if (phase !== 'finish') show = 0
    else show += dt
    parade(comfort ? -1 : show)
  }
}

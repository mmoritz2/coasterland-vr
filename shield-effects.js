import * as T from './assets/three.module.min.js'
import { V, group, mesh, tau } from './models.js'
import { leviathan } from './leviathan.js'
import { impact, perfectWindow } from './storm-shield.js'
const { smootherstep: ease } = T.MathUtils
const light = (color) => new T.MeshBasicMaterial({ color })

// An actual curved shield between the passenger and the strike. It remains
// at a fixed distance from the seat as the player leans or looks away.
function barrier(parent) {
  // The concentric rows curve the hexagons around the pilot.
  const plane = new T.PlaneGeometry(5.1, 5.1, 24, 24)
  const p = plane.attributes.position
  for (let i = 0; i < p.count; i++) {
    const d = Math.hypot(p.getX(i), p.getY(i))
    p.setZ(i, 0.142 * Math.min(2.55, d) ** 2)
  }
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    uniforms: {
      ink: { value: new T.Color() },
      charge: { value: 0 },
      beat: { value: 0 },
      strength: { value: 1 },
    },
    vertexShader: `varying vec2 v;
    void main(){ v=position.xy; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `
    varying vec2 v; uniform vec3 ink; uniform float charge,beat,strength;
    void main(){
      vec2 stride=vec2(1.,1.73205);
      vec2 a=mod(v*4.6,stride)-stride*.5;
      vec2 b=mod(v*4.6+stride*.5,stride)-stride*.5;
      vec2 h=abs(dot(a,a)<dot(b,b) ? a:b);
      float edge=max(h.x,dot(h,vec2(.5,.866)));
      float line=smoothstep(.466,.496,edge);
      float r=length(v);
      float growth=charge*2.94;
      float swell=exp(-16.*abs(r-growth+.32));
      float shock=step(0.,beat)*exp(-9.*abs(r-6.*beat));
      float side=smoothstep(.28,1.8,r);
      float fade=(1.-smoothstep(growth-.26,growth,r))*(1.-smoothstep(2.,2.56,r));
      float energy=(.021+.44*line+.20*pow(edge*2.,6.))*(.18+side*.79)+swell*.56+shock*(.44+line);
      gl_FragColor=vec4(mix(ink,vec3(.9,1.,1.),.6*shock),energy*fade*strength);
      #include <colorspace_fragment>
    }`,
  })
  const panel = mesh(parent, plane, mat, 0, 0.23, -2.13)
  panel.renderOrder = 6
  return (age, armed, perfect, comfort) => {
    const u = mat.uniforms
    panel.visible = armed !== null
    if (!panel.visible) return
    u.ink.value.setHex(perfect ? 0xffad25 : 0x30dfff)
    u.charge.value = ease(age - armed, 0, 0.29)
    u.beat.value = age - impact
    u.strength.value = (1 - ease(age - impact, 0.16, 0.74)) * (comfort ? 0.49 : 0.92)
  }
}

// One instanced shower for the entire impact, with a ballistic arc and
// independent angular velocity for each shard.
function corona(parent) {
  const count = 106
  const splinters = new T.InstancedMesh(new T.OctahedronGeometry(1), light(0xffffff), count)
  const m = new T.Matrix4(),
    c = new T.Color(),
    scale = V()
  splinters.frustumCulled = false
  splinters.instanceMatrix.setUsage(T.DynamicDrawUsage)
  parent.add(splinters)
  const halo = mesh(parent, new T.TorusGeometry(1, 0.018, 5, 64), light(0xffffff))
  halo.material.transparent = true
  halo.material.depthWrite = false
  return (t, perfect, comfort) => {
    halo.visible = splinters.visible = t >= 0 && t < 0.86
    if (!halo.visible) return
    halo.position.set(0, 0.52, -3.2 - t * 2)
    halo.material.color.setHex(perfect ? 0xffca3d : 0x56f4ff)
    halo.material.opacity = (comfort ? 0.33 : 0.8) * (1 - ease(t, 0, 0.52))
    halo.scale.setScalar(0.35 + t * 8)
    for (let i = 0; i < count; i++) {
      const angle = i * 2.39996
      const r = 0.35 + t * (2.4 + ((i * 17) % 66) * 0.11)
      const spread = r * Math.cos(angle),
        high = 0.25 + r * Math.sin(angle) - 2.8 * t * t
      const size = (1 - ease(t, 0.18, 0.83)) * (comfort ? 0.48 : 1)
      m.makeRotationZ(angle + t * (i % 11)).scale(
        scale.set(size * (0.09 + (i % 5) * 0.033), size * 0.032, size * 0.046),
      )
      m.setPosition(spread, high, -2.78 - t * (i % 7))
      splinters.setMatrixAt(i, m)
      splinters.setColorAt(i, c.setHex(i % 4 ? (perfect ? 0xffb531 : 0x2befff) : 0xfffbea))
    }
    splinters.instanceMatrix.needsUpdate = splinters.instanceColor.needsUpdate = true
  }
}

function cue(parent) {
  const ring = group(parent)
  const color = light(0xfe434a)
  const indices = [],
    pos = []
  for (let i = 0; i < 44; i++) {
    const a = (i * tau) / 44
    for (const da of [0, 0.096]) {
      for (const r of [0.959, 1]) {
        pos.push(Math.sin(a + da) * r, Math.cos(a + da) * r, 0)
      }
    }
    const j = i * 4
    indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setIndex(indices)
  color.side = T.DoubleSide
  mesh(ring, geo, color)
  return (age, armed, object) => {
    ring.visible = armed === null && age < impact
    if (!ring.visible) return
    const ratio = 1 - age / impact
    const gold = impact - age <= perfectWindow
    geo.setDrawRange(0, Math.ceil(44 * ratio) * 6)
    color.color.setHex(gold ? 0xffcf3d : 0xff5931)
    const distance = -object.position.z
    ring.position.copy(object.position).multiplyScalar(0.62)
    ring.scale.setScalar(0.62 * distance * (0.195 + 0.16 * ratio) * ease(age, 0, 0.42))
  }
}

// A pair of glowing filaments run from the gloves to the shield. Build
// them in seat space to keep up with the hands at full coaster speed.
function currents(parent) {
  const steps = 29,
    indices = [],
    uv = []
  const geo = new T.BufferGeometry()
  const pos = new T.BufferAttribute(new Float32Array(steps * 4 * 3), 3).setUsage(T.DynamicDrawUsage)
  for (let hand = 0; hand < 2; hand++)
    for (let i = 0; i < steps; i++) {
      const k = 2 * (hand * steps + i)
      if (i) indices.push(k - 2, k - 1, k, k - 1, k + 1, k)
      uv.push(-1, i / (steps - 1), 1, i / (steps - 1))
    }
  geo.setIndex(indices)
  geo.setAttribute('position', pos)
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  const mat = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    uniforms: { power: { value: 0 }, tint: { value: new T.Color() } },
    vertexShader: `varying vec2 p;
      void main(){p=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec2 p; uniform vec3 tint; uniform float power;
      void main(){
        float w=abs(p.x);
        float energy=.34*(1.-smoothstep(0.,1.,w))+.64*(1.-smoothstep(.04,.26,w));
        gl_FragColor=vec4(mix(tint,vec3(1.),.73*(1.-smoothstep(.0,.16,w))),power*energy);
        #include <colorspace_fragment>
      }`,
  })
  const zaps = mesh(parent, geo, mat)
  zaps.renderOrder = 7
  zaps.frustumCulled = false
  const start = V(),
    end = V(),
    point = V(),
    across = V()
  return (age, armed, perfect, comfort, hands, pivot) => {
    zaps.visible = armed !== null && age < impact + 0.34
    if (!zaps.visible) return
    mat.uniforms.tint.value.setHex(perfect ? 0xffb525 : 0x19caff)
    mat.uniforms.power.value =
      ease(age - armed, 0, 0.1) * (1 - ease(age, impact + 0.03, impact + 0.34)) * (comfort ? 0.51 : 0.94)
    for (const side of [-1, 1]) {
      const hand = hands?.find((h) => h.side === (side < 0 ? 'left' : 'right') && h.source)
      const aim = hand?.grip.visible ? hand.grip : hand?.c
      if (aim?.visible) {
        start
          .set(0, 0.024, -0.078)
          .applyQuaternion(aim.quaternion)
          .add(aim.position)
          .applyQuaternion(pivot.quaternion)
          .add(pivot.position)
        start.z = Math.min(-0.26, start.z)
      } else start.set(side * 0.426, -0.194, -0.62)
      end.set(side * 1.22, -0.076, -1.91)
      across.subVectors(end, start).cross(start).normalize()
      for (let i = 0; i < steps; i++) {
        const u = i / (steps - 1),
          a = u * tau,
          pulse = Math.sin(Math.PI * u)
        point.lerpVectors(start, end, u)
        point.x += side * pulse * (0.108 + 0.024 * Math.sin(8 * a + age * 10))
        point.y += pulse * (0.122 + 0.038 * Math.cos(3 * a - age * 11) + 0.018 * Math.sin(12 * a + age * 18))
        const w = (0.016 + 0.025 * u) * (0.88 + 0.22 * Math.sin(2 * a - 22 * age))
        const k = ((side > 0 ? steps : 0) + i) * 2
        point.addScaledVector(across, -w)
        pos.setXYZ(k, point.x, point.y, point.z)
        point.addScaledVector(across, 2 * w)
        pos.setXYZ(k + 1, point.x, point.y, point.z)
      }
    }
    pos.needsUpdate = true
  }
}

export function shieldEffects(seat, hanging) {
  const root = group(seat)
  const actor = group(root)
  const animal = group(actor)
  const swim = leviathan(animal)
  const barrierWave = barrier(root)
  const sparks = corona(root)
  const countdown = cue(root)
  const arcs = currents(root)
  const orb = group(actor)
  mesh(orb, new T.IcosahedronGeometry(0.73, 1), light(0xadefff))
  mesh(orb, new T.IcosahedronGeometry(1, 1), new T.MeshBasicMaterial({ wireframe: true, color: 0x24dfff }))
  for (let i = 0; i < 3; i++) {
    const band = mesh(orb, new T.TorusGeometry(1.31, 0.042, 5, 39), light(i ? 0x1de9ff : 0xffb928))
    band.rotation.set(0.75, i * 1.05, i * 0.94)
  }
  root.visible = false
  return (active, age, side, armed, haunted, comfort, hands, pivot) => {
    root.visible = active
    if (!active) return
    const beat = age - impact
    const perfect = armed !== null && armed >= impact - perfectWindow
    const approach = ease(age, 0, 1.06)
    const ready = ease(age, 1, 2.61)
    const lunge = ease(age, 2.51, impact + 0.04)
    const hit = armed !== null
    const repel = ease(beat, 0, 0.84)
    const flee = ease(beat, 0.058, 0.8)
    const width = hands ? 1 : innerWidth / innerHeight
    const shift = side * (1 - ready) * (0.43 + 1.12 * (1 - approach))
    const near = comfort || !haunted ? 7.5 : hit ? 5.6 : 4.34
    const distance = 17 - 6 * approach - 1.2 * ready - lunge * (9.8 - near) + (hit ? 12 * repel : 3 * flee)
    const swing = hit ? side * repel * 2 : -side * flee * 2.17
    actor.position.set(
      (shift * Math.min(1, width * 1.2) + swing) * distance,
      (0.113 + 0.035 * Math.sin(3 * age) + 0.23 * (1 - approach)) * distance + (hit ? repel * 9 : flee * 4),
      -distance,
    )
    // Howl's track runs overhead. Approach on the open side of the rail.
    if (hanging) actor.position.y = -0.07 - actor.position.y * 0.13
    animal.visible = haunted
    orb.visible = !haunted
    orb.rotation.set(age * 1.8, age * 2.6, 0)
    if (haunted) {
      animal.rotation.set(
        0.058 + 0.07 * Math.cos(age * 3) - 0.44 * repel,
        -side * (1.14 * (1 - ready) + 0.1 * Math.sin(7 * age)) + swing * 0.68,
        side * 0.13 * Math.sin(age * 4) - swing * 0.84,
        'YXZ',
      )
      swim(age, ease(age, 1.54, 3.11) * (1 - ease(beat, 0.015, 0.22)))
    }
    countdown(age, armed, actor)
    barrierWave(age, armed, perfect, comfort)
    arcs(age, armed, perfect, comfort, hands, pivot)
    sparks(hit ? beat : -1, perfect, comfort)
  }
}

import * as T from './assets/three.module.min.js'

// Each spark has a velocity and a row of increasingly delayed embers behind
// it. All seven fireworks share one buffer and a single stereo-friendly draw.
function particles() {
  const geometry = new T.BufferGeometry()
  const starts = [],
    velocities = [],
    trail = [],
    colors = []
  let seed = 73013
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const shells = [
    [-0.44, 0.19, 0.68, 0.86, 0],
    [0.42, 0.28, 0.91, 0.92, 1],
    [-0.04, 0.42, 1.27, 1.11, 2],
    [-0.64, 0.34, 1.62, 0.58, 1],
    [0.62, 0.41, 1.72, 0.62, 0],
    [-0.25, 0.17, 2.01, 0.76, 2],
    [0.27, 0.2, 2.09, 0.79, 1],
  ]
  for (const [index, [x, y, at, size, tint]] of shells.entries()) {
    // A gold heart, a coloured outer shell and a halo of drifting sparks.
    const count = 176
    for (let i = 0; i < count; i++) {
      const a = i * 2.39996 + index
      const vy = 1 - (2 * (i + 0.5)) / count
      const horizontal = Math.sqrt(1 - vy * vy)
      const core = i % 6 === 0,
        ring = index === 2 && i % 3 === 0
      const speed = size * (ring ? 0.44 : core ? 0.16 : 0.24 + 0.12 * rand())
      const v = [
        ring ? Math.cos(a) : horizontal * Math.cos(a),
        ring ? 0.23 * Math.cos(a) + 0.055 * Math.sin(a) : vy,
        ring ? 0.29 * Math.sin(a) : horizontal * Math.sin(a),
      ]
      const span = size * (1.19 + rand() * 0.86)
      const glitter = rand()
      for (let j = 0; j < 13; j++) {
        starts.push(x, y, -0.98 - 0.042 * (index % 3))
        velocities.push(...v.map((n) => n * speed))
        trail.push(at, j / 12, span, glitter)
        colors.push(core || ring ? 2 : tint, index, 0)
      }
    }
    // The upward streak and its hazy core.
    for (let j = 0; j < 46; j++) {
      starts.push(x, y, -0.98 - 0.042 * (index % 3))
      velocities.push(0, 0, 0)
      trail.push(at, j / 45, 1, 0)
      colors.push(2, index, 1)
    }
  }
  for (const [key, arr, size] of [
    ['position', starts, 3],
    ['velocity', velocities, 3],
    ['trail', trail, 4],
    ['kind', colors, 3],
  ]) {
    geometry.setAttribute(key, new T.Float32BufferAttribute(arr, size))
  }
  const uniforms = {
    elapsed: { value: 0 },
    palette: { value: [new T.Color(), new T.Color(), new T.Color()] },
    span: { value: 1 },
    power: { value: 1 },
    count: { value: 7 },
    dots: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
    attribute vec3 velocity,kind;
    attribute vec4 trail;
    uniform float elapsed,span,power,count,dots;
    uniform vec3 palette[3];
    varying vec3 tint;
    varying float light;
    void main(){
      float lag=trail.y;
      bool rocket=kind.z>.5;
      float t=elapsed-trail.x-lag*(rocket?.52:.31);
      if(kind.y>=count||t<(rocket?-.66:0.)||t>(rocket?0.:trail.z)){
        gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
      }
      vec3 local=position;
      float radius;
      if(rocket){
        local.y+=t*(.62-.25*t);
        local.x+=t*position.x*.27;
        radius=lag==0.?14.:4.1;
        light=(1.-lag)*.8;
        tint=vec3(1.,.74,.35);
      }else{
        local+=velocity*(1.-exp(-1.04*t));
        local.y+=.048*t-.076*t*t;
        float fade=1.-smoothstep(.16,trail.z,t);
        float flicker=.76+.24*sin(22.*t+trail.w*87.);
        radius=(lag==0.?6.7:3.8)*(.73+trail.w*.45);
        light=fade*pow(1.-lag,.96)*flicker;
        tint=mix(palette[int(kind.x)],vec3(1.,.53,.12),lag*.69);
        if(lag==0.) tint=mix(tint,vec3(1.),.42);
      }
      vec4 view=modelViewMatrix*vec4(local,1.);
      float depth=-view.z/span;
      light*=power*smoothstep(.14,.62,depth);
      if(!rocket)light*=smoothstep(0.,.17,t+lag*.31);
      gl_Position=projectionMatrix*view;
      gl_PointSize=clamp(radius*dots/max(.64,depth),1.5,24.);
    }`,
    fragmentShader: `
    varying vec3 tint;
    varying float light;
    void main(){
      vec2 xy=2.*gl_PointCoord-1.;
      float r=dot(xy,xy);
      float alpha=(exp(-r*5.)*.68+exp(-r*23.)*.97)*(1.-smoothstep(.58,1.,r));
      gl_FragColor=vec4(tint,light*alpha);
      #include <colorspace_fragment>
    }`,
  })
  const stars = new T.Points(geometry, material)
  stars.frustumCulled = false
  stars.renderOrder = 4
  stars.visible = false
  return { stars, uniforms, shells }
}

const colors = [
  [0xff175a, 0x14eaff, 0xffad27],
  [0x00ffc8, 0xb653ff, 0xffd346],
  [0xff6215, 0xff2b85, 0xffd881],
]
export function skyfire(scene, fx, pulse) {
  const { stars, uniforms: u, shells } = particles()
  scene.add(stars)
  let t, age, next, raised, latched, salutes, interactive, allowed, enabled, stick
  const right = new T.Vector3(),
    fwd = new T.Vector3()
  function reset(a, on) {
    enabled = on
    allowed = a.kind !== 'game' && !a.rhythm && !a.flight
    t = raised = salutes = 0
    age = 10
    interactive = latched = stick = stars.visible = false
    next = a.kind === 'walk' ? 1 : a.ref && !a.ref.backwards ? 6 : 10
  }
  function launch(camera, speed, comfort, vr, manual) {
    if (!enabled || !allowed || (age < 4.6 && (interactive || !manual))) return
    // Fix the burst in world space at the moment of the salute. It stays
    // there as the head turns and the train travels past it.
    camera.getWorldPosition(stars.position)
    camera.getWorldDirection(fwd)
    const pitch = Math.asin(T.MathUtils.clamp(fwd.y, -1, 1))
    const span = Math.min(455, 135 + speed * 2.05)
    let elevation = Math.min(pitch, 0.72)
    const floor = (25 - stars.position.y) / span
    elevation = Math.max(elevation, Math.asin(Math.min(0.45, Math.max(-1, floor))) - 0.105)
    stars.rotation.set(elevation, Math.atan2(-fwd.x, -fwd.z), 0, 'YXZ')
    stars.scale.setScalar(span)
    u.span.value = span
    u.dots.value = vr ? 1.65 : Math.min(2, Math.max(1, innerHeight / 680))
    u.count.value = manual ? 7 : 3
    u.power.value = (comfort ? 0.75 : 1) * (manual ? 1 : 0.85)
    const palette = colors[(salutes + Math.floor(t / 17)) % colors.length]
    u.palette.value.forEach((c, i) => c.setHex(palette[i]))
    interactive = manual
    age = u.elapsed.value = 0
    next = t + 16
    stars.visible = true
    if (manual) {
      salutes++
      pulse(0.31, 80)
    }
    fx('comet', -0.28, manual ? 0.98 : 0.44)
  }
  function update(dt, a, camera, speed, hands, vr, comfort, on, night, button) {
    enabled = on
    if (!enabled || !allowed) {
      age = 10
      stars.visible = false
      return
    }
    t += dt
    const before = age
    age += dt
    let fire = button
    if (vr) {
      const up =
        hands.length === 2 &&
        hands.every((h) => {
          const pose = h.grip.visible ? h.grip : h.c
          return h.source && pose.visible && pose.position.y > camera.position.y - 0.12
        })
      const down = hands.some((h) => h.source?.gamepad?.buttons[3]?.pressed)
      raised = up ? raised + dt : 0
      if (!up) latched = false
      if ((!latched && raised >= 0.4) || (down && !stick)) {
        fire = true
        latched = up
      }
      stick = down
    }
    if (fire) launch(camera, speed, comfort, vr, true)
    else if (night && t >= next && !a.storm && !a.ref?.race) launch(camera, speed, comfort, vr, false)
    if (!stars.visible) return
    u.elapsed.value = age
    stars.visible = age < (interactive ? 4.3 : 3.6)
    for (let i = 0; i < u.count.value; i++) {
      const [x, y, at] = shells[i]
      if (before < at + 0.12 && age >= at + 0.12) {
        camera.updateWorldMatrix(true, false)
        right.setFromMatrixColumn(camera.matrixWorld, 0)
        const pan = fwd.set(x, y, -1).normalize().applyQuaternion(stars.quaternion).dot(right)
        fx('bloom', pan, interactive ? (i < 3 ? 0.85 : 0.52) : 0.31)
        if (interactive && i < 3) pulse(0.24, 84, pan < 0 ? 'left' : 'right')
      }
    }
  }
  return {
    reset,
    update,
    state: () => ({
      enabled: enabled && allowed,
      salutes,
      active: stars.visible,
      ready: enabled && allowed && (!interactive || age >= 4.6),
      elapsed: +age.toFixed(2),
    }),
  }
}

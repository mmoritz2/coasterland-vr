import * as T from './assets/three.module.min.js'
import { group, mesh, box, label, gold, iron, photo, weld } from './models.js'
import { record } from './midway.js?v=skyfire'

const $ = (id) => document.getElementById(id)
const key = 'coasterland.passport.v1'
const cycle = (a) => a.motion?.period || { 'Sky Wheel': 52, Carousel: 14, 'Sky Swing': 40 }[a.name]
function task(a) {
  if (a.kind === 'storm') return 'Clear two encounters'
  if (a.kind === 'rhythm') return 'Hit half the notes'
  if (a.kind === 'flight') return 'Fly through 9 rings'
  if (a.ref?.race) return 'Win a race'
  if (a.kind === 'game') return 'Score ' + a.goal + ' points'
  if (a.kind === 'flat') return 'Ride ' + cycle(a) + ' seconds'
  return a.kind === 'walk' ? 'Find all 3 tickets' : 'Finish a lap'
}

// Tickets share a single material. Only mount them while walking, so their
// silhouettes never intrude into the carnival games or train cameras.
function midwayTrail(park) {
  const ticket = label(384, 192, (g, w, h) => {
    g.fillStyle = '#ffbc24'
    g.fillRect(0, 0, w, h)
    g.lineWidth = 7
    g.strokeStyle = g.fillStyle = '#582415'
    g.strokeRect(10, 10, w - 20, h - 20)
    g.font = '900 92px Arial'
    g.textAlign = 'center'
    g.fillText('★', 143, 119)
    g.font = 'bold 24px Arial'
    g.fillText('COASTERLAND', 143, 161)
    for (let i = 0; i < 14; i++) g.fillRect(280 + i * 5, 37, i % 3 === 0 ? 4 : 2, 118)
    g.setLineDash([10, 8])
    g.beginPath()
    g.moveTo(252, 8)
    g.lineTo(252, 182)
    g.stroke()
  })
  const tickets = [-56, -43, -30].map((z) => {
    const g = group(park, 42, 1.25, z)
    g.visible = false
    box(g, gold, 0, 0, 0, 0.62, 0.314, 0.034)
    for (const s of [-1, 1])
      mesh(g, new T.PlaneGeometry(0.62, 0.31), ticket, 0, 0, 0.019 * s).rotation.y = s === 1 ? 0 : Math.PI
    g.rotation.z = 0.21
    return g
  })
  const entrance = group(park, 42, 0, -17)
  const sign = label(1024, 144, (g, w, h) => {
    g.fillStyle = '#1b1222'
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#ffb027'
    g.textAlign = 'center'
    g.font = 'italic 1000 88px Arial'
    g.fillText('INFERNO   •   RACE', 512, 105)
  })
  const lit = new T.MeshBasicMaterial({ color: 0xff9525 })
  const poster = photo('inferno')
  for (const s of [-1, 1]) {
    box(entrance, iron, s * 3.8, 2.25, 0, 0.45, 4.5, 0.44)
    box(entrance, lit, s * 3.8, 2, 0, 0.48, 3.99, 0.21)
    box(entrance, iron, s * 3.8, 1.87, 0, 2, 1.2, 0.49)
    mesh(entrance, new T.PlaneGeometry(1.9, 1.07), poster, s * 3.8, 1.87, -0.26).rotation.y = Math.PI
    mesh(entrance, new T.PlaneGeometry(7.21, 1), sign, 0, 4.01, s * 0.26).rotation.y = s === 1 ? 0 : Math.PI
  }
  box(entrance, lit, 0, 4.01, 0, 7.3, 1.1, 0.485)
  weld(entrance)
  return { tickets, entrance }
}

// Ballistic spark trails in a single point cloud. The display follows game
// time so an open VR menu suspends the show too.
export function celebration(parent, x, z) {
  const pos = [],
    color = [],
    timing = []
  for (let burst = 0; burst < 7; burst++) {
    const tint = new T.Color([0xffac42, 0x47e9ff, 0xff536a, 0xce9dff, 0x65ffca, 0xffd881, 0xff8f23][burst])
    for (let i = 0; i < 86; i++) {
      const a = i * 2.4,
        b = Math.acos(1 - (2 * (i + 0.5)) / 86),
        r = 11 + (i % 3) * 2
      for (let j = 0; j < 6; j++) {
        pos.push(r * Math.sin(b) * Math.cos(a), r * Math.cos(b), r * Math.sin(b) * Math.sin(a))
        timing.push(burst * 0.61 + 0.035 * j, j / 6, burst)
        color.push(tint.r, tint.g, tint.b)
      }
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, data] of [
    ['position', pos],
    ['timing', timing],
    ['tint', color],
  ])
    geo.setAttribute(name, new T.Float32BufferAttribute(data, 3))
  const age = { value: 0 }
  const fire = new T.Points(
    geo,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { age },
      vertexShader: `attribute vec3 timing,tint;uniform float age;varying vec4 c;
    void main(){
      float t=clamp(age-timing.x,0.,2.);
      float i=timing.z;
      vec3 origin=vec3(34.*sin(4.9*i+1.),22.+14.*abs(sin(i)),i*9.);
      vec3 p=origin+position*(1.-exp(-t*1.5));
      p.y+=6.*t-4.9*t*t;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(640./max(1.,gl_Position.w),2.,10.)*(1.-timing.y*.67);
      c=vec4(tint,step(.001,t)*(1.-smoothstep(.8,2.,t))*(1.-timing.y));
    }`,
      fragmentShader: `varying vec4 c;void main(){
      gl_FragColor=vec4(c.rgb,c.a*(1.-smoothstep(.06,.5,length(gl_PointCoord-.5))));
    }`,
    }),
  )
  fire.frustumCulled = false
  fire.visible = false
  fire.position.set(x, 0, z)
  parent.add(fire)
  return (seconds) => {
    fire.visible = seconds > 0 && seconds < 6
    if (fire.visible) age.value = seconds
  }
}

export function parkPassport(park, list, fx, pulse, announce) {
  const { tickets, entrance } = midwayTrail(park)
  const fireworks = celebration(park, 42, 47)
  const earned = new Set()
  const found = new Set()
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    list.forEach((a, i) => {
      if (saved?.stamps?.includes(i)) earned.add(i)
    })
    tickets.forEach((_, i) => {
      if (saved?.tickets?.includes(i)) found.add(i)
    })
  } catch {}
  list.forEach((a, i) => {
    if ((a.kind === 'game' && record(a.id) >= a.goal) || a.ref?.race?.state().wins > 0) earned.add(i)
  })
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify({ stamps: [...earned], tickets: [...found] }))
    } catch {}
  }
  const count = () => earned.size + ' / ' + list.length
  const race = list.findIndex((a) => a.ref?.race)
  function open(choose) {
    $('stampList').replaceChildren(
      ...list.map((a, i) => {
        const el = document.createElement('button')
        el.classList.toggle('earned', earned.has(i))
        const title = document.createElement('strong')
        const sub = document.createElement('span')
        title.textContent = a.name
        sub.textContent = earned.has(i) ? '✓  Stamped' : task(a)
        el.append(title, sub)
        el.onclick = () => {
          $('passport').close()
          choose(i)
        }
        return el
      }),
    )
    $('stampTotal').textContent = count() + ' stamps'
    $('passport').showModal()
  }
  let until = 0,
    show = -10,
    eligible = true
  function notify(message, t, xr) {
    if (xr) announce(message, 3)
    else {
      $('stampToast').textContent = message
      $('stampToast').hidden = false
      until = t + 3
    }
  }
  function reset() {
    until = 0
    eligible = true
    $('stampToast').hidden = true
    tickets.forEach((o) => (o.visible = false))
    fireworks(-1)
    show = -10
  }
  function update(id, t, elapsed, pos, xr, comfort, midway) {
    const a = list[id]
    if (until && t >= until) {
      $('stampToast').hidden = true
      until = 0
    }
    if (a.kind === 'walk') {
      for (const [i, g] of tickets.entries()) {
        if (found.has(i)) continue
        g.visible = true
        g.rotation.y = Math.PI + 0.57 * Math.sin(t * 2 + i)
        g.position.y = 1.23 + 0.08 * Math.sin(t * 2.4 + i)
        if (Math.hypot(g.position.z - pos.z, g.position.x - pos.x) > 1.72) continue
        found.add(i)
        g.visible = false
        save()
        if (found.size === tickets.length) show = t
        else {
          fx('score')
          if (xr) pulse(0.29, 95)
          notify('Golden ticket   ' + found.size + ' / 3', t, xr)
        }
      }
      fireworks(comfort ? -1 : t - show)
    }
    if (earned.has(id) || !eligible) return
    const complete = a.storm
      ? a.storm.complete
      : a.rhythm
        ? a.rhythm.complete
        : a.flight
          ? a.flight.complete
          : a.ref?.race
            ? a.ref.race.won
            : a.ref
              ? a.ref.laps > 0
              : a.kind === 'game'
                ? midway.score >= a.goal
                : a.kind === 'walk'
                  ? found.size === tickets.length
                  : elapsed >= cycle(a)
    if (!complete) return
    earned.add(id)
    save()
    if (!a.storm && !a.rhythm && !a.flight && !a.ref?.race && a.kind !== 'game') fx('prize')
    if (xr) pulse(0.32, 170)
    notify(
      earned.size === list.length
        ? '★  Passport complete!'
        : '★  ' + a.name + '   ·   ' + earned.size + '/' + list.length + ' stamps',
      t,
      xr,
    )
  }
  return {
    earned,
    count,
    open,
    reset,
    update,
    seek: () => {
      eligible = false
    },
    clear: (x, z) => Math.abs(z - entrance.position.z) > 0.57 || Math.abs(Math.abs(x - 42) - 3.8) > 1.25,
    near: (pos) =>
      Math.abs(pos.z - entrance.position.z) < 4.6 && Math.abs(pos.x - 42) < 3.5 ? list[race] : null,
    state: () => ({ stamps: [...earned], tickets: found.size, total: list.length }),
  }
}

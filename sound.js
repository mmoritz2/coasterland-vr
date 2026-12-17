// The park shares one Web Audio graph. Field recordings sit under the ride and impact layers.
export function createSound() {
  const ac = new AudioContext()
  const master = ac.createGain(),
    limiter = ac.createDynamicsCompressor()
  limiter.threshold.value = -12
  limiter.knee.value = 9
  limiter.ratio.value = 4
  limiter.connect(master).connect(ac.destination)
  const mix = ac.createGain()
  const timeFilter = ac.createBiquadFilter()
  timeFilter.type = 'lowpass'
  timeFilter.frequency.value = 21000
  mix.connect(timeFilter).connect(limiter)
  const target = (param, v, k = 0.06) => param.setTargetAtTime(v, ac.currentTime, k)
  const banks = {},
    loops = {}
  function stereo(input, pan = 0, bus = mix) {
    const p = ac.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, pan))
    input.connect(p).connect(bus)
    return p
  }
  const noise = ac.createBuffer(2, ac.sampleRate * 3, ac.sampleRate)
  for (let ch = 0; ch < 2; ch++) {
    const d = noise.getChannelData(ch)
    for (let j = 0; j < d.length; j++) d[j] = Math.random() * 2 - 1
  }
  function layer(buffer, type, frequency) {
    const src = ac.createBufferSource(),
      f = ac.createBiquadFilter(),
      g = ac.createGain()
    src.buffer = buffer
    src.loop = true
    f.type = type
    f.frequency.value = frequency
    g.gain.value = 0
    src.connect(f).connect(g)
    const p = stereo(g)
    src.start()
    return { src, g, f, p }
  }
  const wind = layer(noise, 'lowpass', 400),
    bearings = layer(noise, 'bandpass', 94),
    friction = layer(noise, 'bandpass', 1300),
    rivalWheels = layer(noise, 'bandpass', 250),
    caldera = layer(noise, 'lowpass', 140)
  bearings.f.Q.value = 1.55
  loops.spray = layer(noise, 'bandpass', 2900)
  loops.water = layer(noise, 'lowpass', 840)
  loops.water.src.playbackRate.value = 0.78
  for (const name of ['crowd', 'carousel', 'rush', 'can', 'bounce']) {
    fetch('assets/' + name + '.mp3')
      .then((r) => r.arrayBuffer())
      .then((a) => ac.decodeAudioData(a))
      .then((b) => {
        banks[name] = b
        if (!['can', 'bounce'].includes(name)) loops[name] = layer(b, 'lowpass', 14500)
      })
      .catch(() => console.warn('Missing sound', name))
  }
  const motor = ac.createOscillator(),
    motorLevel = ac.createGain()
  motor.type = 'triangle'
  motorLevel.gain.value = 0
  motor.connect(motorLevel).connect(mix)
  motor.start()
  // Detuned organ reeds, filtered wind and a sparse music-box phrase.
  const reeds = ac.createGain(),
    mist = layer(noise, 'bandpass', 350)
  let haunted = false,
    bar = 0,
    untilNote = 0
  reeds.gain.value = 0
  reeds.connect(mix)
  for (const hz of [73.42, 110, 146.83, 148.12]) {
    const reed = ac.createOscillator()
    reed.type = hz > 140 ? 'sine' : 'triangle'
    reed.frequency.value = hz
    reed.connect(reeds)
    reed.start()
  }
  function theme(on) {
    haunted = on
    if (!on) {
      target(reeds.gain, 0)
      target(mist.g.gain, 0)
      if (loops.carousel) target(loops.carousel.src.playbackRate, 1)
    }
  }
  const tune = [587.33, 0, 880, 698.46, 0, 622.25, 587.33, 0, 440, 0, 466.16, 0, 349.23, 0, 0, 0]
  function hauntedPark(dt, t, ambient) {
    target(reeds.gain, ambient * (0.014 + 0.004 * Math.cos(t * 1.8)))
    target(mist.g.gain, ambient * 0.055)
    target(mist.f.frequency, 430 + 195 * Math.sin(t * 0.43))
    target(mist.p.pan, 0.62 * Math.sin(t * 0.64))
    if (loops.carousel) target(loops.carousel.src.playbackRate, 0.74 + 0.027 * Math.sin(2 * t))
    untilNote -= dt
    if (untilNote > 0) return
    untilNote = 0.495
    const hz = tune[bar++ % tune.length],
      p = 0.51 * Math.sin(t * 0.39)
    if (hz && ambient) {
      tone(hz, 0.032 * ambient, 1.4, p)
      tone(hz * 2.007, 0.012 * ambient, 1.2, p)
      tone(hz, 0.01 * ambient, 1.6, -p, 0.23)
    }
  }
  function one(source, vol, pan, life, wait = 0) {
    const env = ac.createGain(),
      start = ac.currentTime + wait
    env.gain.setValueAtTime(0.00001, start)
    env.gain.linearRampToValueAtTime(vol, start + 0.004)
    env.gain.exponentialRampToValueAtTime(0.00001, start + life)
    source.connect(env)
    stereo(env, pan)
    return start
  }
  function tone(hz, vol, duration, pan = 0, wait = 0, end = hz) {
    const o = ac.createOscillator()
    const start = one(o, vol, pan, duration, wait)
    o.frequency.setValueAtTime(hz, start)
    o.frequency.exponentialRampToValueAtTime(end, start + duration)
    o.start(start)
    o.stop(start + duration)
  }
  function hiss(freq, q, vol, length, pan = 0, wait = 0) {
    const s = ac.createBufferSource(),
      f = ac.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = freq
    f.Q.value = q
    s.buffer = noise
    s.connect(f)
    const start = one(f, vol, pan, length, wait)
    s.start(start, Math.random(), length)
  }
  function sample(name, pan, level, rate = 1) {
    if (!banks[name]) return
    const s = ac.createBufferSource(),
      g = ac.createGain()
    s.buffer = banks[name]
    s.playbackRate.value = rate
    g.gain.value = level
    s.connect(g)
    stereo(g, pan)
    s.start()
  }
  // Two equal, sample-aligned loops. The orchestra keeps playing through the
  // transition from the lift to the drop while the rhythm section fades in.
  let stems = null,
    scoreRequested = false,
    drive = 0
  const musicBus = ac.createGain(),
    percussion = ac.createGain()
  musicBus.gain.value = percussion.gain.value = 0
  percussion.connect(musicBus).connect(mix)
  function loadScore() {
    if (scoreRequested) return
    scoreRequested = true
    Promise.all(
      ['night-flight', 'night-drive'].map(async (file) => {
        const r = await fetch('assets/' + file + '.mp3')
        if (!r.ok) throw Error(file)
        return ac.decodeAudioData(await r.arrayBuffer())
      }),
    )
      .then((buffers) => {
        const start = ac.currentTime + 0.08
        const end = Math.min(...buffers.map((b) => b.duration), 40)
        stems = buffers.map((buffer, i) => {
          const part = ac.createBufferSource()
          part.buffer = buffer
          part.loop = true
          part.loopEnd = end
          part.connect(i ? percussion : musicBus)
          part.start(start)
          return part
        })
      })
      .catch(() => console.warn('Night Flight score unavailable'))
  }
  function mixScore(a, speed, lift, enabled) {
    const score = enabled && !a.rhythm && a.kind !== 'game'
    if (score) loadScore()
    const next = score && !lift ? Math.min(1, Math.max(0, (speed - 6) / 29)) : 0
    if (Math.abs(next - drive) > 0.03 || (next !== drive && (next === 0 || next === 1))) {
      drive = next
      target(percussion.gain, drive * 0.91, drive > 0.6 ? 0.28 : 0.74)
    }
    if (musicBus.active !== score) {
      musicBus.active = score
      target(musicBus.gain, score ? 0.29 : 0, score ? 0.6 : 0.035)
    }
  }
  let lastCan = -1
  function fx(event, pan = 0, strength = 1) {
    const k = 0.94 + Math.random() * 0.12
    switch (event) {
      case 'stalk':
        for (const [i, f] of [63, 101, 137, 211, 286].entries()) {
          tone(f, 0.043, 1.18, pan, 0.07 * i, f * 1.79)
          tone(f * 1.5, 0.032, 1.28, -pan * 0.3, 0.39 + 0.047 * i, f * 0.52)
        }
        hiss(446, 1.38, 0.21, 1.6, pan)
        hiss(1730, 2.7, 0.093, 0.82, pan * 0.28, 0.42)
        break
      case 'shieldUp':
        for (const s of [-1, 1]) {
          tone(188 + 3 * s, 0.055, 0.64, s, 0, 954)
          hiss(1575, 1.1, 0.18, 0.44, s)
          tone(142 + s * 0.6, 0.029, 2.55, s, 0.04, 149)
        }
        break
      case 'parryCue':
        tone(1175, 0.052, 0.35)
        tone(1568, 0.038, 0.37, 0, 0.082)
        break
      case 'reflect':
      case 'shieldHit':
        for (const s of [-1, 1]) {
          tone(139 + s * 5, 0.098, 0.89, s, 0, 32)
          hiss(194, 1, 0.46, 0.76, s)
          hiss(3020, 0.43, 0.19, 0.42, s, 0.039)
        }
        if (event === 'reflect')
          for (const [i, f] of [587, 880, 1175, 1568].entries())
            tone(f, 0.059, 1.41, pan * (i % 2 ? 1 : -1), 0.06 + i * 0.071)
        break
      case 'bite':
        fx('snap')
        for (const f of [57, 66, 121, 183, 288]) {
          tone(f * 2.29, 0.052, 0.78, pan, 0, f * 0.55)
          tone(f * 0.95, 0.025, 0.84, -pan, 0.093, f * 0.61)
        }
        hiss(331, 1.45, 0.44, 0.91, -pan)
        break
      case 'snap':
        for (const s of [-1, 1]) {
          const delay = s < 0 ? 0 : 0.042
          hiss(1740, 1, 0.25, 0.13, s, delay)
          tone(264, 0.07, 0.32, s, delay, 56)
          tone(973, 0.018, 0.45, s, delay, 742)
        }
        break
      case 'thunder':
        for (const s of [-1, 1]) {
          hiss(1300, 0.6, 0.18, 0.35, s, s < 0 ? 0 : 0.17)
          hiss(191, 1.4, 0.53, 2.9, -s, s < 0 ? 0.25 : 0.39)
          tone(82 + s * 3, 0.055, 2.6, s, 0.21, 27)
        }
        break
      case 'growl':
        for (const s of [-1, 1]) {
          hiss(270, 2.2, 0.43, 3.4, s * 0.55)
          for (let i = 0; i < 8; i++) {
            const f = (61 + s * 2.1) * (1 + (i % 3))
            tone(f, 0.043, 1.19, s, i * 0.43, f * (0.65 + 0.12 * i))
          }
        }
        break
      case 'comet':
        hiss(1750, 1.2, 0.073 * strength, 0.75, pan)
        tone(530 * k, 0.021 * strength, 0.62, pan, 0, 1130)
        break
      case 'bloom':
        tone(103 * k, 0.17 * strength, 0.65, pan, 0, 28)
        hiss(120, 0.7, 0.55 * strength, 1.33, pan)
        hiss(1230, 0.62, 0.14 * strength, 0.42, pan)
        hiss(255, 0.7, 0.25 * strength, 1.66, -0.58 * pan, 0.19)
        for (let j = 0; j < 6; j++)
          hiss(
            3100,
            0.7,
            0.048 * strength,
            0.108,
            pan * 0.64 + (Math.random() - 0.5) * 0.65,
            0.13 + Math.random() * 0.58,
          )
        break
      case 'drum': {
        const f = pan < 0 ? 208 : 311
        tone(f * 1.85, 0.23 * strength, 0.205, pan, 0, f * 0.43)
        tone(f * 3, 0.085 * strength, 0.33, pan)
        hiss(pan < 0 ? 1750 : 4150, 1.8, 0.17 * strength, 0.153, pan)
        break
      }
      case 'surge':
        for (const [i, n] of [370, 554, 740, 1108].entries()) tone(n, 0.081, 0.69, 0.2 * i - 0.32, i * 0.08)
        break
      case 'chime': {
        const pitch = [523, 659, 784, 988, 1175, 1318, 1568, 1976][Math.min(7, strength - 1)]
        tone(pitch, 0.086, 0.34, pan)
        tone(pitch * 1.5, 0.042, 0.48, pan, 0.06)
        break
      }
      case 'ward':
        for (const [i, f] of [395, 587, 880].entries()) tone(f, 0.08, 0.52, pan, 0.048 * i, f * 1.5)
        hiss(3200, 0.51, 0.23, 0.32, pan)
        break
      case 'shriek':
        for (const [i, f] of [68, 95, 161, 389, 593].entries()) {
          tone(f, 0.056, 0.98, pan, 0.018 * i, f * 2.46)
          tone(f * 2.45, 0.049, 0.88, -pan, 0.25, f * 0.39)
        }
        hiss(1130, 1.3, 0.33, 0.97, pan)
        hiss(120, 0.49, 0.27, 1.06, -pan, 0.16)
        break
      case 'warp':
        hiss(950, 0.7, 0.15, 0.53)
        tone(422, 0.049, 0.53, 0, 0, 82)
        break
      case 'miss':
        tone(247, 0.04, 0.31, 0, 0, 154)
        break
      case 'gold':
        tone(660, 0.085, 0.22, 0, 0, 660)
        tone(988, 0.095, 0.32, 0, 0.12, 988)
        break
      case 'perfect':
      case 'nitro':
        for (const s of [-1, 1]) {
          hiss(1820, 0.6, 0.29, 0.58, s)
          tone(98 + s * 3, 0.09, 1.15, s, 0, 47)
          tone(220, 0.033, 0.61, s, 0.08, event === 'perfect' ? 1320 : 880)
        }
        if (event === 'perfect') tone(1319, 0.064, 0.53, 0, 0.27)
        break
      case 'catapult':
        hiss(2130, 0.42, 0.32, 0.72)
        for (const s of [-1, 1]) {
          tone(137 + s * 4, 0.058, 0.84, s, 0, 49)
          tone(360, 0.021, 1.1, s, 0.02, 1150)
        }
        break
      case 'tension':
        tone(79, 0.056, 0.93, 0, 0, 208)
        hiss(770, 1.9, 0.17, 0.72)
        break
      case 'pass':
        for (let i = 0; i < 5; i++) hiss(560 - i * 67, 0.5, 0.14, 0.56, i * 0.44 - 0.88, i * 0.091)
        tone(128, 0.071, 0.82, 0, 0, 36)
        break
      case 'release':
        hiss(1350, 0.58, 0.43, 0.6)
        tone(147, 0.17, 0.61, 0, 0, 31)
        tone(283, 0.035, 0.24, 0, 0.06, 66)
        break
      case 'reverse':
        for (const f of [55, 109, 166]) tone(f, 0.041, 2.4, 0, 0, f * 5.3)
        for (const s of [-1, 1]) hiss(814, 0.5, 0.25, 1.22, s)
        break
      case 'heart':
        tone(102, 0.125, 0.3, 0, 0, 43)
        tone(80, 0.086, 0.23, 0, 0.148, 38)
        break
      case 'whisper':
        for (let i = 0; i < 8; i++) hiss(810 + i * 401, 3, 0.072, 0.54, pan * (1 - 0.14 * i), 0.09 * i)
        tone(282, 0.048, 1.5, pan, 0, 49)
        tone(298, 0.041, 1.7, pan, 0.13, 61)
        break
      case 'howl':
        for (const f of [124, 189, 253, 258, 510]) {
          tone(f, 0.039, 0.95, pan * 0.4, 0, f * 2.17)
          tone(f * 1.54, 0.03, 1.1, pan, 0.27, f * 0.34)
        }
        hiss(645, 0.6, 0.3, 0.72, pan)
        break
      case 'flutter':
        for (let j = 0; j < 8; j++) hiss(1420, 1.25, 0.11, 0.17, pan + j * 0.18, j * 0.126)
        break
      case 'banish':
        hiss(2625, 0.72, 0.18, 0.74, pan)
        for (let i = 0; i < 4; i++) tone(440 * 2 ** (i / 3), 0.067, 1.06, pan * (1 - i * 0.49), i * 0.066)
        break
      case 'chime':
        for (let i = 0; i < 3; i++) tone(1318 * 2 ** (i / 4), 0.045, 0.47, 0.3 * i, 0.13 + i * 0.07)
        break
      case 'can':
        if (ac.currentTime - lastCan < 0.047) break
        lastCan = ac.currentTime
        sample('can', pan, 0.57 * strength, k)
        tone(532 * k, 0.07 * strength, 0.27, pan)
        break
      case 'bounce':
        sample('bounce', pan, 0.56 * strength, k * 0.9)
        tone(148, 0.13 * strength, 0.16, pan, 0, 68)
        break
      case 'squeak':
        tone(690 * k, 0.069 * strength, 0.102, pan, 0, 1410)
        tone(1380 * k, 0.052 * strength, 0.131, pan, 0.096, 612)
        break
      case 'toyPop':
        tone(504 * k, 0.09 * strength, 0.062, pan, 0, 1399)
        break
      case 'pinwheel':
        for (let i = 0; i < 4; i++) hiss(1620, 1.1, 0.037, 0.057, pan, i * 0.061)
        break
      case 'throw':
        hiss(830, 0.66, 0.2, 0.24, pan)
        break
      case 'ring':
        for (const f of [814, 1345, 2455]) tone(f * k, 0.049, 0.28, pan)
        hiss(2770, 1, 0.22, 0.08, pan)
        break
      case 'swish':
        hiss(3500, 0.74, 0.47, 0.32, pan)
        break
      case 'water':
        hiss(2660, 0.83, 0.27, 0.48, pan)
        for (let i = 0; i < 7; i++) {
          const f = 300 + Math.random() * 730
          tone(f, 0.032, 0.086, pan, i * 0.032, 1.74 * f)
        }
        break
      case 'crunch':
        for (let i = 0; i < 4; i++) hiss(1450 + Math.random() * 2210, 0.64, 0.16, 0.063, pan, i * 0.049)
        break
      case 'sip':
        hiss(1620, 1.1, 0.13, 0.25, pan)
        for (let i = 0; i < 5; i++) tone(270 + Math.random() * 150, 0.048, 0.075, pan, i * 0.052, 740)
        break
      case 'balloon':
        hiss(1680, 0.68, 0.38, 0.071, pan)
        tone(312, 0.19, 0.085, pan, 0, 58)
        tone([0, 659, 830, 988][strength], 0.085, 0.36, pan, 0.06)
        break
      case 'score':
        tone(988, 0.095, 0.34, pan)
        tone(1319, 0.072, 0.6, pan, 0.09)
        break
      case 'prize':
        ;[659, 830, 988, 1318, 1661, 1976].forEach((hz, i) => tone(hz, 0.073, 0.68, 0, 0.09 * i))
        break
      case 'gardenNote': {
        const hz = [523.25, 587.33, 659.26, 783.99, 880][strength]
        tone(hz, 0.13, 1.26, pan)
        tone(hz * 2.006, 0.046, 0.79, pan)
        tone(hz * 3.86, 0.027, 0.36, pan)
        hiss(4200, 1.5, 0.096, 0.038, pan)
        break
      }
      case 'mallet':
        tone(166, 0.19 * strength, 0.22, pan, 0, 43)
        hiss(925, 0.75, 0.39 * strength, 0.11, pan)
        tone(280, 0.042, 0.43, pan, 0, 820 * strength)
        break
      case 'bell':
        for (const f of [660, 991, 1596, 2346]) tone(f, 0.067, 1.48, pan)
        break
      case 'grass':
        hiss(1920 * k, 0.78, 0.15 * strength, 0.18, pan)
        hiss(3600 * k, 1, 0.066 * strength, 0.14, pan, 0.066)
        tone(97 * k, 0.035 * strength, 0.11, pan, 0, 44)
        break
      case 'step':
        hiss(510 * k, 0.53, 0.22 * strength, 0.108, pan)
        tone(99 * k, 0.058 * strength, 0.11, pan, 0, 48)
        hiss(1240 * k, 0.8, 0.12 * strength, 0.072, pan, 0.084)
        break
      case 'chain':
        hiss(1620, 1.7, 0.31, 0.145, pan)
        tone(277 * k, 0.046, 0.13, pan)
        tone(987 * k, 0.024, 0.14, pan, 0.047)
        hiss(3150, 1, 0.112, 0.09, -pan, 0.058)
        break
      case 'track':
        for (const d of [0, 0.052]) {
          tone(101 * k, 0.059 * strength, 0.104, pan, d, 58)
          hiss(730, 1.25, 0.29 * strength, 0.081, pan, d)
        }
        break
      case 'brake':
        hiss(2760, 0.6, 0.44, 0.94)
        tone(633, 0.037, 0.72, 0, 0, 272)
        break
      case 'start':
        tone(746, 0.052, 0.33)
        tone(987, 0.057, 0.39, 0, 0.15)
        hiss(1470, 0.75, 0.21, 0.64, 0, 0.29)
        break
      case 'latch':
        hiss(2480, 1, 0.37, 0.21)
        tone(106, 0.18, 0.32, 0, 0, 46)
        break
    }
  }
  let dist = 0,
    lastGate = -1,
    lastRing = -1,
    countdown = '',
    prev = '',
    active = false,
    ride = '',
    lastCreak = 0
  // The score shares the ride clock so grip pause, pace and slow motion
  // keep each drum cue on the same beat even after a missed render frame.
  let song,
    loading,
    source,
    offset = 0,
    anchor = 0,
    tempo = 1
  function loadPulse() {
    loading ??= fetch('assets/neon-tide.mp3')
      .then((r) => r.arrayBuffer())
      .then((a) => ac.decodeAudioData(a))
      .then((b) => {
        song = b
      })
      .catch(() => {
        loading = null
        console.warn('Music unavailable')
      })
  }
  function syncSong(time, scale) {
    const now = ac.currentTime
    if (source) offset += tempo * (now - anchor)
    else offset = 0
    anchor = now
    if (source && (time == null || Math.abs(offset - time) > 0.083)) {
      source.stop()
      source.disconnect()
      source = null
    }
    if (time == null || !song || time >= song.duration) return
    if (!source) {
      offset = time
      source = ac.createBufferSource()
      source.buffer = song
      source.connect(scoreBus)
      source.playbackRate.value = scale
      source.start(now, time)
    }
    tempo = scale * (1 + Math.max(-0.024, Math.min(0.024, (time - offset) * 0.75)))
    source.playbackRate.value = tempo
  }
  const scoreBus = ac.createGain()
  scoreBus.gain.value = 0.76
  scoreBus.connect(mix)
  function play(on) {
    if (!on) syncSong(null, 1)
    if (active === on) return
    active = on
    target(mix.gain, on ? 1 : 0, 0.025)
  }
  function update({
    a,
    t,
    rate = 1,
    scale = 1,
    v,
    onLift,
    dt,
    eye,
    right,
    ambient,
    music,
    seat,
    frontPan,
    sidePan,
    wing,
  }) {
    play(true)
    target(timeFilter.frequency, 1000 + 20000 * rate * rate, 0.08)
    syncSong(a.rhythm?.audioTime, scale)
    mixScore(a, v, onLift, music)
    if (haunted && !a.flight && !a.rhythm && !a.storm)
      hauntedPark(dt, t, ambient * (music && a.kind !== 'game' ? 0.31 : 1))
    else if (haunted) {
      target(reeds.gain, 0)
      target(mist.g.gain, 0)
    }
    const c = a.ref,
      i = c?.idxAt(c.rowAt(seat * 6)),
      type = a.name,
      walk = a.kind === 'walk'
    const launch = c?.swing
      ? ['reverse', 'boost'].includes(c.phaseAt(i))
      : c?.launch && i >= c.sStop / c.ds && i < (c.zeroG ? c.iLiftStart : c.iCrest)
    const tower = type === 'Free Fall',
      swing = type === 'Sky Swing',
      wheel = type === 'Sky Wheel',
      carousel = type === 'Carousel'
    const movement = a.motion?.pose(t)
    const state = c
      ? c.phaseAt(i) ||
        (c.hold > 0 ? 'hold' : c.floating(i) ? 'air' : i >= c.iBrake ? 'brake' : onLift ? 'lift' : 'run')
      : movement?.phase || ''
    const beat =
      state === 'edge'
        ? Math.ceil(c.hold)
        : state === 'locked' && movement
          ? Number(movement.message.at(-1)) || 0
          : 0
    if (beat && beat !== countdown) {
      tone(beat === 1 ? 976 : 650, 0.053, 0.16)
      tone(194, 0.061, 0.15, 0, 0, 83)
    }
    countdown = beat
    if (ride !== type) {
      dist = 0
      prev = state
      ride = type
      lastCreak = t
      if (c || a.motion) fx('start')
    }
    if (state !== prev) {
      if (state === 'stall' || (state === 'air' && (c?.zeroG || type === 'Zero G'))) {
        for (const [j, f] of [440, 659, 880].entries()) tone(f, 0.035, 1.5, 0.5 * j - 0.5, j * 0.12)
      }
      if (state === 'brake') fx('brake')
      if (state === 'launch') fx('catapult')
      if (state === 'reverse') fx('reverse')
      if (state === 'hang') {
        fx('latch')
        fx('heart')
      }
      if (state === 'boost') fx('catapult')
      if (state === 'spiral') fx('release')
      if (state === 'roll') fx('pass')
      if (c?.summit) {
        if (state === 'summit') fx('tension')
        if (state === 'edge') {
          fx('latch')
          fx('heart')
        }
        if (state === 'dive') fx('release')
        if (state === 'skim') {
          for (const side of [-1, 1]) {
            hiss(820, 0.6, 0.34, 1.75, side)
            tone(119, 0.078, 1.8, side, 0, 32)
          }
        }
        if (state === 'loop 1' || state === 'loop 2') fx('pass')
      }
      if (state === 'catch') fx('tension')
      if (state === 'sweep') fx('pass')
      if (state === 'drop') fx('release')
      if (state === 'locked' && tower) fx('tension')
      if (state === 'drop' || state === 'locked' || state === 'hold') fx('latch')
      if (c?.cliff) {
        if (state === 'locked') fx('heart')
        if (state === 'slip') {
          for (const side of [-1, 1]) {
            const delay = side < 0 ? 0 : 0.095
            hiss(2800, 1.3, 0.25, 0.12, side, delay)
            tone(496, 0.056, 0.2, side, delay, 172)
          }
        }
        if (state === 'catch') fx('latch')
        if (state === 'dive') fx('release')
        if (state === 'tunnel' || prev === 'tunnel') fx('pass')
      }
      if (prev === 'hold' && c?.backwards && state === 'run') fx('reverse')
      if (prev === 'hold' && state === 'run') fx('start')
      dist = 0
      prev = state
    }
    const track = !!c || a.rail
    const speed = walk || a.kind === 'game' ? 0 : (a.storm ? Math.min(114, v * 0.51) : v) * Math.sqrt(rate)
    // Wind comes from the direction of travel. On a wing, the wheels are inboard.
    // Project both onto the listener's right ear as the player turns or banks.
    const airPan = frontPan * (a.storm?.reverse || c?.backwards || state === 'reverse' ? -1 : 1)
    const trackPan = -wing * sidePan
    target(wind.p.pan, 0.63 * airPan)
    target(bearings.p.pan, 0.71 * trackPan)
    target(friction.p.pan, 0.56 * trackPan)
    if (c?.race) {
      // Pan the sound of the blue train toward its actual middle row,
      // even through the roll and when the listener turns to face it.
      const p = c.rivalCars[2].position
      const dx = p.x - eye.x,
        dy = p.y - eye.y,
        dz = p.z - eye.z
      const d = Math.max(1, Math.hypot(dx, dy, dz))
      target(rivalWheels.p.pan, (dx * right.x + dy * right.y + dz * right.z) / d)
      target(rivalWheels.f.frequency, 165 + speed * 6.8 + Math.sin(t * 21) * 31)
      target(rivalWheels.g.gain, (Math.min(1, speed / 28) * 0.29) / (1 + (d / 15) ** 2))
      target(caldera.f.frequency, 110 + 120 * Math.max(0, 1 - eye.y / 50) + Math.sin(t * 3) * 17)
      target(caldera.g.gain, ambient * (0.42 + 0.1 * Math.sin(t * 2.6)))
    } else if (rivalWheels.g.gain.value > 0.0001 || caldera.g.gain.value > 0.0001) {
      target(caldera.g.gain, 0)
      target(rivalWheels.g.gain, 0)
    }
    const gate = state === 'gates' ? c.gateAt(i) : -1
    if (gate >= 0 && gate !== lastGate) {
      const pan = gate % 2 ? -0.91 : 0.91
      hiss(920, 0.55, 0.23, 0.29, pan)
      tone(211, 0.04, 0.34, pan, 0.015, 64)
    }
    lastGate = gate
    const ring = c?.ringAt?.(i) ?? -1
    if (ring >= 0 && ring !== lastRing) {
      for (const side of [-1, 1]) {
        const delay = side < 0 ? 0 : 0.03
        hiss(580 + speed * 7, 0.7, 0.23, 0.4, side, delay)
        tone(395 + side * 7, 0.044, 0.59, side, delay, 89)
      }
    }
    lastRing = ring
    const fast = Math.min(speed / 36, 1.28),
      lift = state === 'lift',
      tunnel = state === 'tunnel' || a.storm?.tunnel,
      quiet = state === 'air' || state === 'stall'
    const motorOn =
      !!a.flight ||
      wheel ||
      swing ||
      carousel ||
      lift ||
      state === 'swing' ||
      state === 'launch' ||
      state === 'boost'
    target(motor.frequency, (launch ? 85 : motorOn ? 59 : 34) + speed * (launch ? 7 : motorOn ? 3.9 : 1.19))
    target(motorLevel.gain, Math.min(1, speed / 3) * (launch ? 0.048 : motorOn ? 0.02 : 0.014))
    target(
      wind.g.gain,
      Math.min(1, speed / 28) *
        (state === 'stall' ? 0.065 : a.rhythm ? 0.095 : 0.21 + 0.02 * Math.sin(t * 3.7)),
    )
    target(
      wind.f.frequency,
      210 + fast * (tunnel ? 510 : 1600) + (c?.summit ? Math.max(0, speed - 48) * 10 : 0),
    )
    target(bearings.f.frequency, 59 + speed * (tunnel ? 1.3 : 2.3))
    target(
      bearings.g.gain,
      quiet ? 0.035 : track ? Math.min(1, speed / 20) * (tunnel ? 0.84 : 0.64) : motorOn ? 0.37 : 0.036,
    )
    target(friction.g.gain, track && state !== 'stall' ? fast * (0.055 + 0.013 * Math.sin(t * 9)) : 0.002)
    target(friction.f.frequency, 550 + fast * 1900)
    dist += walk ? 0 : v * dt
    const interval = lift ? (c?.summit ? 11 : 1.56) : a.rail ? 21.2 : c?.summit ? 15 : 7.6
    if (dist > interval) {
      dist %= interval
      const pan = 0.32 * Math.sin(t * 4.1) + 0.61 * trackPan
      if (lift) fx('chain', pan)
      else if (track && !quiet) {
        fx('track', pan, 0.4 + fast * 0.64)
        // Rear bogie passes the same expansion joint after the wheelbase.
        if (v > 3) {
          const wait = Math.min(0.27, 1.84 / v)
          tone(128 + fast * 21, 0.021 * fast, 0.125, -pan, wait, 63)
          hiss(1160, 1.7, 0.058 * fast, 0.067, -pan, wait)
        }
        if (tunnel) {
          tone(183, 0.043, 0.31, -pan, 0.066, 85)
          hiss(930, 2, 0.1, 0.19, -pan, 0.092)
        }
      }
    }
    if ((wheel || swing) && t - lastCreak > 2.17) {
      const direction = Math.sin(t)
      tone(wheel ? 385 : 665, 0.015, 0.33, direction, 0, wheel ? 302 : 748)
      hiss(1224, 3, 0.06, 0.34, direction)
      lastCreak = t
    }
    function local(name, x, z, vol, range, base, cutoff) {
      const loop = loops[name]
      if (!loop) return
      const dx = x - eye.x,
        dz = z - eye.z,
        d = Math.hypot(dx, dz, eye.y - 1.6)
      target(loop.g.gain, ambient * (base + vol / (1 + (d / range) ** 2)), 0.27)
      target(loop.p.pan, (0.73 * (dx * right.x + dz * right.z)) / Math.max(1, d), 0.12)
      target(loop.f.frequency, cutoff, 0.21)
    }
    local('carousel', 55, 110, 1.12, 21, 0, carousel ? 12500 : 3200)
    local('spray', 71, 110, 0.155, 6.3, 0, 3100 + 235 * Math.sin(1.1 * t))
    local('water', 71, 110, 0.32, 7.5, 0, 880 + 75 * Math.cos(1.84 * t))
    if (a.storm) {
      const proximity = Math.max(0, 1 - eye.y / 91)
      target(loops.water.g.gain, ambient * (0.085 + proximity * 0.36))
      target(loops.spray.g.gain, ambient * (0.043 + proximity * fast * 0.21))
      target(loops.spray.p.pan, 0.47 * airPan)
    }
    local(
      'crowd',
      43,
      -43,
      0.55,
      42,
      a.storm || a.flight || a.rhythm ? 0 : swing ? 0.6 : walk ? 0.11 : 0.09,
      walk || swing || a.kind === 'game' ? 9600 : 3700,
    )
    if (loops.rush) {
      target(loops.rush.p.pan, 0.49 * airPan - 0.24 * trackPan)
      const rush = a.storm
        ? Math.min(0.99, Math.max(0, (v - 34) / 85))
        : a.flight
          ? a.flight.boost
            ? 0.72
            : 0
          : c
            ? Math.min(1.24, Math.max(0, (v - 19) / 22))
            : a.motion
              ? Math.min(v / 38, 1.15)
              : 0
      target(loops.rush.g.gain, ambient * rush * (state === 'stall' ? 0.025 : 0.215), 0.27)
    }
  }

  return {
    theme,
    update,
    fx,
    play,
    resume: () => ac.resume(),
    mute: (m) => target(master.gain, m ? 0 : 0.86, 0.014),
    loadPulse,
    scoreStatus: () => ({
      ready: !!stems,
      playing: !!stems && active && !!musicBus.active,
      drive: +drive.toFixed(2),
    }),
    songStatus: () => ({ loaded: !!song, playing: !!source, offset: +offset.toFixed(3) }),
    loaded: () => Object.keys(banks),
  }
}

const { chromium } = require('playwright'),
  fs = require('fs'),
  assert = require('node:assert')
;(async () => {
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1120, height: 600 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    page.on('console', (m) => {
      if (m.type() !== 'info') console.log(m.text().slice(0, 200))
    })
    await page.addInitScript({
      content:
        fs.readFileSync('node_modules/iwer/build/iwer.js', 'utf8') +
        '\nwindow.device=new IWER.XRDevice(IWER.metaQuest3);device.installRuntime({forceInstall:true});',
    })
    const url = new URL(process.argv[2] || 'http://127.0.0.1:8179/')
    url.searchParams.set('ride', 'pulse')
    await page.goto(url.href, { waitUntil: 'networkidle' })
    await page.click('#vr')
    const snap = async (name) => {
      await page.waitForTimeout(1250)
      const state = await page.evaluate(() => coaster.state)
      console.log(name, state.mode, state.inXR, state.name, state.progress, state.draws, state.triangles)
      await page.screenshot({ path: 'output/' + name + '.jpg' })
      return state
    }
    const press = async (key) => {
      for (const val of [1, 0]) {
        await page.evaluate(([key, val]) => device.controllers.right.updateButtonValue(key, val), [key, val])
        await page.waitForTimeout(550)
      }
    }
    page.on('pageerror', (e) => console.log('FAIL', e.message))
    const state = () => page.evaluate(() => coaster.state)
    const advance = (ms) => page.evaluate((ms) => advanceTime(ms), ms)
    const point = async (id) => {
      await page.evaluate((id) => {
        const b = coaster.state.vr.menu.buttons.find((b) => b.id === id)
        if (!b) throw Error('Missing ' + id)
        const [x, y, z] = b.at,
          c = device.controllers.right
        c.quaternion.set(0, 0, 0, 1)
        c.position.set(device.position.x + x, device.position.y + y, device.position.z - 0.26)
      }, id)
      await page.waitForFunction((id) => coaster.state.vr.menu?.hover.includes(id), id, { timeout: 6000 })
      await press('trigger')
    }
    await page.waitForFunction(() => coaster.state.inXR)
    const pose = async (l, r) => {
      await page.evaluate(
        ([l, r]) => {
          device.controllers.left.position.set(-0.24, device.position.y - 0.26 + l, -0.36)
          device.controllers.right.position.set(0.24, device.position.y - 0.26 + r, -0.36)
        },
        [l, r],
      )
      await page.waitForTimeout(820)
    }
    await pose(0, 0)
    let s = await snap('pulseReady')
    assert.equal(s.pulse.phase, 'ready')
    assert.equal(s.pulse.total, 99)
    await page.waitForFunction(() => coaster.state.music?.loaded)
    await press('trigger')
    await page.waitForFunction(() => coaster.state.music?.playing)
    // Play the first note with a physical stroke, the second with a trigger.
    await page.evaluate(() => {
      const r = coaster.state.pulse
      advanceTime((r.notes[0].in - 0.052) * 1000)
      device.controllers.left.position.y -= 0.12
    })
    await page.waitForFunction(() => coaster.state.pulse.hits === 1, null, { timeout: 6000 })
    await page.evaluate(() => {
      const r = coaster.state.pulse
      advanceTime(Math.max(0, r.notes[0].in - 0.05) * 1000)
      device.controllers.right.updateButtonValue('trigger', 1)
    })
    await page.waitForFunction(() => coaster.state.pulse.hits === 2, null, { timeout: 6000 })
    await page.evaluate(() => device.controllers.right.updateButtonValue('trigger', 0))
    s = await snap('pulseBoth')
    console.log('First notes', s.pulse.hits, s.pulse.score, s.music)
    await press('squeeze')
    s = await snap('pulsePanel')
    assert.ok(s.menuOpen && !s.music.playing)
    await advance(5000)
    assert.equal((await state()).pulse.time, s.pulse.time)
    await point('strokes')
    assert.equal((await state()).pulse.strokes, false)
    await point('pace')
    await point('resume')
    await page.waitForFunction(() => coaster.state.music.playing)
    assert.equal((await state()).vr.pace, 80)
    // Read each pose at the specified beat. Taking a screenshot can add
    // over two beats of live playback after the sample.
    const atBeat = (beat) =>
      page.evaluate((beat) => {
        advanceTime(((beat - coaster.state.pulse.beat) * 468.75) / 0.8)
        return coaster.state
      }, beat)
    s = await atBeat(34)
    assert.ok(s.forward[1] < -0.42)
    await snap('pulseDive')
    s = await atBeat(56)
    assert.ok(s.up[1] < -0.88)
    await snap('pulseLoop')
    await press('squeeze')
    await point('level')
    assert.equal((await state()).pulse.level, 'EXPERT')
    await press('squeeze')
    await point('ride0')
    assert.equal((await state()).name, 'Redline')
    await press('squeeze')
    await point('ride25')
    assert.equal((await state()).pulse.phase, 'ready')
    await press('squeeze')
    await point('exit')
    await page.waitForFunction(() => !coaster.state.inXR)
    await page.click('#ride')
    assert.ok((await state()).pulse.total > 140)
    await page.click('#pulseLevel')
    assert.equal((await state()).pulse.level, 'ARCADE')
    await page.click('#pulseStart')
    await page.keyboard.press('p')
    s = await state()
    await advance(6000)
    assert.equal((await state()).pulse.time, s.pulse.time)
    await page.keyboard.press('p')
    // Match every cue with a keydown, including the simultaneous accents.
    const playTo = (beat) =>
      page.evaluate((beat) => {
        const target = (beat * 60) / 128
        for (let i = 0; i < 250; i++) {
          const r = coaster.state.pulse,
            n = r.notes[0]
          if (!n || n.at > target) break
          advanceTime(Math.max(0, n.in * 1000), false)
          const code = n.hand === 'left' ? 'KeyD' : 'KeyK'
          for (const e of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(e, { code }))
          advanceTime(1, false)
        }
        advanceTime(Math.max(0, target - coaster.state.pulse.time) * 1000)
        return coaster.state
      }, beat)
    s = await playTo(32.1)
    console.log(s.pulse)
    assert.equal(s.pulse.multiplier, 3)
    assert.equal(s.pulse.combo, s.pulse.hits)
    await page.keyboard.press('p')
    await snap('pulseCombo')
    await page.keyboard.press('p')
    s = await playTo(145)
    await snap('pulseFinish')
    console.log('Arcade', s.pulse)
    assert.equal(s.pulse.hits, 99)
    assert.equal(s.pulse.perfect, 99)
    assert.equal(s.pulse.medal, 'GOLD')
    assert.ok(s.passport.stamps.includes(25))
    await page.click('#pulseLevel')
    assert.equal((await state()).pulse.best, 0)
    await page.click('#pulseStart')
    const expert = await playTo(145)
    console.log('Expert', expert.pulse)
    assert.equal(expert.pulse.hits, expert.pulse.total)
    await page.click('#pulseStart')
    await advance(69000)
    assert.equal((await state()).pulse.hits, 0)
    assert.equal((await state()).pulse.medal, 'FINISH')
    assert.equal((await state()).pulse.best, expert.pulse.score)
    await page.reload({ waitUntil: 'networkidle' })
    await page.click('#ride')
    const saved = await state()
    assert.equal(saved.pulse.best, s.pulse.score)
    assert.equal(saved.pulse.bestMedal, 'GOLD')
    assert.ok(saved.passport.stamps.includes(25))
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()

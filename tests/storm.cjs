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
    url.searchParams.set('ride', 'rift')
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
    // Advance in simulated seconds. The live render loop still samples the headset.
    const at = async (t) =>
      page.evaluate((t) => {
        advanceTime(Math.max(0, t - coaster.state.storm.time) * 1000)
        return coaster.state
      }, t)
    const sideTrigger = async (side) => {
      for (const value of [1, 0]) {
        await page.evaluate(([s, v]) => device.controllers[s].updateButtonValue('trigger', v), [side, value])
        await page.waitForTimeout(295)
      }
    }
    let s = await at(1.73)
    assert.equal(s.name, 'Rift')
    assert.ok(s.storm.target)
    await page.evaluate(
      (sign) => device.quaternion.set(0, -sign * Math.sin(0.199), 0, Math.cos(0.199)),
      s.storm.target,
    )
    await page.waitForFunction(() => coaster.state.storm.locked, null, { timeout: 7000 })
    await sideTrigger('right')
    assert.equal((await state()).storm.hits, 1)
    await page.evaluate(() => device.quaternion.set(0, 0, 0, 1))
    s = await at(7.22)
    assert.ok(s.forward[1] < -0.94)
    assert.equal(s.storm.action, 'fork')
    await snap('riftEdge')
    await press('trigger')
    assert.equal((await state()).storm.route, 1)
    s = await at(16.3)
    await pose(s.storm.target < 0 ? 0.26 : 0, s.storm.target > 0 ? 0.26 : 0)
    await advance(650)
    assert.equal((await state()).storm.hits, 2)
    await pose(0, 0)
    await press('squeeze')
    s = await snap('stormPanel')
    assert.ok(s.menuOpen)
    assert.equal((await at(42)).storm.time, s.storm.time)
    await point('resume')
    await at(28)
    await snap('riftGhost')
    s = await at(37.1)
    assert.ok(s.storm.drop >= 2400 && s.storm.peak > 530)
    await snap('riftLoop')
    s = await at(67)
    assert.ok(s.storm.done && s.passport.stamps.includes(26))
    await press('squeeze')
    await point('ride27')
    for (let i = 0; i < 8; i++) await sideTrigger(i % 2 ? 'right' : 'left')
    assert.equal((await state()).storm.charge, 8)
    s = await at(13)
    assert.equal(s.facing, 'backward')
    await snap('howlReverse')
    s = await at(21.8)
    assert.equal(s.storm.altitude, 1116)
    await snap('howlEdge')
    s = await at(43.45)
    assert.ok(s.up[1] < -0.86 && s.storm.drop === 1100)
    s = await at(61.5)
    assert.ok(s.up[1] < -0.85)
    await press('squeeze')
    await point('tab1')
    await point('ride28')
    s = await at(13.98)
    assert.ok(s.storm.altitude < 831)
    s = await at(18)
    assert.equal(s.storm.action, 'release')
    await snap('blackOutTop')
    await press('trigger')
    s = await state()
    assert.ok(s.storm.release > 17 && s.storm.time >= 24)
    s = await at(38.7)
    assert.equal(s.storm.drop, 900)
    await press('squeeze')
    await point('ride29')
    for (let j = 0; j < 5; j++) {
      await at(j * 10 + 0.25)
      await press('trigger')
      assert.equal((await state()).storm.boosts, j + 1)
    }
    s = await at(45)
    assert.ok(s.position[1] > 404)
    await snap('krakenTop')
    s = await at(50)
    assert.ok(s.storm.drop >= 395)
    await press('squeeze')
    await point('fright')
    await point('resume')
    // The Resume button is above eye level. Park the pointing hand before
    // the random left/right target so a right-hand raise cannot clear it.
    await pose(0, 0)
    s = await at(55)
    assert.ok(!s.storm.scary && s.storm.target)
    await snap('krakenCalm')
    await press('squeeze')
    await point('tab0')
    await point('ride0')
    assert.equal((await state()).name, 'Redline')
    await press('squeeze')
    await point('ride26')
    await press('squeeze')
    await point('exit')
    await page.waitForFunction(() => !coaster.state.inXR)
    await page.click('#ride')
    // Exercise every desktop encounter, both keyboard and tapping actions,
    // and the alternate tunnel route. Verify a flawless run and persistence.
    s = await page.evaluate(() => {
      const tap = (s) => document.getElementById(s < 0 ? 'port' : 'starboard').click()
      for (let i = 0; i < 760; i++) {
        const r = coaster.state.storm
        if (r.done) break
        if (r.action === 'fork') tap(-1)
        if (r.action === 'ward') {
          const code = r.target === 1 ? 'ArrowRight' : 'ArrowLeft'
          for (const key of ['keydown', 'keyup']) window.dispatchEvent(new KeyboardEvent(key, { code }))
        }
        advanceTime(100, false)
      }
      advanceTime(50)
      return coaster.state
    })
    console.log('Finish', s.storm)
    assert.ok(s.storm.done && s.storm.route === -1 && s.storm.hits === 5 && s.storm.medal === 'GOLD')
    await snap('stormFinish')
    await page.click('#port')
    assert.equal((await state()).storm.hits, 0)
    await page.reload({ waitUntil: 'networkidle' })
    await page.click('#ride')
    assert.equal((await state()).storm.best, s.storm.score)
    assert.ok((await state()).passport.stamps.includes(26))
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()

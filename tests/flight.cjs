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
    url.searchParams.set('ride', 'slipstream')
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
    await advance(760)
    let s = await snap('airXR')
    assert.equal(s.flight.phase, 'ready')
    await press('trigger')
    await advance(4350)
    s = await snap('airXR1')
    console.log(s.flight)
    assert.equal(s.flight.control, 'hands')
    assert.equal(s.flight.hits, 1)
    await pose(0.07, -0.07)
    await advance(1200)
    s = await snap('airXR2')
    console.log('Hands', s.flight.aimX, s.flight.aimY)
    assert.ok(s.flight.aimX > 12)
    await pose(0.11, 0.11)
    await advance(1400)
    assert.ok((await state()).flight.aimY > 8)
    await press('trigger')
    s = await state()
    assert.ok(s.flight.boost && !s.menuOpen)
    await page.evaluate(() => device.controllers.right.updateAxes('thumbstick', -0.8, 0.45))
    await page.waitForFunction(() => coaster.state.flight.control === 'stick')
    await advance(1600)
    s = await snap('airXR3')
    console.log('Stick', s.flight.aimX, s.flight.aimY)
    assert.ok(s.flight.aimX < -18 && s.flight.aimY < 0)
    await page.evaluate(() => device.controllers.right.updateAxes('thumbstick', 0, 0))
    await press('squeeze')
    s = await snap('airXRMenu')
    assert.ok(s.menuOpen)
    await advance(1200)
    assert.equal((await state()).flight.distance, s.flight.distance)
    await point('steer')
    await pose(0, 0)
    await press('squeeze')
    await advance(1550)
    s = await state()
    assert.equal(s.flight.control, 'hands')
    assert.ok(Math.abs(s.flight.aimX) < 1 && Math.abs(s.flight.aimY) < 1)
    await press('squeeze')
    await point('tab0')
    await point('ride23')
    await advance(6800)
    await page.evaluate(() => device.controllers.left.updateButtonValue('x-button', 1))
    await page.waitForFunction(() => coaster.state.slowMotion)
    await advance(1050)
    s = await snap('slowXR')
    console.log('Time warp', s.simulationRate)
    assert.ok(s.simulationRate < 0.3)
    await page.evaluate(() => device.controllers.left.updateButtonValue('x-button', 0))
    await page.waitForFunction(() => !coaster.state.slowMotion)
    await advance(980)
    assert.ok((await state()).simulationRate > 0.99)
    await page.evaluate(() => (device.position.x += 0.2))
    await page.waitForFunction(() => coaster.state.vr.head[0] > 0.16)
    await page.evaluate(() => device.controllers.right.updateButtonValue('b-button', 1))
    await advance(510)
    await page.waitForFunction(() => Math.abs(coaster.state.vr.head[0]) < 0.03)
    await page.evaluate(() => device.controllers.right.updateButtonValue('b-button', 0))
    await press('squeeze')
    await point('tab1')
    await point('ride24')
    assert.equal((await state()).flight.phase, 'ready')
    await press('squeeze')
    await point('exit')
    await page.waitForFunction(() => !coaster.state.inXR)

    await page.click('#ride')
    assert.equal((await state()).flight.phase, 'ready')
    await page.click('#flightAction')
    await page.keyboard.down('q')
    await advance(810)
    assert.ok((await state()).slowMotion)
    await page.keyboard.up('q')
    await advance(2200)
    await page.keyboard.press('p')
    const paused = await state()
    await advance(3200)
    assert.equal((await state()).flight.distance, paused.flight.distance)
    await page.keyboard.press('p')
    // Use the same drag surface as a touchscreen pilot. Aim before
    // crossing every gate and use a charge when one is available.
    s = await page.evaluate(() => {
      const canvas = document.querySelector('#app canvas')
      const send = (type, x, y) =>
        canvas.dispatchEvent(
          new PointerEvent(type, { isPrimary: true, pointerId: 1, clientX: x, clientY: y }),
        )
      const saved = canvas.setPointerCapture
      canvas.setPointerCapture = () => {}
      let last = 0
      try {
        for (let i = 0; i < 860; i++) {
          const r = coaster.state.flight
          if (r.phase === 'finish') break
          if (last !== r.gate) {
            last = r.gate
            send('pointerdown', 480, 280)
            send('pointermove', 480 + (200 * r.targetX) / 31, 280 - (145 * r.targetY) / 22)
            send('pointerup', 480, 280)
          }
          if (r.charges && !r.boost) document.getElementById('flightAction').click()
          advanceTime(100, false)
        }
      } finally {
        canvas.setPointerCapture = saved
      }
      advanceTime(1100)
      return coaster.state
    })
    console.log('Finish', s.flight)
    assert.equal(s.flight.phase, 'finish')
    assert.equal(s.flight.hits, 18)
    assert.equal(s.flight.medal, 'GOLD')
    assert.ok(s.passport.stamps.includes(24))
    await snap('flightFinish')
    await page.keyboard.press('Space')
    assert.equal((await state()).flight.hits, 0)
    assert.ok((await state()).flight.best > 0)
    await page.reload({ waitUntil: 'networkidle' })
    await page.click('#ride')
    const restored = (await state()).flight
    assert.equal(restored.best, s.flight.score)
    assert.equal(restored.bestMedal, 'GOLD')
    assert.equal(restored.fastest, s.flight.fastest)
    assert.ok((await state()).passport.stamps.includes(24))
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()

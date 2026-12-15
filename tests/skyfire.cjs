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
    await page.goto(process.argv[2] || 'http://127.0.0.1:8179/', { waitUntil: 'networkidle' })
    await page.screenshot({ path: 'output/nightTitle.jpg' })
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
    const hands = async (y) => {
      await page.evaluate((y) => {
        for (const s of [-1, 1]) {
          const ctrl = device.controllers[s < 0 ? 'left' : 'right']
          ctrl.position.set(s * 0.188, device.position.y + y, -0.41)
          ctrl.quaternion.set(0, 0, 0, 1)
        }
      }, y)
      await page.waitForTimeout(780)
    }
    await hands(-0.23)
    await snap('nightCabin')
    await page.waitForFunction(() => coaster.state.soundtrack.ready, null, { timeout: 14000 })
    await advance(6400)
    await snap('nightLaunch')
    await advance(4000)
    await hands(-0.04)
    await advance(710)
    assert.equal((await state()).skyfire.salutes, 1)
    await advance(1440)
    await snap('nightBloom')
    await advance(5200)
    assert.equal((await state()).skyfire.salutes, 1)
    await hands(-0.34)
    await hands(0.04)
    await advance(650)
    assert.equal((await state()).skyfire.salutes, 2)
    await press('squeeze')
    const paused = await state()
    assert.ok(paused.menuOpen)
    await advance(5000)
    assert.equal((await state()).skyfire.elapsed, paused.skyfire.elapsed)
    await point('tab4')
    await point('music')
    await point('skyfire')
    await snap('nightSettings')
    await point('resume')
    await advance(430)
    let s = await state()
    assert.ok(!s.soundtrack.playing && !s.skyfire.enabled && !s.skyfire.active)
    await press('squeeze')
    await point('exit')
    await page.waitForFunction(() => !coaster.state.inXR)
    await page.reload({ waitUntil: 'networkidle' })
    await page.click('#settings')
    assert.ok(!(await page.isChecked('#skyfire')) && !(await page.isChecked('#music')))
    await page.check('#skyfire')
    await page.check('#music')
    await page.keyboard.press('Escape')
    await page.click('#explore')
    await page.click('#ride')
    await page.keyboard.press('g')
    await advance(1970)
    s = await snap('nightPark')
    assert.equal(s.skyfire.salutes, 1)
    await advance(5400)
    await page.click('#salute')
    await advance(200)
    assert.equal((await state()).skyfire.salutes, 2)
    await page.evaluate(() => {
      coaster.select(26)
      advanceTime(27200)
    })
    s = await snap('nightRift')
    assert.ok(s.storm && s.soundtrack.drive > 0.95)
    assert.equal(s.skyfire.salutes, 0)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})()

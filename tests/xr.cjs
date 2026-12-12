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
    await advance(520)
    const init = await snap('headset')
    console.log(JSON.stringify(init.vr))
    assert.ok(init.inXR)
    assert.ok(init.vr.onboard.display)
    await press('trigger')
    const stopped = await snap('panel')
    assert.ok(stopped.menuOpen)
    await page.waitForTimeout(500)
    assert.equal(stopped.progress, (await state()).progress)
    await point('seat')
    assert.equal((await state()).vr.seat, 'Middle')
    await point('seat')
    assert.equal((await state()).vr.seat, 'Back')
    await point('stars')
    assert.ok((await state()).vr.stars)
    await point('tab4')
    await snap('optionsXR')
    await point('dash')
    assert.equal((await state()).vr.dash, false)
    await point('dash')
    await point('haptics')
    assert.equal((await state()).vr.haptics, false)
    await point('haptics')
    await point('comfort')
    assert.equal((await state()).comfort, false)
    await point('comfort')
    await point('pace')
    assert.equal((await state()).vr.pace, 80)
    await point('skip')
    await advance(710)
    await snap('crestXR')
    await page.evaluate(() => {
      device.controllers.right.position.set(0.25, device.position.y - 0.38, -0.41)
      device.controllers.left.position.set(-0.25, device.position.y - 0.38, -0.41)
    })
    for (let i = 0; i < 36 && !(await state()).vr.onboard.visible; i++) await advance(390)
    const cue = await snap('starXR')
    console.log('cue', cue.vr.onboard)
    assert.ok(cue.vr.onboard.visible)
    await page.evaluate((side) => {
      device.controllers[side].position.set(side === 'right' ? 0.27 : -0.27, device.position.y + 0.03, -0.34)
    }, cue.vr.onboard.side)
    await page.waitForTimeout(720)
    await advance(1500)
    const won = await snap('starWon')
    console.log('wins', won.vr.onboard)
    assert.ok(won.vr.onboard.score >= 1)
    await press('squeeze')
    await point('ride3')
    await advance(500)
    assert.equal((await snap('changed')).name, 'Afterburn')
    await press('trigger')
    await point('tab2')
    await snap('gamesXR')
    await point('ride11')
    await advance(580)
    const game = await snap('xrBooth')

    assert.equal(game.name, 'Can Smash')
    assert.equal(game.game.left, 4)
    await page.evaluate(() => {
      const c = device.controllers.right
      c.position.set(0, device.position.y - 0.44, -0.25)
      c.quaternion.set(Math.sin(-0.063), 0, 0, Math.cos(0.063))
    })
    await page.evaluate(() => device.controllers.right.updateButtonValue('trigger', 1))
    await page.waitForFunction(() => coaster.state.game.phase === 'aiming')
    const aiming = await snap('xrAim')
    assert.ok(Math.abs(aiming.game.origin[0]) < 0.03)
    await page.evaluate(() => (device.controllers.right.position.x = 0.18))
    await page.waitForFunction(() => coaster.state.game.origin[0] > 0.14)
    await page.evaluate(() => (device.controllers.right.position.x = 0))
    await page.waitForFunction(() => Math.abs(coaster.state.game.origin[0]) < 0.03)
    await page.evaluate(() => device.controllers.right.updateButtonValue('trigger', 0))
    await page.waitForFunction(() => coaster.state.game.phase === 'flying')
    await advance(1800)
    const played = await snap('xrPlayed')
    assert.equal(played.game.left, 3)
    assert.ok(played.game.score > 0)
    await press('squeeze')
    await point('tab1')
    await snap('ridesXR')
    await point('ride8')
    await advance(12300)
    assert.equal((await snap('swingXR')).name, 'Sky Swing')
    await press('squeeze')
    await point('tab3')
    await advance(630)
    const before = await state()
    assert.equal(before.kind, 'walk')
    await page.evaluate(() => {
      const c = device.controllers.right
      c.position.set(0.22, device.position.y - 0.32, -0.35)
      c.updateAxes('thumbstick', 0, -1)
    })
    await page.waitForFunction(() => coaster.state.vr.hop?.valid)
    const hop = await snap('pathXR')
    await page.evaluate(() => device.controllers.right.updateAxes('thumbstick', 0, 0))
    await page.waitForFunction(() => !coaster.state.vr.hop)
    const after = await state()
    assert.ok(after.position[2] > before.position[2] + 3)
    assert.ok(Math.abs(after.position[2] - hop.vr.hop.target[2]) < 0.02)
    await page.evaluate(() => (device.position.x += 0.18))
    await page.waitForFunction(() => coaster.state.vr.head[0] > 0.14)
    await press('squeeze')
    await point('center')
    await page.waitForFunction(() => Math.abs(coaster.state.vr.head[0]) < 0.03)
    await press('squeeze')
    await point('exit')
    assert.equal((await snap('end')).inXR, false)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

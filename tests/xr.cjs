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
      console.log(name, state.mode, state.inXR, state.name, state.progress)
      await page.screenshot({ path: 'output/' + name + '.jpg' })
      return state
    }
    const press = async (key) => {
      for (const val of [1, 0]) {
        await page.evaluate(
          ([key, val]) => device.controllers.right.updateButtonValue(key, val),
          [key, val],
        )
        await page.waitForTimeout(550)
      }
    }
    assert.ok((await snap('headset')).inXR)
    await press('trigger')
    const stopped = await snap('panel')
    assert.ok(stopped.menuOpen)
    await page.waitForTimeout(500)
    assert.equal(stopped.progress, await page.evaluate(() => coaster.state.progress))
    await press('squeeze')
    assert.ok(!(await snap('resumed')).menuOpen)
    await press('trigger')
    await page.evaluate(() => {
      device.controllers.right.position.set(0.22, device.position.y + 0.17, -0.25)
      device.controllers.right.quaternion.set(0, 0, 0, 1)
    })
    await snap('point')
    await press('trigger')
    const changed = await snap('changed')
    assert.equal(changed.name, 'Afterburn')
    await press('trigger')
    await page.evaluate(() => device.controllers.right.position.set(0.22, device.position.y - 0.21, -0.25))
    await page.waitForTimeout(700)
    await press('trigger')
    const game = await snap('xrBooth')
    assert.equal(game.name, 'Can Smash')
    assert.equal(game.game.left, 4)
    await page.evaluate(() => {
      const c = device.controllers.right
      c.position.set(0, device.position.y - 0.44, -0.25)
      c.quaternion.set(Math.sin(-0.063), 0, 0, Math.cos(0.063))
    })
    await press('trigger')
    await page.evaluate(() => advanceTime(1800))
    const played = await snap('xrPlayed')
    assert.equal(played.game.left, 3)
    assert.ok(played.game.score > 0)
    await press('squeeze')
    await page.evaluate(() => device.controllers.right.quaternion.set(0, 0, 0, 1))
    await page.evaluate(() => device.controllers.right.position.set(0.22, device.position.y - 0.412, -0.25))
    await page.waitForTimeout(700)
    await press('trigger')
    assert.equal((await snap('end')).inXR, false)
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

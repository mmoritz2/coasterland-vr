const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = new URL(process.argv[2] || 'http://127.0.0.1:8179/')
url.searchParams.set('ride', 'dreadfall')
async function play() {
  const { strikes, stormShield, impact } = await import('../storm-shield.js')
  for (const key in strikes) {
    let pts = 0
    const game = stormShield(
      key,
      () => {},
      () => {},
      (n) => (pts += n),
    )
    const step = (t) => game.step(t, 1 / 60, null, null, true, false)
    const fire = (i, age) => {
      const start = strikes[key][i]
      step(start)
      assert.ok(game.ready())
      if (age) {
        step(start + age)
        assert.ok(game.brace())
        assert.ok(!game.brace())
      }
      step(start + impact + 0.1)
      step(start + impact + 0.2)
      step(start + 4.18)
    }
    fire(0, 0.4)
    fire(1, 2.5)
    assert.equal(pts, 950)
    fire(2)
    assert.equal(game.state().last, 'Miss')
    assert.equal(game.state().streak, 0)
    game.reset()
    assert.equal(game.state().points, 0)
    strikes[key].forEach((_, i) => fire(i, 3))
    game.finish()
    const n = strikes[key].length
    assert.equal(game.state().perfect, n)
    assert.equal(game.state().points, n * 600 + 50 * n * (n - 1))
    assert.ok(game.state().unlocked)
    console.log('Scoring and unlock passed', key)
  }
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  const errors = []
  try {
    const watch = (p) => {
      p.on('pageerror', (e) => errors.push(e.message))
      p.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      p.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url())
      })
    }
    const page = await browser.newPage({ viewport: { width: 1160, height: 630 } })
    watch(page)
    await page.addInitScript({
      content:
        fs.readFileSync('node_modules/iwer/build/iwer.js', 'utf8') +
        '\nwindow.device=new IWER.XRDevice(IWER.metaQuest3);device.installRuntime({forceInstall:true});',
    })
    await page.goto(url.href, { waitUntil: 'networkidle' })
    await page.click('#vr')
    await page.waitForFunction(() => coaster.state.inXR)
    const state = () => page.evaluate(() => coaster.state.storm)
    const at = (t) =>
      page.evaluate((t) => {
        advanceTime(1000 * Math.max(0, t - coaster.state.storm.time))
        return coaster.state.storm
      }, t)
    const shot = async (name) => {
      await page.screenshot({ path: 'output/guard' + name + '.jpg', quality: 93 })
      const s = await state()
      console.log(name, s.time, s.shield.last, s.shield.blocks, s.shield.perfect)
    }
    const hands = async (x) => {
      await page.evaluate((x) => {
        for (const s of [-1, 1])
          device.controllers[s === -1 ? 'left' : 'right'].position.set(x * s, device.position.y - 0.3, -0.4)
      }, x)
      await page.waitForTimeout(520)
    }
    const tap = async (key) => {
      for (const v of [1, 0]) {
        await page.evaluate(([key, v]) => device.controllers.left.updateButtonValue(key, v), [key, v])
        await page.waitForTimeout(530)
      }
    }
    await hands(0.3)
    let s = await at(21.7)
    assert.equal(s.action, 'shield')
    await shot('Hunt')
    await tap('squeeze')
    const frozen = await state()
    assert.equal((await at(40)).time, frozen.time)
    await tap('squeeze')
    await hands(0.115)
    await page.evaluate(() => advanceTime(230))
    assert.ok((await state()).shield.armed)
    await shot('Brace')
    await hands(0.31)
    s = await at(24.44)
    assert.equal(s.shield.blocks, 1)
    await at(46.32)
    await tap('trigger')
    s = await at(47.07)
    assert.equal(s.shield.last, 'Perfect')
    await shot('Gold')
    for (const t of strikes.dreadfall.slice(2)) {
      await at(t + 1)
      await tap('trigger')
    }
    s = await at(175)
    assert.ok(s.done && s.shield.unlocked && s.shield.blocks === 6 && s.shield.longest === 6)
    await shot('Crown')
    await tap('trigger')
    s = await state()
    assert.ok(!s.done && s.shield.unlocked && s.shield.blocks === 0)
    await shot('Replay')
    await page.close()
    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    watch(phone)
    url.searchParams.set('ride', 'howl')
    await phone.goto(url.href, { waitUntil: 'networkidle' })
    await phone.tap('#fright')
    await phone.tap('#ride')
    const go = async (t) =>
      phone.evaluate((t) => {
        advanceTime(Math.max(0, t - coaster.state.storm.time) * 1000)
        return coaster.state.storm
      }, t)
    s = await go(27.8)
    assert.equal(s.action, 'shield')
    assert.ok(!s.scary)
    await phone.screenshot({ path: 'output/guardOrb.jpg' })
    await phone.tap('#port')
    s = await go(30)
    assert.equal(s.shield.blocks, 1)
    s = await go(41.35)
    assert.equal(s.shield.last, 'Miss')
    assert.equal(s.shield.streak, 0)
    await phone.close()
    const screen = await browser.newPage({ viewport: { width: 1120, height: 612 } })
    watch(screen)
    url.searchParams.set('ride', 'rift')
    await screen.goto(url.href, { waitUntil: 'networkidle' })
    await screen.click('#ride')
    const full = await screen.evaluate((starts) => {
      for (const t of starts) {
        advanceTime(1000 * (t + 2.71 - coaster.state.storm.time), false)
        window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyK' }))
        window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyK' }))
      }
      advanceTime(20000)
      return coaster.state.storm
    }, strikes.rift)
    assert.equal(full.shield.perfect, 3)
    assert.ok(full.done && full.shield.unlocked)
    await screen.reload({ waitUntil: 'networkidle' })
    assert.match(await screen.locator('#vrQuick').textContent(), /Stormbreaker/)
    assert.match(await screen.locator('#category').textContent(), /Stormbreaker/)
    assert.equal(await screen.locator('.card.breaker.selected').count(), 1)
    await screen.screenshot({ path: 'output/guardAward.jpg' })
    assert.deepEqual(errors, [])
    console.log(
      'Passed VR gesture, trigger, pause, perfect timing, gold replay, touch, calm, miss and saved badge',
    )
  } finally {
    await browser.close()
  }
}
play()

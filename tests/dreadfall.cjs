const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const base = new URL(process.argv[2] || 'http://127.0.0.1:8179/')
const link = (key) => {
  const url = new URL(base)
  url.searchParams.set('ride', key)
  return url.href
}

async function geometry() {
  const { stormTrack } = await import('../storm-motion.js')
  const { Vector3 } = await import('../assets/three.module.min.js')
  const rail = stormTrack(false, 1, true)
  const at = (t) => rail.frame(rail.travel(t))
  const drop = (t, end) => at(t).p.y - at(end).p.y
  assert.equal(drop(10, 45), 4000)
  assert.equal(drop(111, 144), 2800)
  for (const comfort of [false, true]) {
    let prior = rail.frame(0, comfort),
      flips = 0,
      inverted = false
    for (let i = 1; i <= 174 * 60; i++) {
      const t = i / 60
      const pose = rail.frame(rail.travel(t), comfort)
      const delta = pose.p.clone().sub(prior.p)
      assert.ok(delta.length() < 4 && prior.q.angleTo(pose.q) < 0.05, 'frame discontinuity at ' + t)
      const reverse = t > 115
      if (delta.length() > 0.001) {
        const nose = new Vector3(0, 0, -1).applyQuaternion(pose.q)
        assert.ok(nose.dot(delta.normalize()) * (reverse ? -1 : 1) > 0.995, 'wrong direction at ' + t)
      }
      const y = new Vector3(0, 1, 0).applyQuaternion(pose.q).y
      if (y < -0.95 && !inverted) {
        assert.equal(reverse, flips >= 2)
        flips++
        inverted = true
      }
      if (y > 0.95) inverted = false
      prior = pose
    }
    assert.equal(flips, 4)
  }
  console.log('Motion passed in both modes. 4000 m forwards, 2800 m backwards, four inversions.')
}
async function run() {
  await geometry()
  if (process.argv.includes('--geometry')) return
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const errors = []
    function watch(page) {
      page.on('pageerror', (e) => errors.push(e.message))
      page.on('console', (m) => {
        if (m.type() === 'error') errors.push(m.text())
      })
      page.on('response', (r) => {
        if (r.status() >= 400) errors.push(r.url())
      })
    }
    const page = await browser.newPage({ viewport: { width: 1120, height: 600 } })
    watch(page)
    await page.addInitScript({
      content:
        fs.readFileSync('node_modules/iwer/build/iwer.js', 'utf8') +
        '\nwindow.device=new IWER.XRDevice(IWER.metaQuest3);device.installRuntime({forceInstall:true});',
    })
    await page.goto(link('dreadfall'), { waitUntil: 'networkidle' })
    assert.equal(await page.locator('#name').textContent(), 'Dreadfall')
    const state = () => page.evaluate(() => coaster.state)
    const at = (t) =>
      page.evaluate((t) => {
        advanceTime(Math.max(0, t - coaster.state.storm.time) * 1000)
        return coaster.state
      }, t)
    const snap = async (name) => {
      await page.screenshot({ path: 'output/dread' + name + '.jpg', quality: 91 })
      const s = await state()
      console.log(name, s.storm.stage, s.storm.time, s.facing, s.storm.altitude, s.draws)
    }
    const press = async (key, side = 'right') => {
      for (const val of [1, 0]) {
        await page.evaluate(
          ([key, side, val]) => device.controllers[side].updateButtonValue(key, val),
          [key, side, val],
        )
        await page.waitForTimeout(490)
      }
    }
    await page.click('#vr')
    await page.waitForFunction(() => coaster.state.inXR)
    await page.evaluate(() => {
      for (const s of [-1, 1])
        device.controllers[s < 0 ? 'left' : 'right'].position.set(0.27 * s, device.position.y - 0.32, -0.4)
    })
    await snap('Start')
    async function ward(t) {
      const s = await at(t)
      assert.ok(s.storm.target)
      const side = s.storm.target === 1 ? 'right' : 'left'
      await page.evaluate((side) => {
        device.controllers[side].position.y = device.position.y
      }, side)
      await page.waitForTimeout(550)
      await page.evaluate(() => advanceTime(700))
      await page.evaluate((side) => {
        device.controllers[side].position.y = device.position.y - 0.32
      }, side)
      assert.equal((await state()).storm.hits, s.storm.hits + 1)
    }
    await ward(2.2)
    let s = await at(9)
    assert.equal(s.storm.action, 'dive')
    assert.ok(s.forward[1] < -0.98)
    await snap('Lip')
    await press('trigger', 'left')
    assert.ok((await state()).storm.release >= 8.3)
    await ward(17)
    await at(31)
    await snap('Dive')
    await at(46.4)
    await snap('Brakes')
    for (const apex of [56, 74]) {
      s = await at(apex)
      assert.ok(s.up[1] < -0.95 && s.facing === 'forward')
    }
    s = await at(110)
    assert.equal(s.storm.action, 'escape')
    assert.equal(s.storm.altitude, 2816)
    await press('squeeze')
    const paused = await state()
    assert.ok(paused.menuOpen)
    assert.ok(paused.vr.menu.buttons.some((b) => b.id === 'ride30'))
    assert.equal((await at(135)).storm.time, paused.storm.time)
    await press('squeeze')
    await at(113.4)
    await snap('Guardian')
    await press('trigger')
    s = await at(120)
    assert.ok(s.storm.escape >= 109 && s.facing === 'backward')
    await snap('Reverse')
    assert.equal((await at(144)).storm.altitude, 16)
    for (const apex of [149, 164]) {
      s = await at(apex)
      assert.ok(s.up[1] < -0.95 && s.facing === 'backward')
      await snap('Loop' + apex)
    }
    s = await at(175)
    assert.ok(s.storm.done && s.storm.peak > 800 && s.storm.reverseLoops === 2)
    assert.ok(s.passport.stamps.includes(30))
    await snap('Finish')
    await press('trigger')
    assert.equal((await state()).storm.hits, 0)
    await page.close()

    const phone = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    watch(phone)
    await phone.goto(link('kraken'), { waitUntil: 'networkidle' })
    await phone.screenshot({ path: 'output/newKraken.jpg' })
    assert.match(
      await phone.locator('#art').evaluate((el) => el.style.backgroundImage),
      /kraken.webp\?v=dread/,
    )
    await phone.tap('#coasters')
    await phone.locator('.card').filter({ hasText: 'Dreadfall' }).tap()
    await phone.tap('#fright')
    await phone.tap('#ride')
    await phone.evaluate(() => advanceTime(9000))
    await phone.screenshot({ path: 'output/dreadPhone.jpg' })
    await phone.tap('#port')
    assert.ok(await phone.evaluate(() => coaster.state.storm.release >= 8.3))
    const calm = await phone.evaluate(() => {
      advanceTime((111 - coaster.state.storm.time) * 1000)
      return coaster.state.storm
    })
    assert.ok(!calm.scary && calm.action === 'escape')
    await phone.screenshot({ path: 'output/dreadCalm.jpg' })
    const automatic = await phone.evaluate(() => {
      advanceTime(65000)
      return coaster.state.storm
    })
    assert.ok(automatic.done && automatic.escape === null && automatic.reverseLoops === 2)
    assert.deepEqual(errors, [])
    console.log('VR, pause, replay, passport, mobile, Fright Night off and auto-release passed.')
  } finally {
    await browser.close()
  }
}
run()

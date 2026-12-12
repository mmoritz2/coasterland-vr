const { chromium } = require('playwright')
const assert = require('node:assert/strict')

;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.goto(process.argv[2] || 'http://127.0.0.1:8179/', { waitUntil: 'networkidle' })
    const state = () => page.evaluate(() => coaster.state)
    const shot = async (name) => {
      await page.waitForTimeout(150)
      await page.screenshot({ path: 'output/' + name + '.jpg', quality: 90 })
    }
    const advance = (ms) =>
      page.evaluate((ms) => {
        advanceTime(ms)
        return coaster.state
      }, ms)
    const choose = async (name) => {
      await page.locator('#cards button', { hasText: name }).click()
      assert.equal((await state()).name, name)
      await shot(name)
      await page.click('#ride')
    }
    assert.equal(await page.locator('#cards button').count(), 9)
    await choose('Abyss')
    await page.click('#tSkip')
    const summit = await advance(20)
    assert.ok(summit.position[1] > 190)
    await shot('summit')
    const cliff = await advance(5500)
    assert.ok(cliff.hanging && cliff.kmh === 0 && cliff.forward[1] < -0.98)
    await shot('hanging')
    await page.keyboard.press('Space')
    assert.equal((await advance(5000)).progress, cliff.progress)
    await page.keyboard.press('Space')
    const dive = await advance(3800)
    assert.ok(!dive.hanging && dive.kmh > 25 && dive.position[1] < cliff.position[1])
    await shot('diving')
    await advance(3400)
    await shot('valley')
    await page.click('#tMenu')
    await choose('Recoil')
    await advance(2400)
    await shot('reverseStation')
    const a = await advance(4000)
    const b = await advance(900)
    assert.equal(a.facing, 'backward')
    assert.ok(a.forward[2] < -0.98 && b.position[2] > a.position[2] + 20)
    await shot('launch')
    await advance(5600)
    await shot('backwards')
    for (const [id, peak] of [
      [14, 206],
      [15, 193],
    ]) {
      const lap = await page.evaluate((id) => {
        coaster.select(id)
        let max = 0,
          y = Infinity,
          hangs = 0,
          locked = false
        for (let i = 0; i < 1200; i++) {
          advanceTime(100, false)
          const s = coaster.state
          max = Math.max(max, s.kmh)
          y = Math.min(y, s.position[1])
          if (s.hanging && !locked) hangs++
          locked = s.hanging
          if (s.laps === 1)
            return { name: s.name, max, y, hangs, ghosts: s.fright.attempts, sec: (i + 1) / 10 }
        }
      }, id)
      console.log(lap)
      assert.ok(lap && lap.max >= peak && lap.y > 2 && lap.ghosts >= 2)
      assert.equal(lap.hangs, id === 14 ? 1 : 0)
    }
    for (const [id, name, count, crest] of [
      [19, 'Orbit', 2, 0.188],
      [20, 'Comet', 4, 0.152],
    ]) {
      await page.click('#tMenu')
      await choose(name)
      await page.evaluate((crest) => coaster.seek(crest), crest)
      await shot(name + 'Float')
      const ride = await page.evaluate((id) => {
        coaster.select(id)
        let seconds = 0,
          inverted = false,
          max = 0,
          crossings = 0
        const floats = []
        for (let i = 0; i < 1200; i++) {
          advanceTime(100, false)
          const s = coaster.state
          if (s.zeroG) seconds += 0.1
          else if (seconds) {
            floats.push(+seconds.toFixed(1))
            seconds = 0
          }
          if (s.up[1] < -0.85 && !inverted && s.zeroG) {
            inverted = true
            crossings++
          }
          if (s.up[1] > 0.5) inverted = false
          max = Math.max(s.kmh, max)
          if (s.laps === 1) return { max, crossings, floats, ghosts: s.fright.attempts }
        }
      }, id)
      console.log(name, ride)
      assert.ok(ride && ride.ghosts >= 2 && ride.max >= 140)
      assert.equal(ride.crossings, id === 19 ? 2 : 0)
      assert.equal(ride.floats.length, count)
      assert.ok(ride.floats.every((time) => time > 3))
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})

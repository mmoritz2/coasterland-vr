const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1120, height: 630 } })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e.message)
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    await page.goto(process.argv[2] || 'http://127.0.0.1:8179/', { waitUntil: 'networkidle' })
    const shot = async (name) => {
      await page.waitForTimeout(90)
      await page.screenshot({ path: 'output/' + name + '.jpg', quality: 91 })
    }
    const test = async (id, name, period, times) => {
      await page.click('#flats')
      assert.equal(await page.locator('#cards button').count(), 10)
      await page.locator('#cards button', { hasText: name }).click()
      await shot(name + 'Menu')
      await page.click('#ride')
      const stats = await page.evaluate(
        ({ id, period }) => {
          coaster.select(id)
          const phases = [],
            start = coaster.state
          let max = 0,
            peak = 0,
            high = 0,
            low = Infinity,
            nearZero = 0
          for (let j = 0; j < period * 20; j++) {
            advanceTime(50, false)
            const s = coaster.state
            if (s.motion.phase !== phases.at(-1)) phases.push(s.motion.phase)
            max = Math.max(s.kmh, max)
            high = Math.max(high, s.position[1])
            low = Math.min(low, s.position[1])
            peak = Math.max(peak, s.motion.g)
            if (s.motion.g < 0.18) nearZero++
          }
          const end = coaster.state
          return {
            name: end.name,
            phases,
            max,
            peak,
            high,
            low,
            nearZero,
            ghosts: end.fright.attempts,
            start: start.motion,
            end: end.motion,
          }
        },
        { id, period },
      )
      console.log(name, JSON.stringify(stats))
      assert.equal(stats.name, name)
      assert.ok(stats.ghosts >= 2 && stats.low > 1.5 && stats.peak < 7 && stats.peak > 1.5)
      assert.ok(Math.abs(stats.end.seconds - period) < 0.01 || stats.end.seconds < 0.01)
      if (id === 7) {
        assert.equal(stats.phases.filter((p) => p === 'drop').length, 2)
        assert.ok(stats.high > 131 && stats.max > 145 && stats.nearZero > 75)
      } else if (id === 16) {
        assert.ok(stats.high > 141 && stats.max > 150)
        assert.equal(stats.phases.filter((p) => p === 'launch').length, 4)
      } else if (id === 18) {
        assert.ok(stats.high > 175 && stats.max > 170 && stats.nearZero > 455)
        assert.equal(stats.phases.filter((p) => p === 'air').length, 3)
      } else assert.ok(stats.high > 74 && stats.max > 110 && stats.phases.includes('sweep'))
      await page.evaluate((id) => coaster.select(id), id)
      for (const [sec, tag] of times) {
        await page.evaluate((sec) => advanceTime(Math.max(0, sec - coaster.state.motion.seconds) * 1000), sec)
        await shot(tag)
      }
      await page.keyboard.press('Space')
      const paused = await page.evaluate(() => coaster.state.position)
      assert.deepEqual(
        paused,
        await page.evaluate(() => {
          advanceTime(1200)
          return coaster.state.position
        }),
      )
      await page.keyboard.press('Space')
      await page.keyboard.press('r')
      await page.keyboard.press('2')
      await page.evaluate(() => advanceTime(5700))
      await shot(name + 'Outside')
      await page.click('#tMenu')
    }
    await test(7, 'Free Fall', 37, [
      [4, 'towerLow'],
      [14, 'towerGhost'],
      [18.9, 'towerStop'],
      [27, 'towerTilt'],
      [31.5, 'towerDrop'],
    ])
    await test(16, 'Slingshot', 43, [
      [2, 'slingStart'],
      [6, 'slingUp'],
      [10.2, 'slingFlip'],
      [17, 'slingBounce'],
    ])
    await test(17, 'Havoc', 64, [
      [3, 'havocStart'],
      [19.7, 'havocSweep'],
      [26.6, 'havocPeak'],
    ])
    await test(18, 'Zero G', 45, [
      [2, 'zeroFloor'],
      [19.5, 'zeroFloat'],
      [35, 'zeroTop'],
    ])
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

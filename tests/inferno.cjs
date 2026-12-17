const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const page = await browser.newPage({ viewport: { width: 1060, height: 600 } })
    const errors = []
    page.on('pageerror', (e) => {
      errors.push(e.message)
      console.error(e.message)
    })
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const url = new URL(process.argv[2] || 'http://127.0.0.1:8179/')
    url.searchParams.set('ride', 'inferno')
    const state = () => page.evaluate(() => coaster.state)
    const shot = (name) => page.screenshot({ path: 'output/' + name + '.jpg', quality: 88 })
    await page.goto(url.href, { waitUntil: 'networkidle' })
    assert.equal((await state()).name, 'Inferno')
    await page.click('#ride')
    await page.evaluate(() => advanceTime(7200))
    await page.keyboard.press('Space')
    const paused = await state()
    assert.equal(paused.mode, 'paused')
    await page.evaluate(() => advanceTime(2900))
    await page.keyboard.press('b')
    assert.deepEqual((await state()).race, paused.race)
    await page.keyboard.press('Space')
    await page.evaluate(() => {
      for (let i = 0; i < 100 && !coaster.state.race.ready; i++) advanceTime(50, false)
      advanceTime(0)
    })
    assert.ok((await state()).race.ready)
    await page.click('#boost')
    await page.keyboard.press('b')
    assert.equal((await state()).race.hits, 1)
    const run = (threshold) =>
      page.evaluate((threshold) => {
        coaster.select(23)
        let upsideDown = false,
          inversions = 0,
          top = 0
        for (let i = 0; i < 1000; i++) {
          advanceTime(100, false)
          const s = coaster.state
          if (s.race.result) {
            advanceTime(950)
            return { s: coaster.state, inversions, top }
          }
          if (s.race.ready && s.race.meters <= threshold) {
            window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyB' }))
            window.dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyB' }))
          }
          if (s.up[1] < 0 && !upsideDown) inversions++
          upsideDown = s.up[1] < 0
          top = Math.max(top, s.kmh)
        }
        throw Error('Finish line not reached')
      }, threshold)
    const slow = await run(-1),
      good = await run(125),
      fast = await run(50)
    console.log('Margins in metres', ...[slow, good, fast].map((r) => r.s.race.lead), fast.s.race)
    assert.equal(slow.s.race.result, 'Second place')
    assert.equal(slow.s.race.hits, 0)
    assert.equal(good.s.race.result, 'Victory')
    assert.equal(fast.s.race.wins, 2)
    assert.equal(fast.s.race.perfect, 4)
    assert.ok(fast.s.race.best < good.s.race.best && fast.top > good.top)
    assert.equal(fast.inversions, 2)
    assert.ok(fast.s.passport.stamps.includes(23))
    await shot('finish')
    await page.evaluate(() => advanceTime(19000))
    assert.equal((await state()).race.hits, 0)
    await page.evaluate(() => {
      coaster.select(5)
      advanceTime(53000)
      coaster.select(9)
      advanceTime(100)
    })
    assert.ok((await state()).passport.stamps.includes(5))
    await shot('trail')
    await page.keyboard.down('Shift')
    await page.keyboard.down('w')
    await page.evaluate(() => advanceTime(11700))
    await page.keyboard.up('w')
    await page.keyboard.up('Shift')
    const explore = await state()
    console.log('Midway', explore.position, explore.passport)
    assert.equal(explore.passport.tickets, 3)
    assert.ok(explore.passport.stamps.includes(9))
    await shot('racegate')
    await page.keyboard.press('e')
    assert.equal((await state()).name, 'Inferno')
    await page.reload({ waitUntil: 'networkidle' })
    assert.equal((await state()).race.wins, 2)
    assert.deepEqual((await state()).passport.stamps.sort(), explore.passport.stamps.sort())
    await page.click('#passportButton')
    await shot('passport')
    assert.equal(await page.locator('#stampList .earned').count(), 3)
    await page
      .getByRole('button', { name: /Stratos/ })
      .last()
      .click()
    assert.equal((await state()).name, 'Stratos')
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

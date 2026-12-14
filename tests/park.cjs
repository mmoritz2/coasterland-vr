const { chromium } = require('playwright')
const assert = require('node:assert')
;(async () => {
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  })
  try {
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(String(e)))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    page.on('console', (m) => {
      if (['warning', 'error'].includes(m.type())) console.log(m.text().slice(0, 220))
    })
    page.on('response', (r) => {
      if (!r.ok()) console.log('bad', r.url(), r.status())
    })
    await page.goto(process.argv[2] || 'http://127.0.0.1:8179/', { waitUntil: 'networkidle' })
    const shot = async (name) => {
      await page.waitForTimeout(250)
      await page.screenshot({ path: 'output/' + name + '.jpg', quality: 89 })
    }
    await shot('main')
    await page.setViewportSize({ width: 390, height: 844 })
    await shot('phone')
    await page.click('#next')
    await page.click('#next')
    await shot('mobile2')
    await page.setViewportSize({ width: 960, height: 540 })
    await page.click('#vr')
    await shot('vr')
    await page.keyboard.press('Escape')
    await page.click('#settings')
    await page.check('#comfort')
    await page.uncheck('#comfort')
    await page.keyboard.press('Escape')
    await page.click('#coasters')
    await page.click('#ride')
    const run = async (fn, a) => page.evaluate(fn, a)
    const state = () => run(() => coaster.state)
    await run(() => {
      advanceTime(3000)
    })
    await shot('station')
    assert.ok((await state()).crowd.passengers > 0)
    await page.click('#tSkip')
    await run(() => advanceTime(1800))
    await shot('drop')
    await page.keyboard.press('Space')
    const a = await state()
    await run(() => advanceTime(3000))
    assert.equal((await state()).progress, a.progress)
    await page.keyboard.press('Space')
    await page.keyboard.press('m')
    await page.keyboard.press('c')
    assert.ok((await state()).muted && (await state()).comfort)
    await page.keyboard.press('m')
    await page.keyboard.press('c')
    await page.keyboard.press('2')
    await shot('chase')
    await page.keyboard.press('3')
    await shot('park')
    await page.keyboard.press('1')
    for (let i = 0; i < 10; i++) {
      await run((i) => {
        coaster.select(i)
        if (i < 5) coaster.seek([0.309, 0.41, 0.535, 0.091, 0.316][i])
        else advanceTime(11200)
      }, i)
      await shot('ride' + i)
      console.log(JSON.stringify(await state()))
    }
    await page.keyboard.down('w')
    await run(() => advanceTime(1200))
    await page.keyboard.up('w')
    assert.ok((await state()).position[2] > -60)
    assert.ok((await state()).crowd.visitors >= 10)
    const crowd = (await state()).crowd
    assert.ok(crowd.models >= 8 && crowd.portraits >= 12)
    await page.keyboard.press('Escape')
    await page.click('#flats')
    await shot('flatMenu')
    await page.click('#explore')
    await shot('explore')
    await page.click('#coasters')
    await page.click('#ride')
    for (let i = 0; i < 5; i++) {
      const s = await run((i) => {
        coaster.select(i)
        advanceTime(130000)
        return coaster.state
      }, i)
      console.log('laps', i, s.laps)
      assert.ok(s.laps >= 1)
    }
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

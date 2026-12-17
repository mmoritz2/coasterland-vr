const { chromium } = require('playwright')
const assert = require('node:assert/strict')
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    const w = 1000,
      h = 625,
      p = await b.newPage({ viewport: { width: w, height: h } })
    const errors = []
    p.on('pageerror', (e) => {
      errors.push(e.message)
      console.log(e)
    })
    p.on('console', (m) => {
      if (m.type() === 'error') {
        console.log(m.text())
        errors.push(m.text())
      }
    })
    p.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.url())
    })
    const snap = async (name) => {
      await p.waitForTimeout(140)
      await p.screenshot({ path: 'output/' + name + '.jpg', quality: 92 })
    }
    const state = () => p.evaluate(() => coaster.state.game)
    const tick = (ms) => p.evaluate((ms) => advanceTime(ms), ms)
    await p.goto(process.argv[2] || 'http://127.0.0.1:8179/', { waitUntil: 'networkidle' })
    await p.click('#games')
    await snap('carnival')
    await p.click('#ride')
    for (let id = 0; id < 4; id++) {
      if (id) await p.click('#tSwitch')
      await tick(120)
      await snap('game' + id)
      const s = await state()
      const pitch = id === 2 ? 0.043 : -0.088
      const project = ([x, y, z]) => {
        y -= 1.78
        const f = h / (2 * Math.tan((28 * Math.PI) / 180) * (y * Math.sin(pitch) - z * Math.cos(pitch)))
        return [w / 2 + f * x, h / 2 - f * (y * Math.cos(pitch) + z * Math.sin(pitch))]
      }
      for (let j = 0; j < s.left; j++) {
        const a = await state()
        if (a.phase === 'over') break
        const targets = a.targets
        const point =
          id === 0
            ? targets[j % targets.length]
            : id === 1
              ? targets[Math.min(1, targets.length - 1)]
              : id === 2
                ? [0, 1.937, -2.86]
                : targets[0]
        const [x, y] = project(point)
        await p.mouse.move(x, y)
        await p.mouse.down()
        if (!j) {
          await tick(250)
          await snap('aim' + id)
          assert.equal((await state()).phase, 'aiming')
        }
        await p.mouse.up()
        if (!j) {
          await tick(350)
          await snap('flying' + id)
        }
        await tick(1900)
        const after = await state()
        console.log(id, j, after.phase, after.left, after.score)
        assert.equal(after.left, a.left - 1)
        if (id === 0 && j === 1) {
          assert.equal(after.streak, 2)
          assert.equal(after.bonus, 10)
        }
      }
      const result = await state()
      assert.equal(result.phase, 'over')
      assert.ok(result.best >= result.score)
      if (id < 2) assert.ok(result.score > 0)
      await snap('over' + id)
      await p.mouse.click(480, 340)
      assert.equal((await state()).phase, 'ready')
      assert.equal((await state()).score, 0)
      assert.equal((await state()).best, result.best)
      await tick(130)
    }
    await p.setViewportSize({ width: 390, height: 844 })
    await snap('pondMobile')
    await p.click('#tMenu')
    await snap('carnivalMobile')
    await p.setViewportSize({ width: w, height: h })
    await p.click('#explore')
    await p.click('#ride')
    await snap('avenue')
    await p.keyboard.down('Shift')
    await p.keyboard.down('w')
    await tick(2300)
    await p.keyboard.up('w')
    await p.keyboard.down('d')
    await tick(910)
    await p.keyboard.up('d')
    await p.keyboard.up('Shift')
    await p.keyboard.press('e')
    assert.equal(await p.evaluate(() => coaster.state.kind), 'game')
    assert.deepEqual(errors, [])
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

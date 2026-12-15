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
    assert.equal(await page.locator('#cards button').count(), 12)
    await choose('Abyss')
    await page.click('#tSkip')
    const summit = await advance(20)
    assert.ok(summit.position[1] > 266)
    await shot('summit')
    const phase = (target, extra = 0, ride = 'abyss') =>
      page.evaluate(
        ([target, extra, ride]) => {
          for (let i = 0; i < 600; i++) {
            if (coaster.state[ride] === target) {
              advanceTime(extra)
              return coaster.state
            }
            advanceTime(100, false)
          }
          throw Error('Did not reach ' + target)
        },
        [target, extra, ride],
      )
    const cliff = await phase('locked')
    assert.ok(cliff.hanging && cliff.kmh === 0 && cliff.forward[1] < -0.98)
    await shot('hanging')
    await page.keyboard.press('Space')
    assert.equal((await advance(5000)).progress, cliff.progress)
    await page.keyboard.press('Space')
    const slip = await phase('slip', 350)
    assert.ok(slip.kmh > 10 && slip.gForce === 0)
    const caught = await phase('catch', 410)
    assert.ok(
      caught.kmh === 0 && caught.hanging && Math.abs(cliff.position[1] - caught.position[1] - 3.19) < 0.1,
    )
    const dive = await phase('dive', 1750)
    assert.ok(!dive.hanging && dive.kmh > 25 && dive.position[1] < cliff.position[1])
    await shot('diving')
    const tunnel = await phase('tunnel', 950)
    assert.ok(tunnel.kmh > 180)
    await shot('diveTunnel')
    await advance(2000)
    await shot('valley')
    const gates = await phase('gates', 1150)
    assert.ok(gates.kmh > 205 && gates.abyss === 'gates')
    await shot('abyssGates')
    const stall = await phase('stall', 3100)
    assert.ok(stall.zeroG && stall.up[1] < -0.98 && stall.gForce < 0.05)
    await shot('abyssStall')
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
      [14, 246],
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
    await page.click('#tMenu')
    await choose('Eclipse')
    const backward = await advance(5100)
    assert.equal(backward.eclipse, 'reverse')
    assert.ok(backward.kmh > 110 && backward.forward[2] > 0 && backward.position[2] < -380)
    await page.keyboard.press('Space')
    const frozen = await state()
    assert.deepEqual((await advance(4500)).position, frozen.position)
    await page.keyboard.press('Space')
    const circuit = await page.evaluate(() => {
      coaster.select(21)
      const phases = []
      let speed = 0,
        height = 0,
        inverted = false,
        rolls = 0,
        maxLoad = 0
      for (let i = 0; i < 1450; i++) {
        advanceTime(100, false)
        const s = coaster.state
        if (s.eclipse && phases.at(-1) !== s.eclipse) phases.push(s.eclipse)
        if (s.eclipse === 'hang' && (s.kmh || s.position[1] < 65)) throw Error('Launch hold moved')
        if (s.up[1] < -0.05 && !inverted) {
          rolls++
          inverted = true
        }
        if (s.up[1] > 0.1) inverted = false
        height = Math.max(height, s.position[1])
        speed = Math.max(speed, s.kmh)
        maxLoad = Math.max(maxLoad, s.gForce)
        if (s.laps === 1) {
          advanceTime(8200, false)
          return { speed, height, phases, maxLoad, rolls, repeat: coaster.state.eclipse }
        }
      }
    })
    console.log('Eclipse', circuit)
    assert.ok(circuit && circuit.speed >= 307 && circuit.height >= 348 && circuit.maxLoad < 5.2)
    assert.equal(circuit.rolls, 4)
    assert.deepEqual(circuit.phases, [
      'reverse',
      'hang',
      'boost',
      'ascent',
      'spiral',
      'corona',
      'roll',
      'stall',
      'roll',
    ])
    assert.equal(circuit.repeat, 'reverse')
    await page.click('#tMenu')
    await choose('Stratos')
    await page.click('#tSkip')
    assert.equal((await state()).heightFt, 5280)
    const mile = await phase('edge', 0, 'stratos')
    assert.ok(mile.hanging && mile.kmh === 0 && mile.forward[1] < -0.99)
    await page.keyboard.press('Space')
    assert.equal((await advance(5000)).stratos, 'edge')
    await page.keyboard.press('Space')
    assert.ok((await phase('skim', 0, 'stratos')).kmh > 500)
    await shot('stratosSkim')
    const stratos = await page.evaluate(() => {
      coaster.select(22)
      const inverted = []
      let height = 0,
        speed = 0,
        load = 0
      for (let j = 0; j < 2250; j++) {
        advanceTime(100, false)
        const s = coaster.state
        height = Math.max(height, s.heightFt)
        speed = Math.max(speed, s.kmh)
        load = Math.max(load, s.gForce)
        if (s.up[1] < -0.95 && inverted.at(-1) !== s.stratos) inverted.push(s.stratos)
        if (s.laps === 1) return { height, speed, load, inverted }
      }
    })
    console.log('Stratos', stratos)
    assert.equal(stratos.height, 5280)
    assert.ok(stratos.speed >= 520 && stratos.load < 5.7)
    assert.deepEqual(stratos.inverted, ['loop 1', 'loop 2', 'roll'])
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})().catch((err) => {
  console.error(err)
  process.exitCode = 1
})

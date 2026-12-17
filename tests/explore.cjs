const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = new URL(process.argv[2] || 'http://127.0.0.1:8179/')
url.searchParams.set('ride', 'explore')
const run = process.argv[3] || 'all'
const errors = []
function watch(page) {
  page.on('pageerror', (e) => errors.push(e.stack))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
}
async function visit(browser, mode) {
  const mobile = mode === 'touch',
    xr = mode === 'xr' || mode === 'hands'
  const p = await browser.newPage({
    viewport: mobile ? { width: 390, height: 844 } : { width: 1120, height: 630 },
    hasTouch: mobile,
    isMobile: mobile,
  })
  watch(p)
  if (xr)
    await p.addInitScript({
      content:
        fs.readFileSync('node_modules/iwer/build/iwer.js', 'utf8') +
        '\nwindow.device=new IWER.XRDevice(IWER.metaQuest3);device.installRuntime({forceInstall:true});',
    })
  if (!xr) await p.addInitScript(() => localStorage.setItem('coasterland.fright', 'off'))
  await p.goto(url.href, { waitUntil: 'networkidle' })
  const state = () => p.evaluate(() => coaster.state)
  const shot = async (name) => {
    await p.screenshot({ path: 'output/explore' + name + '.jpg', quality: 91 })
    const s = await state()
    console.log(name, s.name, s.position, s.walk?.popped, s.walk?.near, s.draws)
  }
  const advance = (ms) => p.evaluate((ms) => advanceTime(ms), ms)
  const move = (key, ms) =>
    p.evaluate(
      ([key, ms]) => {
        coaster.keys.ShiftLeft = true
        coaster.keys[key] = true
        advanceTime(ms)
        coaster.keys[key] = false
        coaster.keys.ShiftLeft = false
        advanceTime(80)
      },
      [key, ms],
    )
  // Convert from measured world position to screen pixels, using the
  // actual camera projection at a stop with level pitch.
  async function target(id) {
    const s = await state(),
      [x, y, z] = s.walk.balloons.find((b) => b.id === id).at
    const [a, b, c] = s.position,
      q = s.walk.yaw
    const right = (x - a) * Math.cos(q) - (z - c) * Math.sin(q)
    const depth = -(x - a) * Math.sin(q) - (z - c) * Math.cos(q)
    const { width, height } = p.viewportSize()
    const f = height / (2 * Math.tan((39 * Math.PI) / 180))
    return [width / 2 + (right * f) / depth, height / 2 - ((y - b) * f) / depth, right, y - b, depth]
  }
  await p.click(xr ? '#vr' : '#ride')
  if (xr) {
    await p.waitForFunction(() => coaster.state.inXR && coaster.state.vr.hands.length === 2)
    const press = async (key) => {
      for (const val of [1, 0]) {
        await p.evaluate(([key, val]) => device.controllers.right.updateButtonValue(key, val), [key, val])
        await p.waitForTimeout(520)
      }
    }
    const choose = async (id) => {
      await p.evaluate((id) => {
        const {
          at: [x, y],
        } = coaster.state.vr.menu.buttons.find((b) => b.id === id)
        const hand = device.controllers.right
        hand.quaternion.set(0, 0, 0, 1)
        hand.position.set(x + device.position.x, y + device.position.y, device.position.z - 0.26)
      }, id)
      await p.waitForFunction((id) => coaster.state.vr.menu?.hover.includes(id), id, { timeout: 8500 })
      await press('trigger')
    }
    await advance(600)
    if (mode === 'hands') {
      const pose = async (x, y, z, side = 'right') => {
        await p.evaluate(
          ([x, y, z, side]) => {
            const c = device.controllers[side]
            c.quaternion.set(0, 0, 0, 1)
            c.position.set(x, device.position.y + y, z)
          },
          [x, y, z, side],
        )
        await p.waitForTimeout(490)
      }
      for (const x of [0.14, 0.44, 0.13, 0.46]) await pose(x, 0.01, -0.39)
      await shot('WelcomeXR')
      assert.ok((await state()).crowd.replies > 0)
      await press('squeeze')
      await shot('MapXR')
      await choose('stop6')
      await pose(0.066, -0.26, -0.49)
      await press('trigger')
      assert.ok((await state()).walk.activities[0].armed)
      await shot('MalletXR')
      await p.evaluate(() => {
        const h = device.controllers.right
        h.position.set(0.066, device.position.y - 0.36, -0.49)
        h.quaternion.set(-Math.sin(0.34), 0, 0, Math.cos(0.34))
      })
      await p.waitForTimeout(780)
      await advance(620)
      const score = (await state()).walk.activities[0]
      console.log('Mallet hit', score)
      assert.ok(score.physical && score.score >= 90)
      await press('squeeze')
      await choose('stop7')
      await pose(-0.265, -0.3, -0.22, 'left')
      await pose(0.265, -0.3, -0.22)
      const notes = (await state()).walk.activities[1].notes
      await pose(-0.265, -0.3, -0.58, 'left')
      await pose(0.265, -0.3, -0.58)
      await shot('ChimesXR')
      assert.ok((await state()).walk.activities[1].notes >= notes + 2)
      await press('squeeze')
      await choose('stop8')
      await advance(560)
      // Looking down +Z, the low-X ring is on the right.
      for (const [i, a] of [-0.4, 0, 0.4].entries()) {
        await p.evaluate((a) => {
          const c = device.controllers.right
          c.position.set(0, device.position.y, -0.48)
          c.quaternion.set(0, Math.sin(a / 2), 0, Math.cos(a / 2))
        }, a)
        await p.waitForFunction((i) => coaster.state.walk.aiming.includes(i + 20), i, { timeout: 7000 })
        await press('trigger')
        await advance(1050)
        assert.ok((await state()).walk.activities[2].hit[i])
      }
      await advance(1100)
      assert.ok((await state()).walk.activities[2].show)
      await shot('FountainXR')
      await press('squeeze')
      await choose('exit')
    } else {
      const [, , x, y, depth] = await target(0)
      await p.evaluate(
        ([x, y, d]) => {
          const c = device.controllers.right
          c.position.set(0, device.position.y, -0.25)
          const w = Math.hypot(x, y, d) + d,
            n = Math.hypot(x, y, w)
          c.quaternion.set(y / n, -x / n, 0, w / n)
        },
        [x, y, depth - 0.25],
      )
      await p.waitForFunction(() => coaster.state.walk.aiming.includes(0), null, { timeout: 7500 })
      await shot('AimXR')
      await press('trigger')
      assert.equal((await state()).walk.popped, 1)
      await press('squeeze')
      assert.equal((await state()).vr.menu.page, 'Explore')
      await shot('GuideXR')
      await choose('stop5')
      await advance(650)
      assert.equal((await state()).position[2], 104)
      await p.evaluate(() => {
        const c = device.controllers.right
        c.position.set(0.22, device.position.y - 0.32, -0.35)
        c.updateAxes('thumbstick', 0, -1)
      })
      await p.waitForFunction(() => coaster.state.vr.hop?.valid, null, { timeout: 7000 })
      const landing = (await state()).vr.hop.target
      await p.evaluate(() => device.controllers.right.updateAxes('thumbstick', 0, 0))
      await p.waitForFunction(() => !coaster.state.vr.hop)
      const landed = await state()
      assert.ok(Math.abs(landed.position[2] - landing[2]) < 0.02)
      assert.equal(landed.walk.near, 'Free Fall')
      await advance(660)
      await shot('GateXR')
      await press('trigger')
      assert.equal((await state()).name, 'Free Fall')
      await press('squeeze')
      await choose('tab3')
      await advance(650)
      assert.deepEqual((await state()).position, landed.position)
      assert.equal((await state()).walk.popped, 1)
      await shot('BackXR')
      await press('squeeze')
      await choose('stop1')
      await p.evaluate(() => device.controllers.right.position.set(0.21, device.position.y - 0.32, -0.55))
      await advance(500)
      await move('KeyW', 7200)
      await move('KeyA', 920)
      assert.equal((await state()).walk.near, 'Popcorn')
      await press('trigger')
      assert.equal((await state()).walk.holding, 'Popcorn')
      await shot('SnackXR')
      await press('trigger')
      assert.equal((await state()).walk.portions, 2)
      await press('squeeze')
      await choose('exit')
      await p.waitForFunction(() => !coaster.state.inXR)
    }
  } else if (mode === 'stroll') {
    await advance(560)
    await p.evaluate(() => {
      coaster.keys.KeyW = true
      advanceTime(620)
      coaster.keys.KeyW = false
      advanceTime(180)
    })
    const before = await state()
    assert.ok(before.position[2] > -61.1 && before.position[2] < -60.8)
    assert.equal(before.walk.surface, 'paving')
    assert.ok(before.walk.steps > 0)
    await move('KeyD', 1080)
    assert.equal((await state()).walk.near, 'Bench')
    await p.keyboard.press('e')
    await advance(520)
    const sitting = await state()
    assert.ok(sitting.walk.seated)
    assert.equal(sitting.position[1], 1.24)
    await shot('Bench')
    await p.keyboard.press('e')
    await advance(490)
    assert.ok(!(await state()).walk.seated)
    const travel = async (i) => {
      await p.keyboard.press('t')
      await p.click('[data-stop="' + i + '"]')
      await p.waitForFunction(() => coaster.state.mode === 'playing')
      await advance(550)
    }
    await travel(6)
    await p.keyboard.press('e')
    await p.evaluate(() => {
      for (let i = 0; i < 50 && coaster.state.walk.activities[0].charge < 0.95; i++) advanceTime(45, false)
      document.querySelector('#hint').click()
      advanceTime(650)
    })
    await shot('Strength')
    assert.ok((await state()).walk.activities[0].score >= 90)
    await travel(7)
    await p.keyboard.press('e')
    await advance(3100)
    const tune = (await state()).walk.activities[1].pattern
    assert.equal(tune.length, 3)
    for (const note of tune) {
      await p.keyboard.press(String(note + 1))
      await advance(260)
    }
    assert.equal((await state()).walk.activities[1].wins, 1)
    await shot('Echo')
    await travel(8)
    for (const x of [412, 560, 708]) {
      await p.mouse.click(x, 361)
      await advance(1100)
    }
    await advance(960)
    await shot('Show')
    assert.ok((await state()).walk.activities[2].show)
    await advance(7100)
    assert.ok(!(await state()).walk.activities[2].show)
  } else if (mobile) {
    await advance(350)
    await shot('Touch')
    const [x, y] = await target(1)
    await p.touchscreen.tap(x, y)
    assert.equal((await state()).walk.popped, 1)
    const b = await p.locator('#walkStick').boundingBox()
    const cdp = await p.context().newCDPSession(p)
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
    const stick = { id: 1, x: b.x + b.width * 0.5, y: b.y + b.height * 0.12 }
    await touch('touchStart', stick)
    await advance(400)
    await touch('touchStart', stick, { id: 2, x: 241, y: 333 })
    await touch('touchMove', stick, { id: 2, x: 303, y: 316 })
    await advance(410)
    await touch('touchEnd')
    await advance(200)
    const s = await state()
    assert.ok(s.position[2] > -60)
    assert.ok(s.walk.yaw < 3)
    assert.equal(s.kmh, 0)
    await p.tap('#openGuide')
    await p.waitForLoadState('networkidle')
    await shot('GuideTouch')
    await p.tap('[data-stop="2"]')
    await advance(530)
    await p.waitForFunction(() => coaster.state.walk.near === 'Carousel')
    await p.tap('#hint')
    assert.equal((await state()).name, 'Carousel')
    await p.tap('#returnWalk')
    await advance(520)
    await shot('ReturnTouch')
    assert.deepEqual((await state()).position, [41, 1.7, 101])
  } else {
    await advance(350)
    const names = ['Midway', 'Inferno', 'Carousel', 'Sky Wheel', 'Sky Swing', 'Free Fall']
    for (let i = 0; i < 6; i++) {
      await p.keyboard.press('t')
      await p.waitForSelector('#guide[open]')
      if (!i) await shot('Guide')
      assert.equal((await state()).mode, 'paused')
      await p.click('[data-stop="' + i + '"]')
      await p.waitForFunction(() => coaster.state.mode === 'playing')
      await advance(710)
      await shot('Stop' + i)
      for (let j = 0; j < 3; j++) {
        const id = i * 3 + j,
          [x, y] = await target(id)
        await p.mouse.click(x, y)
        assert.equal((await state()).walk.popped, id + 1, 'balloon ' + id)
      }
      await advance(250)
      if (!i) await shot('Pop')
      if (i === 5) await shot('Win')
      if (i === 0) {
        await move('KeyW', 2300)
        await move('KeyD', 910)
      } else if (i !== 2) await move('KeyW', 1290)
      const before = await state()
      assert.ok(before.walk.near)
      if (i) assert.equal(before.walk.near, names[i])
      await p.keyboard.press('e')
      const ride = await state()
      assert.equal(ride.name, before.walk.near)
      assert.ok(ride.returnToPark)
      if (i === 3) await shot('Ride')
      await p.click('#returnWalk')
      await advance(640)
      assert.deepEqual((await state()).position, before.position)
      assert.equal((await state()).walk.yaw, before.walk.yaw)
      if (i === 1) {
        for (const [snack, direction, ms] of [
          ['Gelato', 'KeyD', 1770],
          ['Popcorn', 'KeyA', 4170],
          ['Lemonade', 'KeyD', 10280],
        ]) {
          await move('KeyW', ms)
          await move(direction, 925)
          assert.equal((await state()).walk.near, snack)
          await p.keyboard.press('e')
          await advance(480)
          assert.equal((await state()).walk.holding, snack)
          await shot(snack)
          await move(direction === 'KeyA' ? 'KeyD' : 'KeyA', 925)
          for (let n = 2; n >= 0; n--) {
            await p.keyboard.press('e')
            assert.equal((await state()).walk.portions, n)
          }
        }
        await shot('Lanterns')
      }
    }
    await p.reload({ waitUntil: 'networkidle' })
    await p.click('#ride')
    await advance(360)
    assert.equal((await state()).walk.popped, 18)
    assert.equal((await state()).walk.wins, 1)
    await p.click('#openGuide')
    await p.click('#replayBalloons')
    await p.keyboard.press('Escape')
    await advance(200)
    assert.equal((await state()).walk.popped, 0)
    assert.equal((await state()).walk.wins, 1)
  }
  await p.close()
  assert.deepEqual(errors, [])
}
;(async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    for (const mode of run === 'all' ? ['desktop', 'touch', 'xr', 'stroll', 'hands'] : [run])
      await visit(browser, mode)
  } finally {
    if (errors.length) console.error(errors.slice(0, 8))
    await browser.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

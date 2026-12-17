const { chromium } = require('playwright')
const assert = require('node:assert/strict')
const fs = require('node:fs')
const url = new URL(process.argv[2] || 'http://127.0.0.1:8179/')
url.searchParams.set('ride', 'explore')
const modes = process.argv[3] ? [process.argv[3]] : ['desktop', 'touch', 'xr']
async function run(b, mode) {
  const xr = mode === 'xr',
    touch = mode === 'touch'
  const p = await b.newPage({
    viewport: touch ? { width: 390, height: 844 } : { width: 1000, height: 624 },
    isMobile: touch,
    hasTouch: touch,
  })
  const errors = []
  p.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  p.on('pageerror', (e) => errors.push(e.stack))
  p.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  const shot = async (n) => p.screenshot({ path: 'output/star-' + mode + n + '.jpg', quality: 92 })
  const state = () => p.evaluate(() => coaster.state.walk.arcade)
  const wait = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 15000 })
  const step = (ms) => p.evaluate((ms) => advanceTime(ms), ms)
  try {
    if (xr)
      await p.addInitScript({
        content:
          fs.readFileSync('node_modules/iwer/build/iwer.js', 'utf8') +
          ';window.device=new IWER.XRDevice(IWER.metaQuest3);device.installRuntime({forceInstall:true});',
      })
    if (!xr) await p.addInitScript(() => localStorage.setItem('coasterland.fright', 'off'))
    await p.goto(url.href, { waitUntil: 'networkidle' })
    await p.click(xr ? '#vr' : '#ride')
    if (xr) {
      await wait(() => coaster.state.inXR && coaster.state.vr.hands.length === 2)
      async function buttons(sides, down, id = 'trigger') {
        await p.evaluate(
          ([sides, down, id]) => {
            for (const s of sides) device.controllers[s].updateButtonValue(id, down)
          },
          [sides, down, id],
        )
        await p.waitForTimeout(540)
      }
      const right = ['right'],
        both = ['right', 'left']
      await buttons(right, 1, 'squeeze')
      await wait(() => coaster.state.vr.menu?.buttons.some((b) => b.id === 'stop9'))
      await buttons(right, 0, 'squeeze')
      await p.evaluate(() => {
        const {
          at: [x, y],
        } = coaster.state.vr.menu.buttons.find((b) => b.id === 'stop9')
        const c = device.controllers.right
        c.quaternion.set(0, 0, 0, 1)
        c.position.set(x + device.position.x, y + device.position.y, device.position.z - 0.26)
      })
      await wait(() => coaster.state.vr.menu?.hover.includes('stop9'))
      await shot('Guide')
      await buttons(right, 1)
      await wait(() => coaster.state.walk.near === 'Star Arcade')
      await buttons(right, 0)
      await step(1100)
      async function pose(poses) {
        await p.evaluate((poses) => {
          for (const [s, x, y, z, angle = 0] of poses) {
            const c = device.controllers[s]
            c.position.set(x, device.position.y + y, z)
            c.quaternion.set(Math.sin(angle / 2), 0, 0, Math.cos(angle / 2))
          }
        }, poses)
        await p.waitForTimeout(520)
      }
      await pose([
        ['left', -0.39, -0.47, -0.47],
        ['right', 0.43, -0.42, -0.47],
      ])
      await wait(() => ['ball', 'beach'].every((id) => coaster.state.walk.aiming.includes(id)))
      await shot('Stand')
      await buttons(both, 1)
      await wait(() => coaster.state.walk.arcade.toys.filter((o) => o.hand).length === 2)
      await pose([
        ['left', -0.24, -0.14, -0.44],
        ['right', 0.26, -0.18, -0.49],
      ])
      await shot('Two')
      const [a, c] = (await state()).toys
      assert.equal(a.hand, 'left')
      assert.equal(c.hand, 'right')
      assert.ok(a.at[1] > 1.3)
      await pose([['left', 0, -0.21, -0.31, 0.29]])
      await step(580)
      await wait(() => coaster.state.walk.aiming.includes('assist0'))
      await buttons(['left'], 0)
      await step(1350)
      assert.ok((await state()).baskets > 0, 'Aimed shot')
      assert.equal((await state()).toys[1].hand, 'right')
      await buttons(right, 0)
      await pose([
        ['left', -1.56, -0.39, -0.31],
        ['right', 1.56, -0.38, -0.31],
      ])
      await wait(() => ['wand', 'fan'].every((id) => coaster.state.walk.aiming.includes(id)))
      await buttons(both, 1)
      await wait(() => coaster.state.walk.arcade.toys.filter((o) => o.hand).length === 2)
      for (const x of [0.44, 0.24, 0.41, 0.19, 0.32])
        await pose([
          ['left', -x, -0.36, -0.44],
          ['right', x, -0.36, -0.44],
        ])
      await step(170)
      const after = await state()
      assert.ok(after.bubbles > 0 && after.whirls > 0, 'Hand motion activates both toys')
      await shot('Bubble')
      await buttons(both, 0)
      // Take a bear by touching it directly. Shake it and transfer it at
      // arm's length without releasing the first trigger.
      await pose([
        ['left', -0.956, -0.44, -0.86],
        ['right', 0.7, -0.26, -0.31],
      ])
      await wait(() => coaster.state.walk.aiming.includes('bear'))
      await buttons(['left'], 1)
      await wait(() => coaster.state.walk.arcade.toys[3].hand === 'left')
      await pose([['left', -0.09, -0.24, -0.33]])
      for (const y of [-0.44, -0.23, -0.46]) await pose([['left', -0.09, y, -0.33]])
      await wait(() => coaster.state.walk.arcade.squeaks > 0)
      await pose([['right', 0.045, -0.45, -0.51]])
      await wait(() => coaster.state.walk.aiming.includes('bear'))
      await buttons(right, 1)
      await wait(() => coaster.state.walk.arcade.toys[3].hand === 'right')
      await buttons(['left'], 0)
      await shot('Handoff')
      await buttons(right, 1, 'squeeze')
      await wait(() => coaster.state.vr.menu)
      assert.equal((await state()).toys.filter((o) => o.hand).length, 0)
      console.log('XR', after.bubbles, 'bubbles', after.whirls, 'spins', after.baskets, 'baskets')
    } else {
      if (url.searchParams.get('stop') !== 'arcade') {
        await p.click('#openGuide')
        await shot('Guide')
        await p.click('[data-stop="9"]')
      }
      await wait(() => coaster.state.mode === 'playing')
      await step(1250)
      await shot('Stand')
      const data = await p.evaluate(() => {
        const {
          position: [x, y, z],
          walk: { arcade },
        } = coaster.state
        function xy([a, b, c]) {
          const f = innerHeight / (2 * Math.tan((Math.PI * 39) / 180))
          return [innerWidth / 2 + (f * (c - z)) / (a - x), innerHeight / 2 - (f * (b - y)) / (a - x)]
        }
        return {
          toys: arcade.toys.map((o) => xy(o.at)),
          recall: xy(arcade.recall),
          rim: xy(arcade.rim),
          stars: arcade.targets.map((o) => xy(o.at)),
        }
      })
      const drag = async (i, target) => {
        const [x, y] = data.toys[i]
        if (touch) {
          const client = await p.context().newCDPSession(p)
          async function finger(type, touchPoints) {
            await client.send('Input.dispatchTouchEvent', { type, touchPoints })
          }
          await finger('touchStart', [{ x, y }])
          assert.equal((await state()).toys[i].hand, 'pointer')
          await finger('touchMove', [{ x: target[0], y: target[1] }])
          await finger('touchEnd', [])
          await client.detach()
        } else {
          await p.mouse.move(x, y)
          await p.mouse.down()
          assert.equal((await state()).toys[i].hand, 'pointer')
          await p.mouse.move(...target)
          await p.mouse.up()
        }
        await step(1300)
      }
      await drag(0, data.rim)
      assert.equal((await state()).baskets, 1, 'A basket from the guide landing')
      if (!touch) {
        for (const [i, n] of [3, 1, 2].entries()) await drag(n, data.stars[i])
        assert.ok((await state()).score >= 10, 'All three stars')
        await p.mouse.click(...data.recall)
        assert.equal((await state()).toys.filter((o) => o.loose).length, 0)
        assert.equal(
          await p.evaluate(() => Number(localStorage.getItem('coasterland.arcade'))),
          (await state()).best,
        )
        await testWristThrow(p)
      }
      console.log(mode, (await state()).score, 'points')
      await shot('Score')
    }
    assert.deepEqual(errors, [])
  } catch (e) {
    console.log(
      mode,
      errors.slice(0, 2),
      await p.evaluate(() => {
        const s = window.coaster?.state
        return [s?.position, s?.walk?.aiming, s?.walk?.arcade]
      }),
    )
    await shot('Failure')
    throw e
  } finally {
    await p.close()
  }
}
// Drive the same physics at headset cadence independently of software rendering.
async function testWristThrow(p) {
  const state = await p.evaluate(async () => {
    const T = await import('./assets/three.module.min.js')
    const { playground } = await import('./playground.js')
    const { stop } = await import('./toy-stand.js')
    const snd = []
    const noop = () => {}
    const arcade = playground(new T.Scene(), (id) => snd.push(id), noop, noop, noop)
    arcade.enable(true)
    function hand(side) {
      const c = new T.Group()
      c.rotation.y = -Math.PI / 2
      return { c, grip: c, side }
    }
    const h = hand('left'),
      hand2 = hand('right')
    const ray = new T.Ray(h.c.position, new T.Vector3(1, 0, 0))
    let t = 0
    function step(n = 1) {
      for (let j = 0; j < n; j++) arcade.tick(stop, (t += 1 / 90), 1 / 90, [h, hand2])
    }
    const pos = (x, y, d) => h.c.position.set(stop.x + d, y, stop.z + x)
    pos(-0.391, 1.12, 0.3)
    arcade.press(h, ray)
    for (let k = 1; k <= 10; k++) {
      pos(-0.391, 1.12 + 0.017 * k, 0.3 + 0.023 * k)
      step()
    }
    arcade.release(h, ray)
    step(18)
    const flying = arcade.state().toys[0]
    step(160)
    const loose = arcade.state().toys[0]
    const regrab =
      arcade.press(
        h,
        new T.Ray(new T.Vector3(...loose.at).add(new T.Vector3(-0.6, 0, 0)), new T.Vector3(1, 0, 0)),
      ) && arcade.state().toys[0].hand
    arcade.reset()
    pos(-1.56, 1.13, 0.32)
    arcade.press(h, ray)
    hand2.c.position.set(stop.x + 0.32 + 0.062 - 0.095, 1.385, stop.z - 0.36)
    for (let k = 1; k <= 36; k++) {
      pos(-1.56 + (1.2 * k) / 36, 1.13, 0.32)
      step()
    }
    const { bubbles, popped } = arcade.state()
    return { flying, loose, regrab, bubbles, popped, snd }
  })
  console.log('90Hz wrist throw, regrab and bubble pops', state.regrab, state.popped)
  assert(state.flying.loose && state.flying.at[1] > 1.42 && state.flying.at[0] > 47.25)
  assert(state.snd.includes('bounce'))
  assert.equal(state.regrab, 'left')
  assert(state.popped > 0)
}
;(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  try {
    for (const m of modes) await run(b, m)
  } finally {
    await b.close()
  }
})().catch((e) => {
  console.error(e)
  process.exitCode = 1
})

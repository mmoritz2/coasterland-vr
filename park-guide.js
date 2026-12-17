const $ = (id) => document.getElementById(id)

// Rotate the paths around a fixed forward marker. Keep distant stops
// visible on the rim, so the guide is useful even off the main midway.
function drawPocket(ctx, paths, stops, pos, yaw) {
  ctx.save()
  ctx.translate(104, 104)
  ctx.clearRect(-104, -104, 208, 208)
  function circle(x, z, r, fill) {
    ctx.beginPath()
    ctx.arc(x, z, r, 0, Math.PI * 2)
    ctx.fillStyle = fill
    ctx.fill()
  }
  circle(0, 0, 104, '#ffffff88')
  circle(0, 0, 100, '#0f2530')
  ctx.clip()
  const scale = 1.42
  ctx.save()
  ctx.scale(scale, scale)
  ctx.rotate(yaw)
  ctx.translate(-pos.x, -pos.z)
  ctx.lineCap = 'round'
  for (const [x1, z1, x2, z2, width] of paths) {
    ctx.beginPath()
    ctx.moveTo(x1, z1)
    ctx.lineTo(x2, z2)
    ctx.strokeStyle = '#526776'
    ctx.lineWidth = width
    ctx.stroke()
  }
  circle(55, 110, 30, '#526776')
  circle(71, 110, 5.88, '#32acd0')
  for (const s of stops) {
    const shrink = Math.min(1, 61 / Math.max(1, s.distance))
    const x = pos.x + shrink * (s.x - pos.x),
      z = pos.z + shrink * (s.z - pos.z)
    circle(x, z, 7, '#061824')
    circle(x, z, 5, s.popped === 3 ? '#61f9c0' : s.color)
    if (s.popped === 3) circle(x, z, 2.4, '#0f2530')
  }
  ctx.restore()
  ctx.beginPath()
  ctx.moveTo(0, -55)
  ctx.lineTo(32, -24)
  ctx.lineTo(0, 0)
  ctx.lineTo(-32, -24)
  ctx.closePath()
  ctx.fillStyle = '#a2faff35'
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(0, -18)
  ctx.lineTo(13, 13)
  ctx.lineTo(0, 8)
  ctx.lineTo(-13, 13)
  ctx.closePath()
  ctx.strokeStyle = '#071527'
  ctx.lineWidth = 4
  ctx.stroke()
  ctx.fillStyle = '#fff'
  ctx.fill()
  ctx.restore()
}

export function parkGuide(rally, paths, pos, travel, pause) {
  const stick = $('walkStick'),
    nub = stick.firstElementChild,
    dialog = $('guide')
  const ctx = $('pocket').getContext('2d')
  const touch = matchMedia('(any-pointer: coarse)')
  const pictures = []
  const axis = { r: 0, f: 0 }
  let id = null,
    until = 0,
    previous = '',
    wasPaused = false
  function release() {
    axis.f = axis.r = 0
    id = null
    nub.style.transform = ''
  }
  function move(e) {
    if (e.pointerId !== id) return
    const b = stick.getBoundingClientRect(),
      r = b.width * 0.34
    const dx = e.clientX - b.x - b.width / 2,
      dy = e.clientY - b.y - b.height / 2
    const norm = Math.max(r, Math.hypot(dx, dy))
    axis.r = dx / norm
    axis.f = -dy / norm
    nub.style.transform = 'translate(' + axis.r * r + 'px,' + -axis.f * r + 'px)'
  }
  stick.onpointerdown = (e) => {
    if (id != null) return
    id = e.pointerId
    stick.setPointerCapture(id)
    move(e)
  }
  stick.onpointermove = move
  stick.onlostpointercapture =
    stick.onpointercancel =
    stick.onpointerup =
      (e) => {
        if (e.pointerId === id) release()
      }
  function fill() {
    const list = $('stops')
    list.replaceChildren()
    rally.guide(pos).forEach(({ color, popped, name, distance, activity }, i) => {
      const card = document.createElement('button')
      card.style.backgroundImage =
        'linear-gradient(0deg,#07131ff7 6%,#04132696 46%,transparent 92%),url("' + pictures[i].src + '")'
      card.style.setProperty('--pin', color)
      card.dataset.stop = i
      card.innerHTML =
        '<span>' +
        name +
        '</span><small>' +
        (distance < 3 ? 'Here' : distance + ' m') +
        '</small><b>' +
        (activity || (popped === 3 ? '✓ ' : '') + popped + ' / 3') +
        '</b>'
      card.onclick = () => {
        dialog.close()
        travel(i)
      }
      list.appendChild(card)
    })
    $('rallyTotal').textContent = 'Balloon Rally   •   ' + rally.score + ' / 18'
    $('replayBalloons').hidden = rally.score !== 18
  }
  $('replayBalloons').onclick = () => {
    rally.replay()
    fill()
  }
  dialog.onclose = () => pause(wasPaused)
  function open(paused) {
    wasPaused = paused
    release()
    pause(true)
    fill()
    dialog.showModal()
  }
  return {
    open,
    axis,
    release,
    enable(active) {
      if (active && !pictures.length) {
        for (const s of rally.guide(pos)) {
          const photo = new Image()
          photo.src = 'assets/' + s.art + (s.activity ? '.jpg' : '.webp')
          pictures.push(photo)
        }
      }
      release()
      until = 0
      $('walkNotice').hidden = true
      $('walkTools').hidden = !active
      $('hud').classList.toggle('walking', active)
    },
    notify(message, t) {
      $('walkNotice').textContent = message
      $('walkNotice').hidden = false
      until = t + 2.7
    },
    update(t, yaw, near, paused) {
      const hint = $('hint')
      const text = near
        ? (touch.matches ? '' : 'E  ·  ') + near
        : touch.matches
          ? 'Slide to walk · Drag to look · Tap balloons'
          : 'WASD to walk  ·  Drag to look  ·  Click balloons'
      if (hint.textContent !== text) hint.textContent = text
      hint.hidden = paused
      hint.disabled = !near
      hint.classList.toggle('near', !!near)
      $('walkNotice').hidden = paused || t >= until
      const signature = [pos.x.toFixed(1), pos.z.toFixed(1), yaw.toFixed(2), rally.score].join('/')
      if (previous === signature) return
      previous = signature
      drawPocket(ctx, paths, rally.guide(pos), pos, yaw)
      $('balloonCount').textContent = rally.score === 18 ? '★ Rally won' : rally.score + ' / 18 balloons'
    },
  }
}

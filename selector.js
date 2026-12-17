import { stormCards } from './storm-motion.js?v=dread'
import { shieldRecord, strikes } from './storm-shield.js'
import { record } from './midway.js?v=skyfire'
const $ = (id) => document.getElementById(id)
const paths = {
  full: 'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
  settings:
    'M10 2h4l.6 2.5 2.1.9 2.3-1.2 2.8 3-1.3 2.2.8 2.1 1.2.4v2.2l-2.2.8-1 2.1.9 2.2-2.7 2.3-2.1-1.2-2 .6-.6 1.5H10l-.6-2.1-2.1-.8-2.2 1.1-2.6-2.8 1.1-2.3-.8-2.1L1 13V10l2.3-.7.9-2-1.1-2.1 2.7-2.2 2.1 1.3L10 3.6z M15.7 12a3.7 3.7 0 1 0-7.4 0 3.7 3.7 0 0 0 7.4 0',
  sound: 'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8m3-11q7 7 0 14',
  mute: 'M3 9v6h4l5 4V5L7 9zM16 9l6 6m0-6-6 6',
  vr: 'M5 5h14q3 0 3 4v7q0 3-3 3h-2q-1.5 0-3-2.5t-4 0T7 19H5q-3 0-3-3V9q0-4 3-4ZM7 11v1m10-1v1',
  play: 'M6 4L20 12 6 20Z',
  pause: 'M8 5v14m8-14v14',
  left: 'M15 5l-7 7 7 7',
  right: 'M9 5l7 7-7 7',
  close: 'M5 5l14 14M19 5 5 19',
  speed: 'M3 18a10 10 0 1 1 18 0M12 15l5-6M5 12h1M8 8l.6.6M12 6v1M18 14h1',
  track:
    'M6 5H4a2 2 0 0 0-2 2v1a3 3 0 0 0 3 3h14a3 3 0 0 1 3 3v2a3 3 0 0 1-3 3H8M6 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  height: 'M2 19h20L14 5 9 13l-2-3zM11 10l3 2 2-2',
  loop: 'M2 19c13 0 16-6 16-10a6 6 0 0 0-12 0c0 4 3 10 16 10',
  comfort: 'M2 12Q12-4 22 12 12 28 2 12ZM15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
}
export function icon(key) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${paths[key]}" ${key === 'play' ? 'fill="currentColor"' : ''}/></svg>`
}
const data = [
  ['Hyper coaster', 'Extreme', 5, 'gold'],
  ['Steel coaster', 'Thrilling', 3, 'day'],
  ['Multi-inversion', 'Extreme', 5, 'night'],
  ['Launch coaster', 'Intense', 4, 'gold'],
  ['Lake coaster', 'Mild', 2, 'day'],
  ['Ferris wheel', 'Gentle', 1, 'gold'],
  ['Carousel', 'Gentle', 1, 'day'],
  ['Double drop', 'Extreme', 5, 'gold'],
  ['Chair swing', 'Mild', 2, 'day'],
  ['Free roam', 'On foot', 1, 'day'],
  ['Ring Toss', 'Precision', 3, 'gold'],
  ['Can Smash', 'Power', 2, 'day'],
  ['Hoop Shot', 'Timing', 4, 'gold'],
  ['Duck Pond', 'Timing', 2, 'day'],
  ['Dive & stall', 'Extreme', 5, 'gold'],
  ['Backward launch', 'Extreme', 5, 'gold'],
  ['Bungee launch', 'Extreme', 5, 'gold'],
  ['Giant pendulum', 'Extreme', 5, 'gold'],
  ['Launch pod', 'Extreme', 5, 'day'],
  ['Zero-G rolls', 'Extreme', 5, 'gold'],
  ['Airtime coaster', 'Intense', 4, 'day'],
  ['Swing launch', 'Extreme', 5, 'gold'],
  ['Mile-high dive', 'Extreme', 5, 'gold'],
  ['Volcano race', 'Extreme', 5, 'gold'],
  ['Glider race', 'Intense', 4, 'gold'],
  ['Rhythm coaster', 'Extreme', 5, 'night'],
  ...stormCards.map((c) => [c.mode, 'Extreme', 5, c.theme]),
]
export const coasterOrder = [0, 30, 26, 27, 25, 23, 22, 21, 19, 20, 14, 15, 1, 2, 3, 4]
export const parkOrder = [24, 28, 29, 7, 16, 17, 18, 5, 6, 8]
const story = [
  'Race through the pines and dive under the track.',
  'Climb above the treetops, then turn the sky upside down.',
  'Five inversions. Watch for the double corkscrew.',
  'Launch into a top hat and roll out over the valley.',
  'Skim the lake on sweeping, low turns.',
  'Catch the fireworks from a gondola above the park.',
  'Pick out the lights of the midway as you circle the fountain.',
  'The first drop is a trick. Hold on for the second.',
  'Swing out over the park with your feet in the air.',
  'Pop 18 star balloons across six stops and find the golden tickets.',
  'Land a ring on a gold bottle for triple points.',
  'Knock all twelve cans off the shelves.',
  'Lead the moving hoop. Sink three baskets to win.',
  'Scoop a crowned duck for triple points.',
  'Hang over the edge. Plunge through ten glowing gates.',
  'Launch backwards over the lake into a blind turn.',
  'Catapult into the sky and tumble back to earth.',
  'Swing 130 degrees each way on a spinning platform.',
  'Watch the cabin go weightless on three launches.',
  'Chase two zero-gravity rolls over the park.',
  'Float over four long hills without going upside down.',
  'Launch backwards, stall, then race through four inversions.',
  'Hang a mile above the sea. Dive through the clouds.',
  'Hit the gold gates to outrun the blue train.',
  'Bank through eighteen rings and beat the other glider.',
  'Drum to Neon Tide as the track rolls through the city.',
  'Choose your dive. Left for the furnace, right for the roll.',
  'Alternate left and right eight times to charge the launch.',
  'Wait out the false drop, then release the cage yourself.',
  'Boost at the bottom of each swing to go over the top.',
  'Dive 4,000 m. Drop backwards through both loops.',
]
const parkHighlights = {
  7: ['height', 'Drops', 2],
  16: ['loop', 'Flips', 2],
  17: ['loop', 'Swing', '130°'],
  18: ['loop', 'Launches', 3],
}
function meter(n) {
  return (
    '<span class="meter">' +
    [1, 2, 3, 4, 5].map((i) => '<b class="' + (i <= n ? 'lit' : '') + '"></b>').join('') +
    '</span>'
  )
}
function stat(key, label, val, unit = '') {
  return `<div class="stat"><small>${icon(key)}${label}</small><div>${val} <span>${unit}</span></div></div>`
}
export function setupSelector(list, start, vr, light, passport) {
  let selected = 0
  // A small layer of independently drifting sparks over the night posters.
  const sparks = document.createDocumentFragment()
  for (let i = 0; i < 38; i++) {
    const dot = document.createElement('i')
    dot.style.left = 10 + ((i * 37) % 90) + '%'
    dot.style.top = 36 + ((i * 59) % 50) + '%'
    dot.style.animationDelay = -i * 0.79 + 's'
    dot.style.animationDuration = 5 + (i % 9) * 0.42 + 's'
    sparks.appendChild(dot)
  }
  $('embers').replaceChildren(sparks)
  $('cards').addEventListener(
    'wheel',
    (e) => {
      const row = e.currentTarget
      if (row.scrollWidth > row.clientWidth && Math.abs(e.deltaY) > Math.abs(e.deltaX) && !e.ctrlKey) {
        row.scrollLeft += e.deltaY
        e.preventDefault()
      }
    },
    { passive: false },
  )
  const groups = [coasterOrder, parkOrder, [9], [10, 11, 12, 13]]
  const nav = ['coasters', 'flats', 'explore', 'games']
  const group = (i) => groups.findIndex((ids) => ids.includes(i))
  const picture = (i) =>
    'url(assets/' +
    (i === 0 && document.body.classList.contains('fright')
      ? 'fright'
      : list[i].key || list[i].ref?.key || 'park' + (i === 9 ? 5 : i)) +
    (i === 29 ? '.webp?v=dread)' : '.webp)')
  const changeLight = () =>
    light(
      $('lighting').value === 'auto' ? data[selected][3] : $('lighting').value,
      list[selected].ref?.key === 'eclipse',
      list[selected].kind === 'flight',
      list[selected].kind === 'rhythm',
    )
  function choose(i) {
    selected = i
    const index = group(i),
      ids = groups[index],
      a = list[i],
      r = a.ref,
      [type, level, n] = data[i]
    for (const [j, id] of nav.entries()) $(id).classList.toggle('active', index === j)
    $('passCount').textContent = passport.count()
    $('passportButton').title = 'Park passport · ' + passport.count() + ' stamps'
    $('fright').hidden = a.kind === 'rhythm'
    const show = $('skyfire').checked && !a.rhythm && !a.flight && a.kind !== 'game'
    $('vrQuick').textContent = show
      ? 'Raise both hands for fireworks · Grip for menu'
      : 'Grip for menu · Hold A or X for slow motion'
    $('brief').textContent = i === 0 && show ? 'Race through the sparks and dive into the pines.' : story[i]
    if (i === 9) $('vrQuick').textContent = 'Aim and pull the trigger · Grip opens your park guide'
    const bestShield = shieldRecord(a.key)
    const unlocked = !!strikes[a.key] && bestShield === strikes[a.key].length
    if (strikes[a.key]) {
      const total = strikes[a.key].length
      $('vrQuick').textContent = unlocked
        ? '★ Stormbreaker · Gold trim unlocked'
        : 'Trigger to shield · Gold ring for bonus · Best ' + bestShield + '/' + total
    }
    $('embers').hidden = a.kind === 'flight' || a.kind === 'rhythm'
    $('name').textContent = a.name
    $('name').classList.toggle('wide', a.name.length > 7)
    if ($('art').dataset.key !== picture(i)) {
      $('art').dataset.key = picture(i)
      $('art').style.backgroundImage = picture(i)
      if (
        !document.getElementById('title').hidden &&
        !matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        $('art').animate([{ opacity: 0.46 }, { opacity: 1 }], { duration: 360, easing: 'ease-out' })
        $('name').animate(
          [
            { transform: 'translateX(-13px) skewX(-10deg)', opacity: 0.52 },
            { transform: 'translateX(0) skewX(-10deg)', opacity: 1 },
          ],
          { duration: 250, easing: 'ease-out' },
        )
      }
    }
    $('art').classList.toggle(
      'feature',
      i === 0 || !!r?.race || a.kind === 'storm' || a.kind === 'flight' || a.kind === 'rhythm',
    )
    $('category').innerHTML =
      meter(n) +
      '<em>' +
      level +
      '</em><i></i>' +
      (unlocked
        ? '<span class="winner">★ Stormbreaker</span>'
        : index === 3
          ? record(a.id) >= a.goal
            ? '★ ' + a.prize + ' won'
            : 'Win a ' + a.prize
          : type)
    const race = r?.race?.state()
    $('stats').innerHTML =
      a.kind === 'storm'
        ? stat(
            'height',
            a.key === 'howl' || a.key === 'kraken' ? 'Max drop' : 'Drop',
            a.drop.toLocaleString('en-US'),
            'm',
          ) +
          stat('clock', 'Up to', a.length, 'sec') +
          (a.key === 'dreadfall'
            ? stat('loop', 'Inversions', 4)
            : stat('loop', a.rail ? 'Coaster' : 'Ride', 'VR'))
        : a.kind === 'rhythm'
          ? stat('loop', 'Tempo', 128, 'BPM') +
            stat('height', 'Drop', 185, 'm') +
            stat('clock', 'Track', 67.5, 's')
          : a.kind === 'flight'
            ? stat('height', 'Course', '2.82', 'km') +
              stat('loop', 'Rings', 18) +
              stat('speed', 'Pilot', 'You')
            : race?.best
              ? stat('clock', 'Best time', race.best.toFixed(2), 's') +
                stat('loop', 'Wins', race.wins) +
                stat('height', 'Height', r.maxH, 'm')
              : index === 3
                ? stat('loop', a.unit, a.tries) +
                  stat('height', 'Target', a.goal, 'pts') +
                  stat('speed', 'Best', record(a.id), 'pts')
                : r
                  ? stat('speed', race ? 'Launch' : 'Top speed', Math.round(r.vMax * 3.6), 'km/h') +
                    (r.summit
                      ? stat('height', 'Height', '5,280', 'ft')
                      : stat('height', 'Height', r.maxH, 'm')) +
                    (r.zeroG
                      ? stat('loop', r.inversions ? 'Zero-G rolls' : 'Zero-G hills', r.floats)
                      : r.cliff
                        ? stat('height', 'First drop', r.firstDrop, 'm')
                        : r.backwards
                          ? stat('loop', 'Launch', 'Reverse')
                          : r.inversions
                            ? stat('loop', 'Inversions', r.inversions)
                            : stat('track', 'Track length', Math.round(r.L).toLocaleString('en-US'), 'm'))
                  : index === 1
                    ? stat('height', 'Ride height', a.motion?.height ?? [48, 3, null, 13][i - 5], 'm') +
                      stat('clock', 'Cycle', a.motion?.period ?? [52, 14, null, 40][i - 5], 'sec') +
                      (parkHighlights[i] ? stat(...parkHighlights[i]) : '')
                    : stat('loop', 'Coasters', coasterOrder.length) +
                      stat('height', 'Park rides', parkOrder.length) +
                      stat('clock', 'Gold tickets', passport.state().tickets + '/3')
    $('launch').textContent =
      a.kind === 'rhythm'
        ? 'Play Pulse'
        : a.kind === 'flight'
          ? 'Fly now'
          : r?.race
            ? 'Race now'
            : index === 3
              ? 'Play now'
              : i === 9
                ? 'Explore park'
                : 'Ride now'
    $('wingToggle').hidden = $('starToggle').hidden = !r
    $('handsToggle').hidden = !r && !list[i].motion
    $('ride').disabled = false
    $('sectionName').textContent =
      index === 3 ? 'Select game' : index === 1 ? 'Select ride' : 'Select coaster'
    $('picker').hidden = index === 2
    const twoDigits = (n) => String(n).padStart(2, '0')
    $('count').innerHTML = '<b>' + twoDigits(ids.indexOf(i) + 1) + '</b> / ' + twoDigits(ids.length)
    if ($('cards').dataset.group !== String(index)) {
      $('cards').dataset.group = index
      $('cards').replaceChildren(
        ...ids.map((j) => {
          const el = document.createElement('button')
          el.className = 'card'
          if (list[j].kind === 'storm') el.classList.add('terror')
          if (list[j].kind === 'rhythm') el.classList.add('pulse')
          if (list[j].kind === 'flight') el.classList.add('air')
          if (list[j].ref?.race) el.classList.add('duel')
          el.style.backgroundImage = picture(j)
          el.innerHTML = '<strong>' + list[j].name + '</strong>' + meter(data[j][2])
          el.onclick = () => choose(j)
          return el
        }),
      )
    }
    for (const [j, card] of [...$('cards').children].entries()) {
      const active = ids[j] === i
      card.classList.toggle('selected', active)
      card.classList.toggle('earned', passport.earned.has(ids[j]))
      const key = list[ids[j]].key
      card.classList.toggle('breaker', !!strikes[key] && shieldRecord(key) === strikes[key].length)
      card.title = list[ids[j]].name + (passport.earned.has(ids[j]) ? '  ·  Stamped' : '')
      card.setAttribute('aria-pressed', active)
      if (active && index !== 2) {
        const row = $('cards')
        // Keep the next poster in view. Only scroll inside this row, never the whole page.
        const left = card.offsetLeft
        if (left < row.scrollLeft || left + card.offsetWidth > row.scrollLeft + row.clientWidth - 8)
          row.scrollLeft = left - (row.clientWidth - card.offsetWidth) * 0.5
        if (ids[0] === i) row.scrollLeft = 0
      }
    }
    changeLight()
  }
  function step(d) {
    const ids = groups[group(selected)]
    choose(ids[(ids.indexOf(selected) + d + ids.length) % ids.length])
  }
  document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))
  nav.forEach((id, j) => ($(id).onclick = () => choose(groups[j][0])))
  $('prev').onclick = () => step(-1)
  $('next').onclick = () => step(1)
  $('ride').onclick = () => start(selected)
  $('vr').onclick = () => vr(selected)
  $('lighting').onchange = changeLight
  const ride = new URLSearchParams(location.search).get('ride')
  choose(
    ride === 'explore'
      ? list.findIndex((a) => a.kind === 'walk')
      : ride
        ? Math.max(
            0,
            list.findIndex((a) => a.key === ride || a.ref?.key === ride),
          )
        : 0,
  )
  return {
    choose,
    step,
    get selected() {
      return selected
    },
  }
}

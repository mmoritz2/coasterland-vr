import { stormCards } from './storm-motion.js'
import { record } from './midway.js?v=duel'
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
export const coasterOrder = [0, 26, 27, 25, 23, 22, 21, 19, 20, 14, 15, 1, 2, 3, 4]
export const parkOrder = [24, 28, 29, 7, 16, 17, 18, 5, 6, 8]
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
  const groups = [coasterOrder, parkOrder, [9], [10, 11, 12, 13]]
  const nav = ['coasters', 'flats', 'explore', 'games']
  const group = (i) => groups.findIndex((ids) => ids.includes(i))
  const picture = (i) =>
    'url(assets/' +
    (i === 0 && document.body.classList.contains('fright')
      ? 'fright'
      : list[i].key || list[i].ref?.key || 'park' + (i === 9 ? 5 : i)) +
    '.webp)'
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
    $('name').textContent = a.name
    $('name').classList.toggle('wide', a.name.length > 7)
    $('art').style.backgroundImage = picture(i)
    $('art').classList.toggle(
      'feature',
      i === 0 || !!r?.race || a.kind === 'storm' || a.kind === 'flight' || a.kind === 'rhythm',
    )
    $('category').innerHTML =
      meter(n) +
      '<em>' +
      level +
      '</em><i></i>' +
      (index === 3 ? (record(a.id) >= a.goal ? '★ ' + a.prize + ' won' : 'Win a ' + a.prize) : type)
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
          stat('loop', a.rail ? 'Coaster' : 'Ride', 'VR')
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
                          : stat('loop', 'Inversions', r.inversions))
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
      card.title = list[ids[j]].name + (passport.earned.has(ids[j]) ? '  ·  Stamped' : '')
      card.setAttribute('aria-pressed', active)
      if (active && index !== 2) card.scrollIntoView({ block: 'nearest', inline: 'nearest' })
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

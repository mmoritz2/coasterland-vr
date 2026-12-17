import * as T from './assets/three.module.min.js'
import { guideGames as playStops } from './boardwalk.js?v=play'
import { label } from './models.js'
import { coasterOrder, parkOrder } from './selector.js?v=play'
import { shieldRecord, strikes } from './storm-shield.js'

const W = 1560,
  H = 1050,
  width = 1.8,
  depth = 1.35
const chalk = '#f5f9ff',
  accent = '#ff5128',
  mint = '#6afddc',
  gold = '#ffce62'
const cats = ['Coasters', 'Park rides', 'Carnival', 'Explore', 'Settings']
export const seats = ['Front', 'Middle', 'Back']
export function createPanel(parent, camera, list, status) {
  const cards = [
    coasterOrder,
    parkOrder,
    [10, 11, 12, 13],
    [10, list.findIndex((a) => a.ref?.race), 6, 5, 8, 7, ...playStops.map((_, i) => list.length + i)],
  ]
  const mat = label(W, H, () => {})
  Object.assign(mat, { transparent: true, depthWrite: false, depthTest: false })
  const mesh = new T.Mesh(new T.PlaneGeometry(width, (width * H) / W), mat)
  mesh.visible = false
  mesh.renderOrder = 1100
  parent.add(mesh)
  let tab = 0,
    regions = [],
    hover = new Set(),
    loaded = false
  const pictures = []
  function load() {
    if (loaded) return
    loaded = true
    for (const [i, a] of [...list, ...playStops].entries()) {
      if (i === 9) continue
      const image = new Image()
      image.onload = () => {
        pictures[i] = image
        if (mesh.visible && cards[tab]?.includes(i)) draw()
      }
      image.src = a.activity
        ? 'assets/' + a.art + '.jpg'
        : 'assets/' + (a.key || a.ref?.key || 'park' + i) + '.webp' + (a.key === 'kraken' ? '?v=dread' : '')
    }
  }
  function draw() {
    if (!mesh.visible) return
    regions = []
    const s = status(),
      cur = list[s.index],
      r = cur.ref
    mat.write((g) => {
      g.clearRect(0, 0, W, H)
      function box(x, y, w, h, r, fill, stroke) {
        g.beginPath()
        g.roundRect(x, y, w, h, r)
        if (fill) {
          g.fillStyle = fill
          g.fill()
        }
        if (stroke) {
          g.strokeStyle = stroke
          g.lineWidth = 5
          g.stroke()
        }
      }
      function text(t, x, y, size, color = chalk, align = 'left', max = 1450, display = false) {
        g.font = display
          ? 'italic ' + size + 'px Display, Impact, sans-serif'
          : '750 ' + size + 'px Inter, Arial'
        g.fillStyle = color
        g.textAlign = align
        g.textBaseline = 'middle'
        g.fillText(t, x, y, max)
      }
      function button(id, x, y, w, h, fill, stroke = null) {
        regions.push({ id, x, y, w, h })
        const hot = hover.has(id)
        box(x, y, w, h, 19, hot ? '#285473' : fill, hot ? mint : stroke)
      }
      const bg = g.createLinearGradient(0, 0, 0, H)
      bg.addColorStop(0, '#142a43')
      bg.addColorStop(0.45, '#0c1b2a')
      bg.addColorStop(1, '#07101c')
      box(4, 4, W - 8, H - 8, 38, bg, '#435870')
      // Match the park's mountain mark and slanted display type.
      g.fillStyle = accent
      for (const [x, y, size] of [
        [39, 93, 60],
        [88, 93, 42],
      ]) {
        g.beginPath()
        g.moveTo(x, y)
        g.lineTo(x + size * 0.58, y - size)
        g.lineTo(x + size * 1.17, y)
        g.lineTo(x + size * 0.8, y)
        g.lineTo(x + size * 0.58, y - size * 0.38)
        g.lineTo(x + size * 0.35, y)
        g.fill()
      }
      text('COASTERLAND', 157, 53, 56, chalk, 'left', 350, true)
      text('VR', 500, 53, 56, accent, 'left', 92, true)
      text('PASSPORT   ' + s.count + '   STAMPS', 163, 103, 28, gold)
      button('fright', 682, 29, 456, 83, s.haunted ? '#713412' : '#1c3148', s.haunted ? '#ff8e43' : null)
      text(
        'Fright Night   •   ' + (s.haunted ? 'On' : 'Off'),
        910,
        70,
        37,
        s.haunted ? gold : chalk,
        'center',
        420,
      )
      button('resume', 1240, 29, 280, 83, accent)
      text('▶   Resume', 1380, 70, 39, chalk, 'center')
      cats.forEach((name, i) => {
        const x = 40 + 299 * i
        button('tab' + i, x, 139, 283, 87, tab === i ? '#e9f8ff' : '#1e354f')
        text(
          i === 3 && s.returnWalk ? '↩ Park' : i === 3 && s.stamps.has(9) ? '✓ ' + name : name,
          x + 141,
          184,
          37,
          tab === i && !hover.has('tab' + i) ? '#0a2135' : chalk,
          'center',
          263,
        )
      })
      function option(id, title, value, note, i, enabled) {
        const x = 40 + (i % 3) * 499,
          y = 252 + Math.floor(i / 3) * 261
        button(id, x, y, 481, 242, enabled ? '#143e45' : '#1b3048', enabled ? '#367d80' : null)
        text(title, x + 28, y + 48, 36)
        text(value, x + 26, y + 120, 59, enabled ? mint : gold, 'left', 421, true)
        text(note, x + 28, y + 198, 31, '#d4e0ed', 'left', 424)
      }
      if (tab === 4) {
        option(
          'comfort',
          'Comfort vignette',
          s.comfort ? 'On' : 'Off',
          'Softens peripheral motion',
          0,
          s.comfort,
        )
        option('pace', 'Ride speed', s.pace + '%', 'Coasters and park rides', 1, s.pace !== 100)
        option(
          'haptics',
          'Controller vibration',
          s.haptics ? 'On' : 'Off',
          'On supported devices',
          2,
          s.haptics,
        )
        option('audio', 'Park sound', s.muted ? 'Muted' : 'On', 'All sound effects', 3, !s.muted)
        option('light', 'Scenery', s.light, 'Change time of day', 4, false)
        option('dash', 'Coaster display', s.dash ? 'On' : 'Off', 'Speed, G-force and lap', 5, s.dash)
      } else {
        const compact = tab === 0 || tab === 3
        const h = compact ? 162 : 242
        cards[tab].forEach((id, i) => {
          const first = tab === 3 ? 3 : Math.ceil(cards[tab].length / (compact ? 3 : 2))
          const remaining = cards[tab].length - first
          const next = tab === 3 ? 3 : compact ? Math.ceil(remaining / 2) : remaining
          const row = i < first ? 0 : i < first + next ? 1 : 2
          const n = [first, next, remaining - next][row]
          const col = i - [0, first, first + next][row]
          const stop = tab === 3 && s.guide[i]
          const a = list[id],
            w = (1480 - 18 * (n - 1)) / n,
            x = 40 + col * (w + 18),
            y = 252 + row * (compact ? 174 : 261)
          const key = stop ? 'stop' + i : 'ride' + id,
            active = stop ? stop.distance < 3 : id === s.index,
            hot = hover.has(key)
          button(key, x, y, w, h, '#24384e')
          g.save()
          box(x, y, w, h, 19)
          g.clip()
          const im = pictures[id]
          if (im) {
            const scale = Math.max(w / im.width, h / im.height)
            g.drawImage(
              im,
              x + (w - im.width * scale) / 2,
              y + (h - im.height * scale) * 0.46,
              im.width * scale,
              im.height * scale,
            )
          }
          const shade = g.createLinearGradient(x, y, x, y + h)
          shade.addColorStop(0, '#0010190a')
          shade.addColorStop(0.44, '#0411216b')
          shade.addColorStop(0.77, '#05111ded')
          shade.addColorStop(1, '#05111d')
          g.fillStyle = shade
          g.fillRect(x, y, w, h)
          g.restore()
          if (stop ? stop.popped === 3 : s.stamps.has(id)) {
            const stampX = compact ? x + 42 : x + w - 48
            box(stampX - 23, y + 10, 46, 46, 14, gold)
            text('✓', stampX, y + 34, 34, '#231406', 'center')
          }
          if (active || hot) {
            box(x + 3, y + 3, w - 6, h - 6, 17, null, hot ? mint : accent)
            const t = stop
              ? hot
                ? 'TRAVEL'
                : 'HERE'
              : active
                ? 'RESTART'
                : a.kind === 'flight'
                  ? 'FLY'
                  : tab === 2
                    ? 'PLAY'
                    : 'RIDE'
            const tag = compact ? x + w - 158 : x + 18
            box(tag, y + 12, 144, 42, 10, hot ? mint : accent)
            text(t, tag + 72, y + 34, 27, hot ? '#0e1b2b' : chalk, 'center')
          }
          text(
            (stop || a).name.toUpperCase(),
            x + 24,
            y + (compact ? 76 : 136),
            compact ? 49 : 57,
            chalk,
            'left',
            w - 55,
            true,
          )
          const caption = stop
            ? stop.distance + ' m   •   ' + (stop.activity || stop.popped + ' / 3 balloons')
            : strikes[a.key] && shieldRecord(a.key) === strikes[a.key].length
              ? '★ STORMBREAKER'
              : a.ref?.race
                ? 'TRIGGER ON GOLD'
                : a.ref?.backwards
                  ? a.sub + '  /  Reverse'
                  : a.ref?.zeroG
                    ? a.sub + '  /  Zero G'
                    : a.ref
                      ? a.sub + '   /   ' + a.ref.maxH + ' m'
                      : a.sub
          text(caption, x + 25, y + h - (compact ? 32 : 38), 32, '#d5e6fb', 'left', w - 51)
        })
        if (cur.storm && (tab === 0 || tab === 1)) {
          button('pace', 40, 922, 436, 92, '#143e45', mint)
          text('Speed   •   ' + s.pace + '%', 258, 967, 36, mint, 'center')
          text(
            cur.rail
              ? 'Shield • Hands close at chest or pull trigger on gold'
              : 'Aim or look + trigger    •    Or raise the matching hand',
            997,
            967,
            33,
            chalk,
            'center',
            993,
          )
        } else if (tab === 0 && cur.rhythm) {
          button('level', 40, 922, 695, 92, '#22315b', mint)
          text('Restart in ' + (cur.rhythm.expert ? 'Arcade' : 'Expert'), 387, 967, 38, chalk, 'center')
          button('pace', 753, 922, 767, 92, '#143e45', mint)
          text('Tempo   •   ' + s.pace + '%', 1136, 967, 38, mint, 'center')
        } else if (tab === 0) {
          button('stars', 40, 922, 445, 92, s.stars ? '#143e45' : '#1b3048', s.stars ? mint : null)
          text('★  Star Run   •   ' + (s.stars ? 'On' : 'Off'), 262, 969, 37, gold, 'center')
          button('wing', 503, 922, 455, 92, s.wing ? '#143e45' : '#1b3048', s.wing ? mint : null)
          text(
            'Wing seat   •   ' + (s.wing > 0 ? 'Right' : s.wing < 0 ? 'Left' : 'Off'),
            731,
            969,
            37,
            mint,
            'center',
          )
        }
      }
      const actions = [
        ['center', 'Recenter'],
        r ? ['seat', 'Seat • ' + seats[s.seat]] : ['restart', 'Restart'],
        r
          ? s.canSkip
            ? ['skip', 'Skip lift']
            : ['pace', 'Speed • ' + s.pace + '%']
          : cur.rhythm && tab === 0
            ? ['strokes', cur.rhythm.strokes ? 'Strokes • On' : 'Strokes • Off']
            : ['audio', s.muted ? 'Unmute' : 'Mute'],
        ['exit', 'Leave VR'],
      ]
      actions.forEach(([id, t], i) => {
        const x = 40 + 375 * i
        button(id, x, 790, 355, 108, '#1c3148')
        text(t, x + 177, 845, 38, id === 'exit' ? '#ffb5a1' : chalk, 'center', 330)
      })
      if ((tab === 0 && cur.rhythm) || (cur.storm && (tab === 0 || tab === 1))) return
      if (tab === 0 || tab === 1) {
        const x = tab === 0 ? 976 : 40
        if (tab === 1 && cur.flight) {
          button('pace', x, 922, 544, 92, '#1b3048')
          text('Speed   •   ' + s.pace + '%', x + 272, 968, 37, chalk, 'center')
        } else {
          button('handsUp', x, 922, 544, 92, s.handsUp ? '#143e45' : '#1b3048', s.handsUp ? mint : null)
          text(
            'Hands up   •   ' + (s.handsUp ? 'On' : 'Off'),
            x + 272,
            953,
            36,
            s.handsUp ? mint : chalk,
            'center',
          )
          text('Both controllers up at 50 km/h', x + 272, 993, 27, '#c0d3e9', 'center', 510)
        }
        if (tab === 1 && cur.flight) {
          button('steer', 608, 922, 912, 92, '#143e45', mint)
          text(s.stick ? 'Use hand steering' : 'Use thumbstick steering', 1064, 968, 37, mint, 'center')
        } else if (tab === 1)
          text('Slipstream   •   Tilt your hands to steer', 1048, 969, 33, chalk, 'center', 900)
      } else if (tab === 3) {
        if (s.score === 18) {
          button('replayBalloons', 40, 922, 1480, 92, '#143e45', mint)
          text('★   Rally won!    •    Play again', 780, 967, 39, mint, 'center')
        } else
          text(
            'Choose a stop    •    Wave to guests    •    ' + s.score + ' / 18 balloons',
            780,
            970,
            36,
            gold,
            'center',
          )
      } else if (tab === 4) {
        button('music', 40, 922, 562, 92, '#1b3048', s.music ? mint : null)
        text('Ride music   •   ' + (s.music ? 'On' : 'Off'), 321, 968, 36, s.music ? mint : chalk, 'center')
        button('skyfire', 620, 922, 900, 92, '#1b3048', s.skyfire ? mint : null)
        text(
          'Fireworks   •   ' + (s.skyfire ? 'Raise both hands' : 'Off'),
          1070,
          968,
          36,
          s.skyfire ? mint : chalk,
          'center',
        )
      } else
        text('Hold A or X for slow motion    •    Hold B or Y to recenter', 780, 973, 31, '#c0d3e9', 'center')
    })
  }
  function open() {
    load()
    const a = list[status().index]
    tab =
      a.kind === 'walk'
        ? 3
        : a.kind === 'coaster' || a.kind === 'rhythm' || a.rail
          ? 0
          : a.kind === 'game'
            ? 2
            : 1
    const angles = new T.Euler().setFromQuaternion(camera.quaternion, 'YXZ')
    // Anchor once on opening. Head movements can then scan the panel freely.
    angles.x = T.MathUtils.clamp(angles.x, -0.65, 0.55)
    angles.z = 0
    mesh.quaternion.setFromEuler(angles)
    mesh.position.set(0, 0, -depth).applyQuaternion(mesh.quaternion).add(camera.position)
    mesh.visible = true
    hover.clear()
    draw()
  }
  function focus(ids) {
    const next = new Set(ids.filter(Boolean))
    if (next.size === hover.size && Array.from(next).every((id) => hover.has(id))) return
    hover = next
    draw()
  }
  function hit(uv) {
    if (!uv) return null
    const x = uv.x * W,
      y = (1 - uv.y) * H
    return regions.find((b) => x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h)?.id || null
  }
  return {
    mesh,
    draw,
    open,
    focus,
    hit,
    load,
    close() {
      mesh.visible = false
    },
    tab(i) {
      tab = i
      hover.clear()
      draw()
    },
    state() {
      return {
        page: cats[tab],
        hover: [...hover],
        buttons: regions.map((b) => ({
          id: b.id,
          at: [((b.x + b.w / 2 - W / 2) * width) / W, ((H / 2 - (b.y + b.h / 2)) * width) / W, -depth],
        })),
      }
    },
  }
}

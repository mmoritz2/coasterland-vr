// Coordinates in metres, starting on the station straight, travelling along +Z.
export function newTracks(V3, loopPts, helixPts) {
  const common = [
    [0, 3, -30],
    [0, 3, -10],
    [0, 3, 10],
  ]
  function track(name, key, x, z, color, trim, lift, points, zones, extra = {}) {
    return {
      name,
      key,
      offset: { x, z },
      vLift: lift,
      brakeLen: 80,
      inversions: 0,
      mats: { rail: color, spine: color, tie: color, support: 0x343e49, body: color, trim, seat: 0x19202a },
      sign: { text: name.toUpperCase(), bg: '#101927', fg: '#ffffff', roof: color, post: 0x14212d },
      pts: [...common, ...points].map((p) => (Array.isArray(p) ? V3(...p) : p)),
      zones: zones.map(([from, to, text]) => ({ from, to, text })),
      ...extra,
    }
  }
  const red = track(
    'Redline',
    'redline',
    -155,
    -115,
    0xef2a12,
    0x231e22,
    8.5,
    [
      [0, 5, 25],
      [0, 25, 64],
      [0, 70, 132],
      [0, 85, 158],
      [0, 87, 173],
      [0, 77, 189],
      [-2, 30, 210],
      [-6, 12, 222],
      [-14, 5, 239],
      [-32, 6, 259],
      [-60, 15, 273],
      [-96, 40, 277],
      [-125, 46, 271],
      [-150, 30, 257],
      [-167, 9, 229],
      [-171, 5, 207],
      [-168, 12, 179],
      [-148, 30, 145],
      [-126, 34, 122],
      [-103, 25, 98],
      [-89, 8, 67],
      [-90, 4, 39],
      [-105, 13, 7],
      [-118, 19, -20],
      [-115, 15, -50],
      [-96, 7, -74],
      [-63, 5, -85],
      [-34, 7, -82],
      [-9, 4, -68],
      [0, 3, -45],
    ],
    [
      [[0, 87, 173], [-14, 5, 239], 'Summit plunge'],
      [[-60, 15, 273], [-150, 30, 257], 'Airtime hill'],
      [[-168, 12, 179], [-89, 8, 67], 'Ridge run'],
    ],
    { brakeLen: 125 },
  )
  const bolt = track(
    'Afterburn',
    'bolt',
    265,
    -105,
    0xff9900,
    0x222630,
    6,
    [
      [0, 3, 30],
      [0, 3, 70],
      [0, 4, 95],
      [0, 15, 121],
      [0, 39, 146],
      [0, 42, 158],
      [2, 31, 176],
      [6, 9, 200],
      [15, 4, 221],
      [34, 6, 238],
      [61, 14, 241],
      [84, 18, 229],
      [96, 11, 205],
      [99, 5, 174],
      ...loopPts(99, 24.6, 140, 14, 6, -1, 12),
      [105, 5, 112],
      [97, 12, 75],
      [80, 17, 52],
      [69, 8, 28],
      [66, 4, 5],
      [72, 9, -20],
      [72, 12, -46],
      [57, 9, -68],
      [31, 5, -74],
      [9, 3, -65],
      [0, 3, -46],
    ],
    [
      [[0, 4, 95], [2, 31, 176], 'Top hat'],
      [[99, 5, 174], [105, 5, 112], 'Vertical loop'],
    ],
    { launch: 33, inversions: 1, brakeLen: 96 },
  )
  const lake = track(
    'Drift',
    'lake',
    18,
    248,
    0x00a59d,
    0x143b49,
    5.5,
    [
      [0, 4, 26],
      [0, 12, 54],
      [3, 17, 79],
      [9, 15, 94],
      [24, 6, 115],
      [42, 2.8, 128],
      [67, 3.5, 135],
      [94, 9, 133],
      [115, 11, 122],
      [126, 6, 104],
      [127, 3, 85],
      [120, 4, 67],
      [104, 7, 55],
      [81, 8, 51],
      [61, 5, 42],
      [53, 3, 25],
      [59, 4, 8],
      [72, 6, -9],
      [74, 6, -28],
      [63, 4, -45],
      [45, 3, -54],
      [23, 3, -55],
      [7, 3, -50],
      [0, 3, -41],
    ],
    [
      [[9, 15, 94], [67, 3.5, 135], 'Waterline'],
      [[115, 11, 122], [104, 7, 55], 'Crystal cove'],
    ],
    { brakeLen: 53 },
  )
  // Sample each curve densely enough to keep the high-speed transitions smooth.
  // All segments share their end point and tangent with the next segment.
  function route() {
    const points = []
    function bend(a, b, end, count = 14) {
      const start = points.at(-1) || common.at(-1)
      for (let i = 1; i <= count; i++) {
        const t = i / count,
          u = 1 - t
        points.push(
          end.map((x, k) => u ** 3 * start[k] + 3 * u * u * t * a[k] + 3 * u * t * t * b[k] + t ** 3 * x),
        )
      }
    }
    return { points, bend }
  }
  const dive = route()
  dive.bend([0, 3, 43], [0, 40, 64], [0, 90, 91])
  dive.bend([0, 140, 118], [0, 191, 144], [0, 191, 174])
  // The train creeps round the lip, locks facing down, then releases.
  dive.bend([0, 191, 183], [0, 184, 189.7], [0, 175, 190], 9)
  dive.bend([0, 155, 190.67], [0, 135, 191.33], [0, 115, 192], 6)
  dive.bend([0, 54, 194.03], [0, 4, 242], [0, 4, 306], 22)
  dive.bend([0, 4, 370], [0, 48, 404], [0, 89, 445])
  dive.bend([0, 130, 486], [42, 134, 548], [108, 134, 548])
  dive.bend([174, 134, 548], [216, 130, 486], [216, 89, 445])
  dive.bend([216, 48, 404], [216, 6, 370], [216, 6, 306])
  dive.bend([216, 6, 250], [231, 49, 213], [231, 49, 155])
  dive.bend([231, 49, 97], [224, 22, 78], [216, 22, 32])
  dive.bend([208, 22, -14], [174, 48, -91], [108, 48, -91])
  dive.bend([42, 48, -91], [0, 3, -74], [0, 3, -44])
  const abyss = track(
    'Abyss',
    'abyss',
    -350,
    -124,
    0x00aafa,
    0x09234a,
    13,
    dive.points,
    [
      [[0, 175, 190], [0, 4, 306], 'Vertical plunge'],
      [[0, 89, 445], [216, 89, 445], 'Sky turn'],
      [[216, 89, 445], [216, 6, 306], 'Second drop'],
      [[216, 6, 306], [231, 49, 155], 'Airtime!'],
    ],
    { brakeLen: 280, cliff: [0, 175, 190], glow: 0x6deaff, supportOffset: 13 },
  )
  const reverse = route()
  reverse.points.push([0, 3, 45], [0, 3, 96], [0, 3, 146])
  reverse.bend([0, 3, 207], [0, 48, 231], [0, 87, 270])
  reverse.bend([0, 126, 309], [32, 128, 355], [85, 128, 355])
  reverse.bend([138, 128, 355], [170, 126, 309], [170, 87, 270])
  reverse.bend([170, 48, 231], [170, 5, 207], [170, 5, 146])
  reverse.bend([170, 5, 98], [186, 35, 64], [170, 35, 10])
  reverse.bend([154, 35, -44], [125, 23, -67], [85, 23, -67])
  reverse.bend([45, 23, -67], [0, 3, -66], [0, 3, -43])
  const recoil = track(
    'Recoil',
    'recoil',
    174,
    242,
    0x82db0c,
    0x132016,
    6,
    reverse.points,
    [
      [[85, 128, 355], [170, 87, 270], 'Blind turn'],
      [[170, 87, 270], [170, 5, 146], 'Backwards plunge'],
      [[170, 5, 146], [170, 35, 10], 'High-speed slalom'],
    ],
    { launch: 54, acceleration: 10.5, backwards: true, brakeLen: 195, glow: 0xabff39, supportOffset: 18 },
  )
  return [red, bolt, lake, abyss, recoil]
}

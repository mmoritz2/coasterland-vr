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
  dive.bend([0, 3, 43], [0, 56, 64], [0, 132, 91])
  dive.bend([0, 208, 118], [0, 268, 144], [0, 268, 174])
  dive.bend([0, 268, 183], [0, 261, 189.7], [0, 252, 190], 9)
  dive.bend([0, 218, 191.13], [0, 184, 192.27], [0, 150, 193.4], 14)
  dive.bend([0, 70, 196.06], [0, 4, 258], [0, 4, 341], 26)
  dive.bend([0, 4, 424], [0, 55, 452], [0, 79, 486])
  dive.bend([0, 121, 545.5], [0, 105, 627], [0, 154, 711])
  dive.bend([0, 180, 755.6], [42, 181, 819], [108, 181, 819])
  dive.bend([174, 181, 819], [216, 164, 780], [216, 119, 732])
  dive.bend([216, 74, 684], [216, 6, 648], [216, 6, 564])
  // Match the return hill to the train's energy after the two valleys.
  const stall = floatHill(dive, 65.8, 216, 278, 168, 109, -1, 67, [-9, 9, 67])
  dive.bend([216, 9, -76], [172, 47, -124], [108, 47, -124])
  dive.bend([44, 47, -124], [0, 3, -78], [0, 3, -44])
  const abyss = track(
    'Abyss',
    'abyss',
    -350,
    -124,
    0x00aafa,
    0x09234a,
    17.5,
    dive.points,
    [
      [[0, 252, 190], [0, 4, 341], 'Vertical plunge'],
      [[0, 79, 486], [108, 181, 819], 'Sky turn'],
      [[108, 181, 819], [216, 6, 564], 'Second drop'],
      [...stall, 'Inverted stall'],
    ],
    { brakeLen: 305, cliff: [0, 252, 190], stall, inversions: 1, glow: 0x6deaff, supportOffset: 13 },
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
  // A projectile travels horizontally at constant speed as it falls. Choose
  // that speed from launch energy, then match the tangent at both ends.
  function floatHill(path, launch, x, z, height, width, direction, approach, exit) {
    const coefficient = 4.905 / (launch ** 2 - 19.62 * (height - 3))
    const y = height - coefficient * width ** 2
    const slope = 2 * width * coefficient
    const start = z - direction * width,
      end = z + direction * width
    const prev = path.points.at(-1)
    path.bend(
      [x, prev[1], prev[2] + (start - prev[2]) * 0.42],
      [x, y - slope * approach, start - direction * approach],
      [x, y, start],
    )
    for (let j = 1; j <= 28; j++) {
      const dz = direction * width * (j / 14 - 1)
      path.points.push([x, height - coefficient * dz * dz, z + dz])
    }
    const [outZ, outY, distance] = exit
    path.bend(
      [x, y - slope * distance, end + direction * distance],
      [x, outY, outZ + (end - outZ) * 0.42],
      [x, outY, outZ],
    )
    return [
      [x, y, start],
      [x, y, end],
    ]
  }
  const violet = route()
  violet.points.push([0, 3, 48], [0, 3, 88], [0, 3, 108])
  const rollOut = floatHill(violet, 44, 0, 258, 74, 60, 1, 29, [408, 5, 29])
  violet.bend([0, 5, 462], [0, 51, 478], [0, 51, 533])
  violet.bend([0, 51, 572], [-31, 42, 603], [-70, 42, 603])
  violet.bend([-109, 42, 603], [-140, 30, 572], [-140, 30, 533])
  violet.bend([-140, 30, 486], [-140, 6, 470], [-140, 6, 420])
  const rollBack = floatHill(violet, 44, -140, 265, 69, 64, -1, 28, [110, 5, 28])
  violet.bend([-140, 5, 58], [-140, 42, 44], [-140, 42, -6])
  violet.bend([-140, 42, -48], [-102, 30, -87], [-68, 30, -87])
  violet.bend([-34, 30, -87], [0, 3, -76], [0, 3, -44])
  const orbit = track(
    'Orbit',
    'orbit',
    -391,
    -196,
    0x9f38fc,
    0xffbc26,
    6,
    violet.points,
    [
      [...rollOut, 'Zero-G roll'],
      [...rollBack, 'Reverse roll'],
    ],
    {
      launch: 44,
      acceleration: 10,
      brakeLen: 181,
      glow: 0xf0a9ff,
      zeroG: true,
      inversions: 2,
      twists: [rollOut, rollBack],
    },
  )

  const orange = route()
  orange.points.push([0, 3, 54], [0, 3, 88], [0, 3, 108])
  const hill1 = floatHill(orange, 40, 0, 231, 54, 50, 1, 23, [354, 6, 23])
  const hill2 = floatHill(orange, 40, 0, 471, 49, 55, 1, 20, [588, 9, 20])
  orange.bend([0, 9, 630], [24, 38, 658], [68, 38, 658])
  orange.bend([112, 38, 658], [136, 26, 628], [136, 26, 588])
  orange.bend([136, 26, 554], [136, 5, 520], [136, 5, 480])
  const hill3 = floatHill(orange, 40, 136, 330, 52, 61, -1, 18, [180, 5, 18])
  const hill4 = floatHill(orange, 40, 136, 62, 44, 53, -1, 21, [-48, 11, 16])
  orange.bend([136, 11, -85], [107, 22, -115], [68, 22, -115])
  orange.bend([29, 22, -115], [0, 3, -85], [0, 3, -52])
  const comet = track(
    'Comet',
    'comet',
    396,
    -229,
    0xff6114,
    0xfff7db,
    5,
    orange.points,
    [hill1, hill2, hill3, hill4].map((pair, i) => [...pair, 'Airtime hill ' + (i + 1)]),
    { launch: 40, acceleration: 8.4, brakeLen: 165, glow: 0xffe07b, zeroG: true },
  )
  // Eclipse runs around the valley. The last approach is also the launch
  // spike, traversed in reverse before the train accelerates through the station.
  const sun = route()
  sun.points.push([0, 3, 55], [0, 3, 131], [0, 3, 208], [0, 3, 265])
  sun.bend([0, 3, 390], [0, 96, 481], [0, 214, 489], 28)
  sun.bend([0, 295, 494.5], [0, 348, 516], [0, 348, 561], 21)
  sun.bend([0, 348, 606], [0, 295, 627.5], [0, 214, 633], 21)
  sun.bend([0, 96, 641], [0, 6, 732], [0, 6, 857], 28)
  const plunge = [
    [0, 348, 561],
    [0, 96, 660],
  ]
  sun.bend([0, 6, 986], [-93, 107, 1070], [-222, 107, 1070], 27)

  // Reuse the parabolic hill builder on the two east-west straights.
  function crossHill(energy, z, x, height, width, direction, approach, exit) {
    const swap = ([x, y, z]) => [z, y, x]
    const cross = route()
    cross.points.push(swap(sun.points.at(-1)))
    const span = floatHill(cross, energy, z, x, height, width, direction, approach, exit)
    sun.points.push(...cross.points.slice(1).map(swap))
    return span.map(swap)
  }
  const north = crossHill(85, 1070, -632, 305, 121, -1, 94, [-1028, 113, 94])
  sun.bend([-1157, 113, 1070], [-1250, 134, 977], [-1250, 134, 848], 27)
  sun.bend([-1250, 134, 745], [-1250, 63, 718], [-1250, 63, 619], 22)
  const midnight = floatHill(sun, 84.7, -1250, 192, 271, 128, -1, 105, [-176, 117, 80])
  sun.bend([-1250, 117, -305], [-1157, 140, -398], [-1028, 140, -398], 27)
  const dawn = crossHill(84.1, -398, -631, 299, 124, 1, 85, [-228, 146, 87])
  sun.bend([-96, 146, -398], [0, 165, -346], [0, 165, -243], 27)
  sun.bend([0, 165, -140], [0, 3, -169], [0, 3, -46], 28)
  const eclipse = track(
    'Eclipse',
    'eclipse',
    600,
    -316,
    0xff720a,
    0x151320,
    5,
    sun.points,
    [
      [[0, 3, 265], [0, 348, 561], 'Solar ascent'],
      [...plunge, 'Spiral dive'],
      [[0, 96, 660], [0, 6, 857], 'Through the corona'],
      [...north, 'Zero-G roll'],
      [...midnight, 'Midnight stall'],
      [...dawn, 'Final roll'],
    ],
    {
      launch: 85.5,
      acceleration: 10,
      swingLaunch: 52,
      brakeLen: 570,
      glow: 0xffde74,
      inversions: 4,
      twists: [plunge, north, dawn],
      stall: midnight,
    },
  )
  eclipse.mats.body = 0x201a2c
  eclipse.mats.trim = 0xf48713
  // One international mile between the station rail and the flat summit.
  const mile = route()
  const summit = 3 + 1609.344
  mile.bend([0, 3, 161], [0, 114, 233], [0, 249, 251], 25)
  mile.bend([0, 654, 305], [0, 1090, 353], [0, 1450, 401], 54)
  mile.bend([0, 1540, 413], [0, summit, 456], [0, summit, 516], 24)
  mile.points.push([0, summit, 522], [0, summit, 528], [0, summit, 534], [0, summit, 540])
  const lip = [0, summit - 27, 568]
  mile.bend([0, summit, 555], [0, summit - 11, 567.2], lip, 14)
  mile.bend([0, 1240, 585.2672], [0, 884, 603.05], [0, 554, 619.55], 55)
  const base = [0, 3, 1196]
  mile.bend([0, 246, 634.95], [0, 3, 889], base, 56)

  // Integrate radius R(1 + k cos theta) against the tangent to make
  // broad entries and tighter crowns. Offset the exit to clear the entry.
  function verticalLoop(radius, shift) {
    const start = mile.points.at(-1)
    const [x, y, z] = start,
      k = 0.56
    const steps = Math.round(radius * 0.6)
    for (let j = 1; j <= steps; j++) {
      const u = j / steps,
        angle = 2 * Math.PI * u
      mile.points.push([
        x + shift * u * u * (3 - 2 * u),
        y + radius * (1 - Math.cos(angle) + 0.5 * k * Math.sin(angle) ** 2),
        z + radius * (Math.sin(angle) + k * (angle / 2 + Math.sin(2 * angle) / 4)),
      ])
    }
    return [start, mile.points.at(-1)]
  }
  const first = verticalLoop(346, 54)
  for (let j = 1; j <= 32; j++) mile.points.push([54, 3, first[1][2] + 16.25 * j])
  const second = verticalLoop(188, 46)
  const far = second[1][2]
  mile.bend([100, 3, far + 176], [234, 159, far + 310], [410, 159, far + 310], 32)
  mile.bend([586, 159, far + 310], [720, 12, far + 176], [720, 12, far], 32)
  mile.bend([720, 12, far - 127], [720, 130, 2295], [720, 130, 2160], 24)
  mile.bend([720, 130, 2025], [720, 9, 1980], [720, 9, 1840], 24)
  const barrel = floatHill(mile, 83, 720, 1380, 253, 165, -1, 113, [912, 12, 113])
  mile.bend([720, 12, 758], [720, 145, 650], [720, 145, 497], 24)
  mile.bend([720, 145, 344], [720, 28, 265], [720, 28, 110], 24)
  mile.bend([720, 28, -93], [564, 91, -250], [360, 91, -250], 32)
  mile.bend([156, 91, -250], [0, 3, -160], [0, 3, -49], 32)
  const stratos = track(
    'Stratos',
    'stratos',
    1050,
    -730,
    0x00bfd4,
    0xdbffff,
    83,
    mile.points,
    [
      [lip, base, 'Mile dive'],
      [...first, 'Thunder loop'],
      [...second, 'Lightning loop'],
      [...barrel, 'Zero-G roll'],
    ],
    { summit, brakeLen: 520, glow: 0x9fffff, inversions: 3, twists: [barrel] },
  )
  stratos.mats.body = 0x153b51
  return [red, bolt, lake, abyss, recoil, orbit, comet, eclipse, stratos]
}

/** The hills behind the experience trail, on a sheet of 1600 by 1000. Heights follow the approved screen. */
type Point = [number, number]

const trail: Point[] = [
  [-10, 849], [60, 833], [100, 822], [153, 811], [196, 818], [250, 807], [300, 794], [345, 777], [420, 766], [470, 752], [520, 736], [560, 717], [600, 690], [642, 652], [690, 639], [740, 621], [790, 594],
  [830, 563], [872, 557], [905, 563], [942, 547], [990, 537], [1040, 514], [1090, 495], [1130, 485], [1190, 458], [1240, 428], [1262, 411], [1310, 383], [1345, 372], [1380, 345], [1415, 314], [1450, 299], [1490, 308], [1530, 310], [1562, 292], [1585, 275], [1610, 278],
]
const middle: Point[] = [
  [-10, 737], [40, 724], [90, 696], [135, 708], [180, 682], [225, 676], [262, 632], [300, 596], [352, 577], [400, 569], [440, 528], [500, 499], [560, 497], [600, 480], [660, 488], [710, 446], [770, 406], [815, 402], [842, 372], [880, 356], [912, 320], [960, 314],
  [1000, 270], [1040, 226], [1056, 219], [1080, 240], [1104, 262], [1140, 238], [1180, 252], [1224, 274], [1280, 300], [1360, 318], [1420, 356], [1500, 372], [1610, 356],
]
const back: Point[] = [
  [-10, 640], [22, 612], [60, 605], [80, 598], [125, 598], [156, 574], [180, 533], [207, 514], [232, 519], [258, 532], [285, 519], [312, 518], [356, 528], [374, 522], [405, 490], [445, 467], [472, 470], [512, 477], [532, 468], [566, 436], [605, 412], [640, 418], [682, 421],
  [702, 400], [735, 352], [756, 341], [790, 344], [830, 297], [856, 277], [882, 278], [914, 290], [942, 280], [962, 266], [992, 255], [1030, 261], [1066, 236], [1100, 236], [1132, 230], [1160, 240], [1205, 214], [1225, 202], [1250, 226], [1290, 237], [1330, 235], [1352, 225], [1370, 227], [1386, 245],
  [1420, 250], [1450, 272], [1474, 293], [1500, 270], [1530, 247], [1562, 262], [1585, 262], [1610, 238],
]

/** A smooth line through the points, with a little unevenness so it does not look drawn with a ruler. */
function line(points: Point[], rough = 0): string {
  const dense: Point[] = []
  for (let i = 0; i < points.length - 1; i++) {
    const [p0, p1, p2, p3] = [points[Math.max(0, i - 1)]!, points[i]!, points[i + 1]!, points[Math.min(points.length - 1, i + 2)]!]
    const parts = Math.max(1, Math.round((p2[0] - p1[0]) / 11))
    for (let k = 0; k < parts; k++) {
      const t = k / parts
      const at = (a: number, b: number, c: number, d: number) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t)
      const x = at(p0[0], p1[0], p2[0], p3[0])
      dense.push([x, at(p0[1], p1[1], p2[1], p3[1]) + rough * (Math.sin(x * 0.21) + 0.7 * Math.sin(x * 0.37 + 2) + 0.5 * Math.sin(x * 0.083 + 1))])
    }
  }
  dense.push(points[points.length - 1]!)
  const r = (v: number) => Math.round(v * 10) / 10
  return dense.map(([x, y], i) => `${i ? 'L' : 'M'}${r(x)} ${r(y)}`).join('')
}

const hill = (edge: string) => `${edge}V1010H-10Z`

/** Height of the trail at x, so a tent stands on the ground. */
export function ground(x: number): number {
  const i = trail.findIndex((p) => p[0] > x)
  const [a, b] = [trail[i - 1]!, trail[i]!]
  return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0])
}

const [first, last] = [trail[0]!, trail[trail.length - 1]!]

function cut(from: number, to: number): Point[] {
  const points = trail.filter(([x]) => x > from && x < to)
  return [from <= first[0] ? first : [from, ground(from)], ...points.filter((p) => p !== first), ...(to < last[0] ? [[to, ground(to)] as Point] : [])]
}

export const backRidge = line(back, 0.5)
export const middleRidge = line(middle, 0.5)
export const backHill = hill(backRidge)
export const middleHill = hill(middleRidge)
export const frontHill = hill(line(trail, 0.6))
export const walked = (to: number) => line(cut(-10, to), 0.6)
export const ahead = (from: number) => line(cut(from, 1610), 0.6)

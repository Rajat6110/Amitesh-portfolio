// Ridge lines traced from the approved daylight screen (1600 x 1000).
// Each entry is [screen x, screen y, depth]. Depth is the only invented value:
// it says how far away the ridge stands, so the flat picture becomes a place.
import { readFileSync } from 'node:fs'
import { makeNoise } from '../../three/terrain/noise.ts'

const scene = JSON.parse(readFileSync(new URL('../../three/terrain/scene.json', import.meta.url)))
export const skyline = JSON.parse(readFileSync(new URL('./skyline.json', import.meta.url)))
export { scene }

const { focal, cx, cy } = scene.frame
export const project = (x, y, d) => [cx + (x / d) * focal, cy - ((y - scene.eye) / d) * focal]
export const unproject = (sx, sy, d) => [((sx - cx) / focal) * d, scene.eye - ((sy - cy) / focal) * d]

/** `sky` spans follow the traced skyline pixel by pixel. */
const LINES = [
  { name: 'far left range', sky: [0, 246], seed: 3,
    pts: [[-190, 560, 12.4], [-120, 545, 12.5], [-60, 566, 12.6], [0, 581, 12.6], [70, 533, 12.3], [110, 566, 12.7], [170, 552, 12.9], [236, 533, 12.7], [262, 546, 12.6], [300, 560, 12.7], [350, 580, 12.9]] },
  { name: 'left horn', sky: [290, 366], seed: 5,
    pts: [[232, 590, 11.2], [262, 562, 11.1], [290, 536, 11.0], [320, 505, 10.8], [345, 540, 10.9], [366, 573, 11.0], [392, 604, 11.2]] },
  { name: 'left massif', sky: [368, 545], seed: 7,
    pts: [[352, 600, 10.6], [368, 573, 10.5], [400, 534, 10.4], [438, 503, 10.1], [464, 536, 10.2], [500, 560, 10.4], [522, 600, 10.5], [546, 649, 10.6], [566, 690, 10.8]] },
  { name: 'near left ridge', sky: [250, 288], seed: 11,
    pts: [[104, 742, 7.0], [136, 706, 7.1], [168, 674, 7.2], [200, 640, 7.3], [224, 606, 7.4], [240, 575, 7.45], [256, 549, 7.5], [272, 535, 7.5], [284, 548, 7.55], [300, 577, 7.6], [322, 602, 7.6], [346, 622, 7.6], [372, 640, 7.55], [402, 656, 7.5], [440, 669, 7.4], [480, 663, 7.4], [512, 656, 7.45], [546, 649, 7.5]] },
  { name: 'middle hill', sky: [546, 664], seed: 13,
    pts: [[546, 649, 7.5], [572, 632, 7.6], [596, 620, 7.65], [618, 604, 7.7], [640, 606, 7.7], [664, 608, 7.75], [690, 620, 7.8], [716, 634, 7.9], [748, 642, 8.0], [776, 640, 8.1], [802, 636, 8.2], [828, 606, 8.4], [852, 609, 8.5], [868, 606, 8.6]] },
  { name: 'middle back range', sky: [664, 872], seed: 17,
    pts: [[640, 622, 11.0], [664, 600, 11.0], [676, 588, 11.0], [700, 580, 10.9], [736, 556, 10.8], [760, 556, 10.8], [778, 535, 10.6], [800, 561, 10.7], [826, 578, 10.9], [860, 551, 11.0], [872, 552, 11.1], [892, 541, 11.2], [906, 552, 11.3], [930, 580, 11.4]] },
  { name: 'main massif', sky: [904, 1084], seed: 19,
    pts: [[866, 607, 8.7], [880, 575, 8.8], [892, 553, 8.9], [912, 536, 8.95], [926, 496, 8.95], [942, 528, 9.05], [958, 544, 9.15], [994, 517, 9.2], [1018, 504, 9.2], [1036, 504, 9.1], [1056, 466, 9.0], [1072, 455, 8.95], [1084, 470, 9.05]] },
  { name: 'saddle', seed: 23,
    pts: [[1084, 470, 9.05], [1100, 484, 9.2], [1120, 516, 9.4], [1148, 508, 9.5], [1168, 494, 9.5], [1184, 456, 9.45]] },
  { name: 'summit', sky: [1184, 1306], seed: 29,
    pts: [[1184, 456, 9.45], [1202, 426, 9.35], [1216, 448, 9.4], [1226, 437, 9.4], [1235, 446, 9.45], [1244, 436, 9.4], [1260, 464, 9.45], [1278, 486, 9.5], [1292, 534, 9.5], [1304, 562, 9.45], [1318, 586, 9.4], [1340, 594, 9.4], [1358, 594, 9.3], [1376, 582, 9.15], [1390, 560, 9.0]] },
  { name: 'right peak', sky: [1396, 1599], seed: 31,
    pts: [[1390, 560, 9.0], [1402, 530, 8.8], [1424, 482, 8.6], [1442, 458, 8.5], [1458, 452, 8.4], [1480, 480, 8.5], [1504, 521, 8.8], [1520, 522, 9.0], [1540, 508, 9.1], [1568, 477, 9.0], [1594, 519, 9.2], [1640, 532, 9.4], [1690, 500, 9.4], [1740, 540, 9.6], [1810, 556, 9.8]] },
  { name: 'back horn', sky: [1088, 1176], seed: 37,
    pts: [[1078, 520, 12.0], [1096, 504, 12.0], [1116, 496, 12.0], [1132, 478, 11.9], [1145, 477, 11.9], [1158, 442, 11.7], [1172, 466, 11.8], [1186, 478, 11.9], [1206, 500, 12.1]] },
  { name: 'back right range', sky: [1298, 1390], seed: 41,
    pts: [[1270, 560, 13.0], [1296, 538, 13.0], [1312, 529, 12.9], [1332, 522, 12.8], [1360, 535, 12.9], [1380, 546, 13.0], [1392, 553, 13.0], [1416, 566, 13.1]] },
  { name: 'front spur', seed: 43,
    pts: [[800, 689, 7.2], [822, 664, 7.3], [842, 648, 7.35], [862, 647, 7.35], [884, 664, 7.3], [906, 681, 7.25], [948, 697, 7.2], [990, 690, 7.15], [1028, 668, 7.1], [1060, 655, 7.05], [1088, 650, 7.0], [1114, 660, 6.95], [1140, 677, 6.85], [1184, 708, 6.7], [1232, 728, 6.55], [1272, 732, 6.5], [1300, 720, 6.5], [1322, 722, 6.5], [1348, 714, 6.45], [1380, 740, 6.3], [1430, 752, 6.15], [1480, 765, 6.0], [1540, 791, 5.8], [1600, 821, 5.6], [1680, 858, 5.4]] },
  // Out of frame on the right. Its long shadow keeps the foreground dark, as in the design.
  { name: 'offstage ridge', seed: 53,
    pts: [[2330, 560, 3.6], [2130, 470, 4.4], [1960, 500, 5.1], [1880, 460, 5.9], [1830, 540, 6.6]].reverse() },
  { name: 'front left swell', seed: 47,
    pts: [[-150, 748, 6.0], [-60, 738, 6.0], [0, 731, 6.0], [64, 717, 6.05], [138, 705, 6.1], [196, 713, 6.05], [262, 729, 5.95], [336, 748, 5.8], [420, 768, 5.6], [500, 786, 5.45]] },
]

/** Crest samples in world space: [x, y, depth, steepness]. */
export function crestSamples(step = 2) {
  const out = []
  for (const line of LINES) {
    const { noise, fbm } = makeNoise(line.seed)
    const pts = line.pts
    const start = pts[0][0]
    const end = pts[pts.length - 1][0]
    const samples = []
    for (let sx = start; sx <= end; sx += step) {
      let k = 0
      while (k < pts.length - 2 && pts[k + 1][0] < sx) k++
      const [x0, y0, d0] = pts[k]
      const [x1, y1, d1] = pts[k + 1]
      const t = Math.min(1, Math.max(0, (sx - x0) / (x1 - x0)))
      const inSky = line.sky && sx >= line.sky[0] && sx <= line.sky[1]
      // Traced pixels where the ridge is the skyline, drawn detail where it is not.
      const sy = inSky
        ? skyline[Math.min(1599, Math.max(0, Math.round(sx)))]
        : y0 + (y1 - y0) * t + fbm(sx * 0.05, line.seed, 3) * 5
      // Ridges wander towards and away from the viewer, like real ones.
      const d = d0 + (d1 - d0) * t + noise(sx * 0.021, line.seed * 3.1) * 0.2 + noise(sx * 0.075, 4.2) * 0.05
      const [x, y] = unproject(sx, sy, d)
      samples.push([x, y, d, 0])
    }
    for (let i = 0; i < samples.length; i++) {
      const a = samples[Math.max(0, i - 3)]
      const b = samples[Math.min(samples.length - 1, i + 3)]
      let steep = 0
      for (const o of [a, b]) {
        const run = Math.hypot(o[0] - samples[i][0], o[2] - samples[i][2])
        if (run > 0) steep = Math.max(steep, (samples[i][1] - o[1]) / run)
      }
      samples[i][3] = steep
    }
    out.push({ name: line.name, samples })
  }
  return out
}

import { projects } from '@/content/projects'
import { skillGroups } from '@/content/skills'
import type { SkillGroupId } from '@/content/types'
import { contourPaths } from '@/lib/contours'
import type { Point } from '@/lib/landscape'
import { projectsWith } from '@/lib/order'
import { makeNoise } from '@/three/terrain/noise'

/** The map is drawn on a sheet of 1600 by 770. */
export const sheet = { width: 1600, height: 770 }

const names: Record<SkillGroupId, Point> = {
  agents: [800, 217],
  ml: [1238, 203],
  data: [668, 540],
  ops: [1030, 563],
  delivery: [1392, 543],
}

const spots: Record<string, Point> = {
  langgraph: [851, 146],
  agents: [690, 158],
  evals: [928, 258],
  grounding: [716, 294],
  tools: [860, 318],

  text: [1118, 146],
  sklearn: [1290, 152],
  xgboost: [1108, 258],
  forecasting: [1312, 270],
  anomaly: [1434, 238],
  explain: [1212, 304],
  imbalance: [1236, 108],
  recommend: [1404, 312],

  sql: [560, 497],
  python: [738, 488],
  pandas: [790, 588],
  powerbi: [580, 616],
  eda: [690, 642],
  maps: [506, 570],
  kpi: [650, 440],

  docker: [924, 522],
  aws: [1120, 510],
  fastapi: [1022, 498],
  tests: [938, 622],
  ci: [1132, 612],
  redis: [1050, 652],

  react: [1300, 494],
  demos: [1466, 492],
  approval: [1420, 610],
  reports: [1290, 604],
  streamlit: [1390, 666],
}

export interface MapSkill {
  id: string
  name: string
  group: SkillGroupId
  count: number
  at: Point
}

export const mapSkills: MapSkill[] = skillGroups.flatMap((group) =>
  group.skills.map(({ id, name }) => {
    const at = spots[id]
    if (!at) throw new Error(`The skill "${id}" has no place on the map`)
    return { id, name, group: group.id, count: projectsWith(projects, id).length, at }
  }),
)

export const mapNames = skillGroups.map(({ id, name }) => ({ id, name, at: names[id] }))

const { noise } = makeNoise(31)

/** Every project adds the same amount of ground around the skills it used. */
function height(x: number, y: number): number {
  const bump = (cx: number, cy: number, sx: number, sy: number) => Math.exp(-(((x - cx) / sx) ** 2) - ((y - cy) / sy) ** 2)
  let h = 0
  for (const skill of mapSkills) {
    const [nx, ny] = names[skill.group]
    // Pulled towards the middle of its group, so five hills appear and not thirty.
    h += skill.count ** 0.75 * (0.075 * bump(skill.at[0], skill.at[1], 88, 66) + 0.04 * bump(nx, ny, 170, 105))
  }
  const rough = 0.085 * noise(x / 150 + 5, y / 150 + 3) + 0.045 * noise(x / 62, y / 62 + 9) + 0.016 * noise(x / 26 + 7, y / 26)
  // The low ground around the hills. It stays clear of the words on the left.
  const south = 1 / (1 + Math.exp(-(y - 420) / 26))
  const plain = 0.2 * Math.exp(-(((x - 1090 + 85 * south) / (590 + 45 * south)) ** 6) - ((y - 368) / 372) ** 6)
  return h + plain + rough * (0.35 + Math.min(1, h * 2 + plain * 3))
}

const step = 0.056
const levels = Array.from({ length: 24 }, (_, i) => 0.1 + i * step)

/** Drawn once, while the site is built. */
export const mapLines = contourPaths(height, { ...sheet, cell: 9, levels, margin: 18 }).map((line, i) => ({ ...line, strong: i % 4 === 0 }))

export type RoleId = 'ai' | 'aiml' | 'ml' | 'ds' | 'fde' | 'da'

export interface Role {
  id: RoleId
  title: string
  /** Replaces the sentence under the headline when this role is chosen. */
  summary: string
  /** The three projects shown first, best first. */
  featured: [string, string, string]
  /** Project categories in the order this role cares about. */
  categories: Category[]
  /** Skill groups in the order this role cares about. */
  skills: SkillGroupId[]
}

export type Category = 'Agents' | 'Machine learning' | 'Analytics' | 'Products'

export type SkillGroupId = 'agents' | 'ml' | 'data' | 'ops' | 'delivery'

export interface DiagramNode {
  id: string
  title: string
  note: string
  /** Centre of the box: 0 to 100 across, and row 0, 1 or 2. */
  at: [number, number]
}

export interface Diagram {
  /** One sentence that says what the picture shows. */
  caption: string
  nodes: DiagramNode[]
  /** The boxes one request passes through, in order. Drawn in orange. */
  path: string[]
  /** Side routes, drawn as dashed lines. */
  side: [string, string][]
}

export interface Shot {
  /** File name in /public/work, without the size. */
  name: string
  alt: string
  caption: string
}

export interface Project {
  slug: string
  name: string
  /** One line for the list. */
  line: string
  category: Category
  year: string
  /** Short answers for the featured scene. */
  problem: string
  built: string
  result: string
  /** The case study. */
  study: {
    problem: string[]
    approach: { title: string; text: string }[]
    result: string[]
    change: string[]
  }
  diagram: Diagram
  links: { live?: string; code?: string; video?: string }
  /** Shown next to the live link, for example when a free server has to wake up. */
  liveNote?: string
  /** Shown near the title when the project needs context. */
  note?: string
  stack: string[]
  skills: string[]
  shots?: Shot[]
}

export interface Camp {
  id: string
  role: string
  place: string
  dates: string
  points: string[]
  used?: string[]
}

export interface Certificate {
  name: string
  issuer: string
  date: string
  /** Link to the certificate. Leave as null until you have one: no link is shown. */
  proof: string | null
}

export interface Layer {
  id: string
  name: string
  topics: string
  notebooks: number
  lines: number
  repo: string
}

/** Entries marked `sample` stand in until real ones are added. They are never published. */
interface Sample {
  sample?: true
}

export interface Book extends Sample {
  title: string
  author: string
  shelf: 'read' | 'next'
  /** The one idea worth keeping. */
  idea?: string
  /** Spine colour, thickness in px and height in px. */
  spine: { color: string; width: number; height: number }
}

export interface Article extends Sample {
  title: string
  about: string
  status: 'Idea' | 'Drafting' | 'Published'
  href?: string
}

export interface Trek extends Sample {
  name: string
  region: string
  altitude: number | null
  when: string
  memory: string
  photo?: { src: string; alt: string }
  /** Where the pin sits on the map: 0 to 100 across and down. */
  at: [number, number]
  planned?: true
}

export interface SideProject {
  name: string
  /** What it is, in three or four words. */
  line: string
  text: string
  /** What lies on the desk above it. Without one, it gets a small hill of its own. */
  object?: 'map' | 'book'
  href: string
}

export interface Hobby extends Sample {
  name: string
  line: string
}

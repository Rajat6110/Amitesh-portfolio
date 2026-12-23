import { describe, expect, it } from 'vitest'
import { projects } from '@/content/projects'
import { defaultFeatured, roles } from '@/content/roles'
import { skillGroups } from '@/content/skills'
import { contourAreas, contourPaths } from '@/lib/contours'
import { descend, loss, start } from '@/lib/landscape'
import { featuredFor, filters, matches, orderGroups, orderProjects, projectsWith } from '@/lib/order'

const role = (id: string) => roles.find((r) => r.id === id)!

describe('choosing a role', () => {
  it('shows the chosen projects first and keeps all the others', () => {
    for (const r of roles) {
      const ordered = orderProjects(projects, r)
      expect(ordered.slice(0, 3).map((p) => p.slug)).toEqual(r.featured)
      expect([...ordered].sort()).toHaveLength(projects.length)
      expect(new Set(ordered)).toEqual(new Set(projects))
    }
  })

  it('then sorts by the kind of work the role cares about', () => {
    const rest = orderProjects(projects, role('da')).slice(3).map((p) => p.category)
    const first = (category: string) => rest.indexOf(category as (typeof rest)[number])
    expect(rest).toEqual([...rest].sort((a, b) => role('da').categories.indexOf(a) - role('da').categories.indexOf(b)))
    expect(first('Machine learning')).toBeLessThan(first('Products'))
  })

  it('changes nothing when no role is chosen', () => {
    expect(orderProjects(projects, null)).toBe(projects)
    expect(orderGroups(skillGroups, null)).toBe(skillGroups)
    expect(featuredFor(projects, null, defaultFeatured).map((p) => p.slug)).toEqual(defaultFeatured)
  })

  it('moves the right skills to the top', () => {
    expect(orderGroups(skillGroups, role('ds')).map((g) => g.id)).toEqual(role('ds').skills)
  })

  it('says so when a project is missing', () => {
    expect(() => featuredFor(projects, null, ['no-such-project'])).toThrow('no-such-project')
  })
})

describe('filters', () => {
  it('all find something, and "Live now" only finds projects with a live link', () => {
    for (const filter of filters) expect(projects.some((p) => matches(p, filter)), filter).toBe(true)
    for (const p of projects) expect(matches(p, 'Live now')).toBe(Boolean(p.links.live))
  })

  it('finds the projects behind a skill', () => {
    expect(projectsWith(projects, 'xgboost').length).toBeGreaterThan(0)
    expect(projectsWith(projects, 'cobol')).toEqual([])
  })
})

describe('the gradient descent in About', () => {
  it('ends at the lowest point of the map, as the label says', () => {
    let best = { u: 0, v: 0, value: Infinity }
    for (let u = -1.5; u <= 1.5; u += 0.01) for (let v = -1.3; v <= 1.3; v += 0.01) if (loss(u, v) < best.value) best = { u, v, value: loss(u, v) }
    const path = descend(start)
    const [u, v] = path[path.length - 1]!
    expect(Math.hypot(u - best.u, v - best.v)).toBeLessThan(0.05)
    expect(path.length).toBeLessThan(40)
  })
})

describe('contour lines', () => {
  const hill = (x: number, y: number) => 1 - Math.hypot(x - 200, y - 150) / 100
  const sheet = { width: 400, height: 300, cell: 10, levels: [0.25, 0.5, 2] }

  it('draw a ring at the right distance from the top', () => {
    const [low, middle, none] = contourPaths(hill, sheet)
    const distances = (d: string) => [...d.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map(([, x, y]) => Math.hypot(Number(x) - 200, Number(y) - 150))
    for (const r of distances(low!.d)) expect(r).toBeCloseTo(75, -1)
    for (const r of distances(middle!.d)) expect(r).toBeCloseTo(50, -1)
    expect(none!.d).toBe('')
  })

  it('fill closed shapes', () => {
    expect(contourAreas(hill, sheet)[0]!.d).toMatch(/^M.*Z$/)
  })
})

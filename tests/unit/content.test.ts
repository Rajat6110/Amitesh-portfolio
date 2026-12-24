import { existsSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { articles } from '@/content/articles'
import { books } from '@/content/books'
import { certifications } from '@/content/certifications'
import { hobbies, sideProjects } from '@/content/hobbies'
import { layers } from '@/content/learnings'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { defaultFeatured, roles } from '@/content/roles'
import sizes from '@/content/shots.json'
import { skillGroups } from '@/content/skills'
import { treks } from '@/content/treks'
import { visible } from '@/lib/samples'
import { slabIds } from '@/three/core/layout'

const slugs = projects.map((p) => p.slug)
const skillIds = skillGroups.flatMap((g) => g.skills.map((s) => s.id))

describe('projects', () => {
  it('have their own address', () => {
    expect(new Set(slugs).size).toBe(slugs.length)
    for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9-]+$/)
  })

  it.each(projects)('$name has a diagram that holds together', ({ diagram }) => {
    const ids = diagram.nodes.map((n) => n.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of [...diagram.path, ...diagram.side.flat()]) expect(ids).toContain(id)
    // Every box is on the lit path or tied to it by a dashed line.
    for (const id of ids) expect([...diagram.path, ...diagram.side.flat()]).toContain(id)
  })

  it.each(projects)('$name points only to things that exist', ({ skills, links, shots = [] }) => {
    for (const id of skills) expect(skillIds).toContain(id)
    for (const link of Object.values(links)) expect(link).toMatch(/^https:\/\//)
    for (const { name, alt } of shots) {
      expect(sizes).toHaveProperty(name)
      expect(existsSync(`public/work/${name}.webp`), name).toBe(true)
      expect(alt.length).toBeGreaterThan(20)
    }
  })

  it.each(projects)('$name counts as a live demo on the skill map only when it has one', ({ links, skills }) => {
    expect(skills.includes('demos')).toBe(Boolean(links.live))
  })

  it.each(projects.filter((p) => p.links.live?.endsWith('.onrender.com')))('$name says that its free server needs a moment to wake up', ({ liveNote }) => {
    expect(liveNote).toContain('the first load can take about a minute')
  })
})

describe('the rest of the content', () => {
  it('gives every role three different projects and every category and skill group', () => {
    for (const role of [...roles, { ...roles[0]!, id: 'nobody', featured: defaultFeatured }]) {
      expect(new Set(role.featured).size).toBe(3)
      for (const slug of role.featured) expect(slugs).toContain(slug)
      expect(new Set(role.categories).size).toBe(4)
      expect([...role.skills].sort()).toEqual(skillGroups.map((g) => g.id).sort())
    }
  })

  it('lists no skill without a project behind it', () => {
    for (const id of skillIds) expect(projects.some((p) => p.skills.includes(id)), id).toBe(true)
  })

  it('has a 3D layer for every learning', () => {
    expect(layers.map((l) => l.id)).toEqual(slabIds)
    for (const id of slabIds) expect(existsSync(`public/core/${id}.webp`), id).toBe(true)
  })

  it('has a resume to download and a project to work on', () => {
    expect(existsSync(`public${profile.resume}`)).toBe(true)
    expect(slugs).toContain(profile.about.now.project)
  })

  it('shows a certificate link only when there is one', () => {
    for (const { proof } of certifications) if (proof !== null) expect(proof).toMatch(/^https:\/\//)
  })

  it('names only photos that are there', () => {
    for (const photo of [profile.about.photo, ...treks.map((trek) => trek.photo)]) {
      if (!photo) continue
      expect(existsSync(`public${photo.src}`), photo.src).toBe(true)
      expect(photo.alt.length, `alt of ${photo.src}`).toBeGreaterThan(10)
    }
  })

  it('never publishes a sample', () => {
    const lists: { sample?: true }[][] = [books, articles, treks, hobbies]
    for (const list of lists) {
      expect(visible(list, false).some((entry) => 'sample' in entry)).toBe(false)
      expect(visible(list, true)).toHaveLength(list.length)
    }
    expect(sideProjects.length).toBeGreaterThan(0)
  })
})

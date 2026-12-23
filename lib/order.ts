import type { Category, Project, Role, SkillGroupId } from '@/content/types'

type Listed = Pick<Project, 'slug' | 'category' | 'links' | 'skills'>

/** The three projects shown first for a role, or for everyone when no role is chosen. */
export function featuredFor<T extends Listed>(projects: T[], role: Role | null, fallback: string[]): T[] {
  return (role?.featured ?? fallback).map((slug) => {
    const project = projects.find((p) => p.slug === slug)
    if (!project) throw new Error(`No project with the slug "${slug}"`)
    return project
  })
}

/** A role moves its own kind of work to the top of the list. */
export function orderProjects<T extends Listed>(projects: T[], role: Role | null): T[] {
  if (!role) return projects
  const featured = (p: T) => role.featured.indexOf(p.slug) + 1 || 99
  const kind = (p: T) => role.categories.indexOf(p.category)
  return [...projects].sort((a, b) => featured(a) - featured(b) || kind(a) - kind(b))
}

export function orderGroups<T extends { id: SkillGroupId }>(groups: T[], role: Role | null): T[] {
  if (!role) return groups
  const rank = (id: SkillGroupId) => role.skills.indexOf(id)
  return [...groups].sort((a, b) => rank(a.id) - rank(b.id))
}

export type Filter = 'All projects' | Category | 'Live now'

export const filters: Filter[] = ['All projects', 'Agents', 'Machine learning', 'Analytics', 'Products', 'Live now']

export function matches(project: Listed, filter: Filter) {
  if (filter === 'All projects') return true
  if (filter === 'Live now') return Boolean(project.links.live)
  return project.category === filter
}

/** Projects that used a skill, in the order they are listed. */
export const projectsWith = <T extends Listed>(projects: T[], skill: string): T[] => projects.filter((p) => p.skills.includes(skill))

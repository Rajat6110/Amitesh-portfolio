export type Mode = 'professional' | 'personal'

export interface NavLink {
  label: string
  /** The section this link jumps to. */
  id: string
  page: '/' | '/personal'
  /** Left out of the bar on wide screens, where it would crowd the others. */
  menuOnly?: boolean
}

export const professionalNav: NavLink[] = [
  { label: 'About', id: 'about', page: '/', menuOnly: true },
  { label: 'Projects', id: 'projects', page: '/' },
  { label: 'My learnings', id: 'learnings', page: '/' },
  { label: 'Experience', id: 'experience', page: '/' },
  { label: 'Skills', id: 'skills', page: '/' },
  { label: 'Certifications', id: 'certifications', page: '/' },
  { label: 'Contact', id: 'contact', page: '/' },
]

export const modeOf = (path: string): Mode => (path.startsWith('/personal') ? 'personal' : 'professional')

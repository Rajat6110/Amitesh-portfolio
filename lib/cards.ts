import type { Project } from '@/content/types'

/** What the project list and the featured scenes need. The long case study text stays on its own page. */
export type Card = Omit<Project, 'study' | 'shots'> & {
  /** File name of the first picture. */
  shot?: string
}

export const toCard = ({ study: _study, shots, ...card }: Project): Card => ({ ...card, ...(shots?.[0] && { shot: shots[0].name }) })

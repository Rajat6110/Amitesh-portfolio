import type { Project } from '@/content/types'

/** What the project list and the featured scenes need. The long case study text stays on its own page. */
export type Card = Omit<Project, 'study' | 'shots'>

export const toCard = ({ study: _study, shots: _shots, ...card }: Project): Card => card

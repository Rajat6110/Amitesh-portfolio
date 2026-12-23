import type { Hobby } from './types'

/** Sample hobbies from the approved design. Replace them and delete `sample: true`. */
export const hobbies: Hobby[] = [
  { sample: true, name: 'Photography', line: 'One line about it' },
  { sample: true, name: 'Chess', line: 'One line about it' },
  { sample: true, name: 'Cooking', line: 'One line about it' },
  { sample: true, name: 'Your hobby', line: 'One line about it' },
]

/** Small apps built for fun. These are real, so they are always shown. */
export const sideProjects = [
  { name: 'NotThereYet', line: 'A travel diary', href: 'https://github.com/Rajat6110/NotThereYet' },
  { name: 'After the Book', line: 'A reading journal', href: 'https://github.com/Rajat6110/After-the-book' },
]

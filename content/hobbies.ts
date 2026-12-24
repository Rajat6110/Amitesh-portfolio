import type { Hobby, SideProject } from './types'

/** Sample hobbies from the approved design. Replace them and delete `sample: true`. */
export const hobbies: Hobby[] = [
  { sample: true, name: 'Photography', line: 'One line about it' },
  { sample: true, name: 'Chess', line: 'One line about it' },
  { sample: true, name: 'Cooking', line: 'One line about it' },
  { sample: true, name: 'Your hobby', line: 'One line about it' },
]

/** Small apps built for fun. These are real, so they are always shown. */
export const sideProjects: SideProject[] = [
  {
    name: 'NotThereYet',
    line: 'A travel diary',
    text: 'One owner’s record of places, people and everything in between. Its map knows two kinds of places: been, and next.',
    object: 'map',
    href: 'https://github.com/Rajat6110/NotThereYet',
  },
  {
    name: 'After the Book',
    line: 'A reading journal',
    text: 'For the books you read, the sentences you want to carry and what stayed with you. It lives in your own browser, with no account and no database.',
    object: 'book',
    href: 'https://github.com/Rajat6110/After-the-book',
  },
]

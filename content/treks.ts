import type { Trek } from './types'

/**
 * Sample treks from the approved design. Replace them and delete `sample: true`.
 * `npm run photo -- summit.jpg` prepares a photo and says what to add for it.
 * `at` is the pin's place on the map in percent: across, then down. Between 25 and 75 it always rests clear of the photo.
 */
export const treks: Trek[] = [
  { sample: true, name: 'First trek', region: 'Region', altitude: 4200, when: 'Month and year', memory: 'Your photo and favourite moment.', at: [50, 43.6] },
  { sample: true, name: 'Second trek', region: 'Region', altitude: 3100, when: 'Month and year', memory: 'Your photo and favourite moment.', at: [31.4, 57.8] },
  { sample: true, name: 'Third trek', region: 'Region', altitude: 2650, when: 'Month and year', memory: 'Your photo and favourite moment.', at: [69.4, 75] },
  { sample: true, name: 'Next: the one on your list', region: 'Region', altitude: null, when: 'Planned', memory: 'Why this one is next.', planned: true, at: [69.3, 56.4] },
]

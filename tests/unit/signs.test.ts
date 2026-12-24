import { describe, expect, test } from 'vitest'
import { layers } from '@/content/learnings'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { signFor } from '@/lib/signs'

describe('the sign on a button says what a press does', () => {
  test.each([
    ['#projects', 'trail'],
    ['/projects/aftermath', 'trail'],
    ['/personal', 'trail'],
    // From everywhere else, the home page is the way back.
    ['/', 'back'],
    ['/#projects', 'back'],
    [`mailto:${profile.email}`, 'mail'],
    [profile.phone.href, 'phone'],
    [profile.github.href, 'github'],
    [profile.linkedin.href, 'linkedin'],
    ['https://www.youtube.com/watch?v=1', 'play'],
    ['https://youtu.be/1', 'play'],
    ['https://example.com/', 'out'],
    // The name of another site somewhere in the address does not count.
    ['https://example.com/github.com', 'out'],
    ['https://notgithub.com/', 'out'],
  ])('%s gets %s', (href, sign) => expect(signFor(href)).toBe(sign))

  test('a file that is saved gets its own sign', () => {
    expect(signFor(profile.resume, true)).toBe('download')
    // The same file can also open in a tab of its own.
    expect(signFor(profile.resume)).toBe('out')
  })

  test('every link of a project gets the right one', () => {
    for (const { name, links } of projects) {
      if (links.live) expect(signFor(links.live), name).toBe('out')
      if (links.code) expect(signFor(links.code), name).toBe('github')
      if (links.video) expect(signFor(links.video), name).toBe('play')
    }
    for (const { name, repo } of layers) expect(signFor(repo), name).toBe('github')
  })
})

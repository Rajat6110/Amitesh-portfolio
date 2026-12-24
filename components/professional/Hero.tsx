'use client'

import { Fragment } from 'react'
import Link from 'next/link'
import { stage } from '@/components/stage/stage'
import { ButtonLink } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Lit } from '@/components/ui/Lit'
import { Moving } from '@/components/ui/Moving'
import { MountainView } from '@/components/ui/Scene'
import { profile } from '@/content/profile'
import { roles } from '@/content/roles'
import type { RoleId } from '@/content/types'
import type { Card } from '@/lib/cards'
import { chooseRole, useRole } from '@/lib/role'

export function Hero({ projects }: { projects: Pick<Card, 'slug' | 'name'>[] }) {
  const current = useRole()
  const role = roles.find((r) => r.id === current)
  const first = role?.featured.map((slug) => projects.find((p) => p.slug === slug)!)

  function choose(id: RoleId | null) {
    chooseRole(id)
    // The mountain answers: a light runs up the trail.
    if (id) stage.play('signal')
  }

  return (
    <section data-window="home" aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <MountainView
        priority
        name="night"
        alt="A mountain before dawn. On the left it is made of points of data, in the middle of a wireframe, and at the top of solid rock in the first sunlight. An orange trail climbs to the summit."
      />
      <div className="full-screen relative flex flex-col">
        <div aria-hidden data-arrive="0" className="shade-home absolute inset-0 -z-10" />
        <div className="wrap flex grow flex-col pb-7 pt-24 sm:pb-11 nav:pt-[max(8rem,14.9svh)]">
          <h1 id="hero-title" data-arrive="1" className="heading type-hero !leading-none">
            {profile.headline.map((line) => (
              <span key={line} className="sm:block sm:whitespace-nowrap">
                {line}{' '}
              </span>
            ))}
          </h1>
          <Lit on={current} aria-live="polite" data-arrive="2" className="type-lede mt-5 max-w-[36rem] text-[#dddcdb] sm:mt-7 sm:min-h-[2lh]">
            {role?.summary ?? profile.sentence}
          </Lit>
          <div data-arrive="3" className="mt-6 flex flex-wrap gap-2.5 sm:mt-[2.1rem] sm:gap-3.5">
            <ButtonLink href="#projects">View projects</ButtonLink>
            <ButtonLink href={profile.resume} look="glass" download>
              {/* On a phone the sign says the rest, so both buttons fit on one line. */}
              <span aria-hidden className="min-[30rem]:hidden">
                Resume
              </span>
              <span className="max-[30rem]:sr-only">Download resume</span>
            </ButtonLink>
          </div>

          <fieldset className="mt-auto pt-12">
            <legend className="sr-only">Roles I can work as</legend>
            <Lit on={current} aria-live="polite" data-arrive="6" className="type-small mb-2.5 text-[#dddcdb] [text-shadow:0_0_7px_#0e0e0f,0_1px_3px_#0e0e0f] max-sm:min-h-[2lh] sm:mb-3">
              {first ? (
                <>
                  Start with{' '}
                  {first.map((project, i) => (
                    <Fragment key={project.slug}>
                      {['', ', ', ' or '][i]}
                      <Link href={`/projects/${project.slug}`} className="py-1 font-semibold text-text underline decoration-accent decoration-[1.5px] underline-offset-4 hover:text-accent">
                        {project.name}
                      </Link>
                    </Fragment>
                  ))}
                  .
                </>
              ) : (
                'I can work as any of these. Choose one to see the work for it first.'
              )}
            </Lit>
            {/* Below lg the limit makes the last two wrap together, so none is left alone in a row. */}
            <Moving>
              <div className="chips flex max-w-[52rem] flex-wrap gap-2 lg:max-w-none">
                {roles.map((r) => (
                  <Chip
                    key={r.id}
                    group="role"
                    on={r.id === current}
                    chosen={current}
                    data-role={r.id}
                    onClick={() => choose(r.id === current ? null : r.id)}
                    className="type-role min-h-11 px-3 sm:min-h-[3.125rem] sm:px-[1.15rem] lg:max-xl:px-3.5"
                  >
                    {r.title}
                  </Chip>
                ))}
              </div>
            </Moving>
          </fieldset>
        </div>
      </div>
      <div aria-hidden className="fade-home" />
    </section>
  )
}

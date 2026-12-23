'use client'

import { ButtonLink } from '@/components/ui/Button'
import { MountainView } from '@/components/ui/Scene'
import { profile } from '@/content/profile'
import { roles } from '@/content/roles'
import { cx } from '@/lib/cx'
import { chooseRole, useRole } from '@/lib/role'

export function Hero() {
  const current = useRole()
  const role = roles.find((r) => r.id === current)

  return (
    <section data-window="home" aria-labelledby="hero-title" className="full-screen relative isolate flex flex-col overflow-hidden">
      <MountainView
        priority
        name="night"
        alt="A mountain before dawn. On the left it is made of points of data, in the middle of a wireframe, and at the top of solid rock in the first sunlight. An orange trail climbs to the summit."
      />
      <div aria-hidden data-arrive="0" className="shade-home absolute inset-0 -z-10" />

      <div className="wrap flex grow flex-col pb-7 pt-24 sm:pb-11 nav:pt-[max(8rem,14.9svh)]">
        <h1 id="hero-title" data-arrive="1" className="heading type-hero !leading-none">
          {profile.headline.map((line) => (
            <span key={line} className="sm:block sm:whitespace-nowrap">
              {line}{' '}
            </span>
          ))}
        </h1>
        <p aria-live="polite" data-arrive="2" className="type-lede mt-5 max-w-[36rem] text-[#dddcdb] sm:mt-7 sm:min-h-[2lh]">
          {role?.summary ?? profile.sentence}
        </p>
        <div data-arrive="3" className="mt-6 flex flex-wrap gap-2.5 sm:mt-[2.1rem] sm:gap-3.5">
          <ButtonLink href="#projects">View projects</ButtonLink>
          <ButtonLink href={profile.resume} look="outline" download>
            Download resume
          </ButtonLink>
        </div>

        <fieldset className="mt-auto pt-12">
          <legend data-arrive="6" className="type-small float-left mb-2.5 w-full text-[#dddcdb] [text-shadow:0_0_7px_#0e0e0f,0_1px_3px_#0e0e0f] sm:mb-3">I can work as any of these. Choose one to see the work for it first.</legend>
          {/* Below lg the limit makes the last two wrap together, so none is left alone in a row. */}
          <div className="clear-both flex max-w-[52rem] flex-wrap gap-2 lg:max-w-none">
            {roles.map((r) => {
              const on = r.id === current
              return (
                <button
                  key={r.id}
                  type="button"
                  data-role={r.id}
                  aria-pressed={on}
                  onClick={() => chooseRole(on ? null : r.id)}
                  className={cx(
                    'type-role min-h-11 rounded-sm border-[1.5px] px-3 transition-colors duration-200 ease-ui sm:min-h-[3.125rem] sm:px-[1.15rem] lg:max-xl:px-3.5',
                    on ? 'border-paper bg-paper text-[#161617]' : 'border-[#66666b] bg-[#0e0e0fb8] text-text hover:border-paper hover:bg-[#1d1d1f]',
                  )}
                >
                  {r.title}
                </button>
              )
            })}
          </div>
        </fieldset>
      </div>
    </section>
  )
}

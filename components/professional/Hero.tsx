'use client'

import { ButtonLink } from '@/components/ui/Button'
import { Scene } from '@/components/ui/Scene'
import { profile } from '@/content/profile'
import { roles } from '@/content/roles'
import { cx } from '@/lib/cx'
import { chooseRole, useRole } from '@/lib/role'

export function Hero() {
  const current = useRole()
  const role = roles.find((r) => r.id === current)

  return (
    <section aria-labelledby="hero-title" className="full-screen relative isolate flex flex-col overflow-hidden">
      <Scene
        priority
        name="night"
        alt="A mountain before dawn. On the left it is made of points of data, in the middle of a wireframe, and at the top of solid rock in the first sunlight. An orange trail climbs to the summit."
        className="absolute inset-0 -z-10"
      />
      {/* Keeps the words readable. On wide screens it stops above the data points, so they stay bright. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#0e0e0fd9_0%,#0e0e0f73_36%,transparent_54%,transparent_66%,#0e0e0fb8_100%)] lg:bg-[radial-gradient(60%_46%_at_18%_38%,#0e0e0f94_0%,transparent_100%),linear-gradient(180deg,transparent_84%,#0e0e0f8c_100%)]"
      />

      <div className="wrap flex grow flex-col pb-7 pt-24 sm:pb-11 nav:pt-[max(8rem,14.9svh)]">
        <h1 id="hero-title" className="heading type-hero !leading-none">
          {profile.headline.map((line) => (
            <span key={line} className="sm:block sm:whitespace-nowrap">
              {line}{' '}
            </span>
          ))}
        </h1>
        <p aria-live="polite" className="type-lede mt-5 max-w-[36rem] text-[#dddcdb] sm:mt-7 sm:min-h-[2lh]">
          {role?.summary ?? profile.sentence}
        </p>
        <div className="mt-6 flex flex-wrap gap-2.5 sm:mt-[2.1rem] sm:gap-3.5">
          <ButtonLink href="#projects">View projects</ButtonLink>
          <ButtonLink href={profile.resume} look="outline" download>
            Download resume
          </ButtonLink>
        </div>

        <fieldset className="mt-auto pt-12">
          <legend className="type-small float-left mb-2.5 w-full text-[#dddcdb] [text-shadow:0_0_7px_#0e0e0f,0_1px_3px_#0e0e0f] sm:mb-3">I can work as any of these. Choose one to see the work for it first.</legend>
          <div className="clear-both flex flex-wrap gap-2">
            {roles.map((r) => {
              const on = r.id === current
              return (
                <button
                  key={r.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => chooseRole(on ? null : r.id)}
                  className={cx(
                    'min-h-11 rounded-sm border-[1.5px] px-3 text-[0.9375rem] font-semibold leading-tight tracking-[-0.005em] transition-colors duration-200 ease-ui sm:min-h-[3.125rem] sm:px-[1.15rem] sm:text-[1.0625rem] lg:max-xl:px-3.5 lg:max-xl:text-base',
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

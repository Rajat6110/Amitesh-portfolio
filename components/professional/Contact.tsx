'use client'

import { useState } from 'react'
import { buttonLook, ButtonLink } from '@/components/ui/Button'
import { Scene } from '@/components/ui/Scene'
import { profile } from '@/content/profile'
import { cx } from '@/lib/cx'

export function Contact() {
  return (
    <section id="contact" tabIndex={-1} aria-labelledby="contact-title" className="full-screen relative isolate flex flex-col overflow-hidden">
      <Scene name="summit" tablet={false} alt="The view from the summit before sunrise: a sea of clouds with peaks above it, and the orange trail reaching the top." className="absolute inset-0 -z-10" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-[linear-gradient(180deg,#0e0e0f_0%,#0e0e0f99_14%,#0e0e0f66_45%,transparent_64%,transparent_76%,#0e0e0fb3_100%)] lg:bg-[linear-gradient(180deg,#0e0e0f_0%,transparent_16%,transparent_80%,#0e0e0f8c_100%),radial-gradient(56%_60%_at_16%_42%,#0e0e0f8c_0%,transparent_100%)]" />

      <div className="wrap flex grow flex-col pb-8 pt-28 lg:pt-[17svh]">
        <h2 id="contact-title" className="heading type-hero !leading-none">
          {profile.contact.title.map((line) => (
            <span key={line} className="sm:block">
              {line}{' '}
            </span>
          ))}
        </h2>
        <p className="type-lede mt-6 text-[#dddcdb]">{profile.contact.sentence}</p>
        <Email />
        <ul className="mt-5 flex flex-wrap gap-3">
          <li>
            <ButtonLink href={profile.linkedin.href} look="outline">
              LinkedIn
            </ButtonLink>
          </li>
          <li>
            <ButtonLink href={profile.github.href} look="outline">
              GitHub
            </ButtonLink>
          </li>
          <li>
            <ButtonLink href={profile.phone.href} look="outline" className="tabular-nums">
              <span className="sr-only">Call </span>
              {profile.phone.label}
            </ButtonLink>
          </li>
          <li>
            <ButtonLink href={profile.resume} look="outline" download>
              Download resume
            </ButtonLink>
          </li>
        </ul>
        <p className="type-small mt-auto pt-20 text-[#c4c3c2]">
          {profile.name}, {profile.location}
        </p>
      </div>
    </section>
  )
}

function Email() {
  const [state, setState] = useState<'ready' | 'copied' | 'failed'>('ready')

  async function copy() {
    try {
      await navigator.clipboard.writeText(profile.email)
      setState('copied')
    } catch {
      setState('failed')
    }
    setTimeout(() => setState('ready'), 2500)
  }

  return (
    <div className="mt-8 flex flex-wrap items-stretch gap-3">
      <a href={`mailto:${profile.email}`} className={cx(buttonLook.base, buttonLook.solid, 'max-xs:!px-4 max-xs:text-base')}>
        {profile.email}
      </a>
      <button type="button" onClick={copy} className={cx(buttonLook.base, buttonLook.outline, 'min-w-[8.6rem]')}>
        {state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy' : 'Copy email'}
      </button>
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Email address copied' : state === 'failed' ? 'Copying is blocked in this browser. Select the address and copy it.' : ''}
      </span>
    </div>
  )
}

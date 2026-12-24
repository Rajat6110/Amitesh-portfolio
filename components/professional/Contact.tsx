'use client'

import { useState } from 'react'
import { Button, ButtonLink } from '@/components/ui/Button'
import { MountainView } from '@/components/ui/Scene'
import { profile } from '@/content/profile'

export function Contact() {
  return (
    <section id="contact" data-window="summit" tabIndex={-1} aria-labelledby="contact-title" className="full-screen relative isolate flex flex-col overflow-hidden supports-[overflow:clip]:overflow-clip">
      <MountainView name="summit" tablet={false} alt="The view from the summit before sunrise: a sea of clouds with peaks above it, and the orange trail reaching the top." />
      <div aria-hidden className="shade-summit absolute inset-0 -z-10" />

      <div className="wrap flex grow flex-col pb-8 pt-28 lg:pt-[17svh]">
        <h2 id="contact-title" className="heading type-hero dawn !leading-none">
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
            <ButtonLink href={profile.linkedin.href} look="glass">
              LinkedIn
            </ButtonLink>
          </li>
          <li>
            <ButtonLink href={profile.github.href} look="glass">
              GitHub
            </ButtonLink>
          </li>
          <li>
            <ButtonLink href={profile.phone.href} look="glass" className="tabular-nums">
              <span className="sr-only">Call </span>
              {profile.phone.label}
            </ButtonLink>
          </li>
          <li>
            <ButtonLink href={profile.resume} look="glass" download>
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
      <ButtonLink href={`mailto:${profile.email}`}>{profile.email}</ButtonLink>
      <Button sign={state === 'copied' ? 'done' : 'copy'} look="glass" onClick={copy}>
        <span className="grid *:col-start-1 *:row-start-1">
          <span>{state === 'copied' ? 'Copied' : state === 'failed' ? 'Select and copy' : 'Copy email'}</span>
          {/* Keeps the room, so nothing next to it moves. */}
          <span aria-hidden className="invisible">
            Copy email
          </span>
        </span>
      </Button>
      <span role="status" className="sr-only">
        {state === 'copied' ? 'Email address copied' : state === 'failed' ? 'Copying is blocked in this browser. Select the address and copy it.' : ''}
      </span>
    </div>
  )
}

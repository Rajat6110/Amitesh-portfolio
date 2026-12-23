import type { Metadata } from 'next'
import { ButtonLink } from '@/components/ui/Button'
import { Scene } from '@/components/ui/Scene'

export const metadata: Metadata = { title: 'Off trail' }

export default function NotFound() {
  return (
    <div data-mode="professional" className="relative bg-ground text-text">
      <main id="content" tabIndex={-1} className="full-screen relative isolate flex flex-col justify-center overflow-hidden">
        {/* The far left of the mountain, where there are only loose points. */}
        <Scene name="night" alt="" priority className="absolute inset-0 -z-10 size-full origin-[8%_62%] scale-[1.9]" />
        <div className="wrap py-28">
          <h1 className="heading type-hero max-w-[12ch] !leading-none">You’ve gone off trail</h1>
          <p className="type-lede mt-6 max-w-[32rem] text-[#dddcdb]">There is no page at this address. The link may be old, or a letter may be missing.</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <ButtonLink href="/">Back to the start</ButtonLink>
            <ButtonLink href="/#projects" look="outline">
              See the projects
            </ButtonLink>
          </div>
        </div>
      </main>
    </div>
  )
}

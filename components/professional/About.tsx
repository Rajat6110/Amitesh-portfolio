import Link from 'next/link'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { Descent } from './Descent'

export function About() {
  const { about } = profile
  const now = projects.find((p) => p.slug === about.now.project)
  if (!now) throw new Error(`"Working on now" points to a project that does not exist: ${about.now.project}`)

  return (
    <section id="about" tabIndex={-1} aria-labelledby="about-title" className="contours melt relative isolate bg-ground bg-bottom-left [--melt:#0e0e0f]">
      <div className="wrap grid items-start gap-x-[7%] gap-y-14 pb-24 pt-16 lg:grid-cols-[1.12fr_1fr] lg:pb-28 lg:pt-20 pin-xl:pb-8">
        <div>
          <SectionTitle id="about-title">{about.title}</SectionTitle>
          <div className="type-lede mt-8 flex max-w-[39rem] flex-col gap-5 text-[#d3d2d1] lg:mt-10">
            {about.story.map((paragraph) => (
              <p key={paragraph.slice(0, 24)}>{paragraph}</p>
            ))}
          </div>
          <div className="mt-10 max-w-[39rem] border-l-2 border-accent pl-5">
            <h3 className="font-semibold">Working on now</h3>
            <p className="mt-1 text-quiet">
              <Link href={`/projects/${now.slug}`} className="font-semibold text-accent-text underline underline-offset-4 hover:text-text">
                {now.name}
              </Link>
              {about.now.text}
            </p>
          </div>
          {about.photo && (
            <div className="mt-12 max-w-[39rem]">
              <Descent />
            </div>
          )}
        </div>

        <div className="lg:pt-3">
          {about.photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={about.photo.src} alt={about.photo.alt} width={900} height={1080} loading="lazy" className="aspect-[5/6] w-full rounded-md object-cover" />
          ) : (
            <Descent />
          )}
          <dl className="mt-8">
            {about.facts.map((fact) => (
              <div key={fact.label} className="grid grid-cols-[6.5rem_1fr] gap-4 border-t border-line py-3.5 last:border-b">
                <dt className="text-quiet">{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  )
}

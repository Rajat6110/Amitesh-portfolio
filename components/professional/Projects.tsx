'use client'

import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import Link from 'next/link'
import { useEffect, useState, type MouseEvent } from 'react'
import { ButtonLink } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Diagram } from '@/components/ui/Diagram'
import { arriving, Moving } from '@/components/ui/Moving'
import { Travelling } from '@/components/ui/Travelling'
import { defaultFeatured, roles } from '@/content/roles'
import type { Card } from '@/lib/cards'
import { cx } from '@/lib/cx'
import { featuredFor, filters, matches, orderProjects, type Filter } from '@/lib/order'
import { useRole } from '@/lib/role'
import { curves, lengths } from '@/motion/easing'
import { Previews } from './Previews'
import { RoleSelect } from './RoleSelect'

export function Projects({ projects }: { projects: Card[] }) {
  const current = useRole()
  const role = roles.find((r) => r.id === current) ?? null
  const featured = featuredFor(projects, role, defaultFeatured)

  return (
    <section id="projects" tabIndex={-1} aria-labelledby="projects-title" className="contours settle relative isolate bg-ground [--settle:#101011]">
      <h2 id="projects-title" className="sr-only">
        Projects
      </h2>
      {featured.map((project, i) => (
        <Featured key={project.slug} project={project} place={i + 1} total={featured.length} />
      ))}
      <List projects={orderProjects(projects, role)} role={current} />
    </section>
  )
}

/** The project whose case study a click leads to. */
const slugOf = (target: EventTarget) => (target as Element).closest('a')?.getAttribute('href')?.match(/^\/projects\/(.+)$/)?.[1]

function Featured({ project, place, total }: { project: Card; place: number; total: number }) {
  const { links } = project
  const [opening, setOpening] = useState(false)
  const answers = [
    { label: 'Problem', text: project.problem },
    { label: 'Built', text: project.built },
  ]
  return (
    <article
      aria-labelledby={`${project.slug}-title`}
      onClickCapture={({ target }: MouseEvent) => setOpening(slugOf(target) === project.slug)}
      className="border-t border-line/60 first-of-type:border-t-0 pin-xl:h-[190svh] pin-xl:border-t-0"
    >
      <div data-pinned className="xl:flex xl:min-h-[46rem] xl:items-center pin-xl:sticky pin-xl:top-0 pin-xl:h-svh pin-xl:min-h-0 pin-xl:pt-12">
        <div className="wrap grid items-center gap-x-[3.5%] gap-y-12 py-20 md:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] lg:py-24 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.38fr)] pin-xl:py-0">
          <div>
            <p className="text-quiet">
              Featured project, {place} of {total}
            </p>
            <h3 id={`${project.slug}-title`} className="heading type-section mt-5">
              <Link href={`/projects/${project.slug}`} className="-my-1 inline-block py-1 hover:text-accent">
                <Travelling part="title" slug={project.slug} going={opening}>
                  <span className="inline-block">{project.name}</span>
                </Travelling>
              </Link>
            </h3>
            {project.note && <p className="type-small mt-4 text-quiet">{project.note}</p>}
            <dl className="mt-8 grid max-w-[33rem] gap-y-4 xs:grid-cols-[7.25rem_1fr] xs:gap-y-[1.05rem]">
              {answers.map((row) => (
                <div key={row.label} className="contents">
                  <dt className="text-quiet max-xs:-mb-3">{row.label}</dt>
                  <dd>{row.text}</dd>
                </div>
              ))}
              <dt className="text-quiet max-xs:-mb-3">Result</dt>
              <dd className="result font-semibold">{project.result}</dd>
            </dl>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <ButtonLink href={`/projects/${project.slug}`}>
                Open case study<span className="sr-only">: {project.name}</span>
              </ButtonLink>
              {links.live && (
                <ButtonLink href={links.live} look="glass">
                  Try it live<span className="sr-only">: {project.name}, opens in a new tab</span>
                </ButtonLink>
              )}
              {!links.live && links.code && (
                <ButtonLink href={links.code} look="glass">
                  See the code<span className="sr-only"> of {project.name}, opens in a new tab</span>
                </ButtonLink>
              )}
            </div>
          </div>
          <Diagram data={project.diagram} drawnFrom="xl" />
        </div>
      </div>
    </article>
  )
}

/** How long the rows take to change places, and how much later each one leaves than the one above it. */
const walk = { duration: 0.7, stagger: 0.02 }

/** Which rows move up after a change of role. They stay marked until everything has arrived. */
function useRise(order: string[], role: string | null) {
  const [seen, setSeen] = useState({ role, order, before: order })
  const walking = seen.before !== seen.order
  if (seen.role !== role) setSeen({ role, order, before: seen.order })
  else if (seen.order.join() !== order.join()) setSeen({ role, order, before: order })

  useEffect(() => {
    if (!walking) return
    const arrived = setTimeout(() => setSeen((now) => ({ ...now, before: now.order })), (walk.duration + order.length * walk.stagger) * 1000)
    return () => clearTimeout(arrived)
  }, [walking, seen, order.length])

  return { walking, rises: (slug: string) => walking && seen.before.indexOf(slug) > seen.order.indexOf(slug) }
}

function List({ projects, role }: { projects: Card[]; role: string | null }) {
  const [filter, setFilter] = useState<Filter>('All projects')
  const [opening, setOpening] = useState<string>()
  const shown = projects.filter((project) => matches(project, filter))
  const order = shown.map((project) => project.slug)
  const { walking, rises } = useRise(order, role)

  return (
    <div className="wrap pb-24 pt-12 lg:pb-36 lg:pt-16">
      <h2 id="all-projects" className="sr-only">
        All projects
      </h2>
      <Moving>
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <div role="group" aria-label="Show" className="chips flex flex-wrap gap-2">
            {filters.map((name) => (
              <Chip key={name} group="filter" on={name === filter} chosen={filter} onClick={() => setFilter(name)} className="min-h-11 px-4 text-base font-semibold max-xs:px-3.5 max-xs:text-[0.9375rem]">
                {name}
              </Chip>
            ))}
          </div>
          <RoleSelect label="Sort for" />
        </div>
        <p role="status" className="sr-only">
          {shown.length} projects
        </p>
        <Previews projects={shown} opening={opening}>
          {/* A role also changes the height of the projects above. The list arrives at once, and the rows walk inside it. */}
          <m.ul
            layout="position"
            layoutRoot
            layoutDependency={order.join()}
            transition={{ duration: 0 }}
            onClickCapture={({ target }: MouseEvent) => setOpening(slugOf(target))}
            className="relative mt-6 border-b border-line [overflow-anchor:none] lg:min-h-[38rem]"
          >
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((project, i) => (
                <m.li
                  key={project.slug}
                  layout="position"
                  layoutDependency={order.join()}
                  initial={arriving({ opacity: 0 })}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{
                    opacity: { duration: lengths.feedback },
                    layout: walking ? { duration: walk.duration, ease: curves.scene, delay: i * walk.stagger } : { duration: lengths.feedback, ease: curves.ui },
                  }}
                  className={cx('relative w-full border-t border-line', rises(project.slug) && 'z-10')}
                >
                  <Link
                    href={`/projects/${project.slug}`}
                    data-slug={project.slug}
                    className={cx(
                      'group grid gap-x-8 gap-y-1 py-4 transition-colors duration-200 ease-ui hover:bg-raised lg:min-h-[4.3rem] lg:grid-cols-[minmax(0,1fr)_minmax(0,1.62fr)_9.5rem] lg:items-center lg:py-3',
                      walking ? 'bg-ground' : 'bg-ground/70',
                    )}
                  >
                    <span className={cx('subheading type-sub transition-[translate,color] duration-200 ease-ui group-hover:text-accent lg:group-hover:translate-x-4', rises(project.slug) && 'text-accent')}>
                      <Travelling part="title" slug={project.slug} going={opening === project.slug}>
                        <span className="inline-block">{project.name}</span>
                      </Travelling>
                    </span>
                    <span className="text-[#d3d2d1]">{project.line}</span>
                    <span className="type-small text-quiet max-sm:hidden lg:text-right lg:text-[1.0625rem] lg:group-hover:-translate-x-4 lg:transition-transform lg:duration-200 lg:ease-ui">{project.category}</span>
                  </Link>
                </m.li>
              ))}
            </AnimatePresence>
          </m.ul>
        </Previews>
      </Moving>
    </div>
  )
}

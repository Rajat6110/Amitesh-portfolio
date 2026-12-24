import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Relief } from '@/components/professional/Relief'
import { ButtonLink } from '@/components/ui/Button'
import { Diagram } from '@/components/ui/Diagram'
import { Turning } from '@/components/ui/Leaning'
import { Seen } from '@/components/ui/Seen'
import { isNarrow, Picture, Shot } from '@/components/ui/Shot'
import { Travelling } from '@/components/ui/Travelling'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { cx } from '@/lib/cx'
import { pageMeta } from '@/lib/meta'

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export const generateStaticParams = () => projects.map(({ slug }) => ({ slug }))

async function find({ params }: Props) {
  const { slug } = await params
  return projects.find((p) => p.slug === slug)
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const project = await find(props)
  if (!project) return {}
  return pageMeta({
    path: `/projects/${project.slug}`,
    title: `${project.name}, a project by ${profile.name}`,
    description: `${project.line}. ${project.problem}`,
    share: { picture: project.slug, alt: `${project.name}. ${project.line}. A dark mountain with a glowing trail.` },
  })
}

export default async function CaseStudy(props: Props) {
  const project = await find(props)
  if (!project) notFound()
  const { study, links, shots = [] } = project
  const next = projects[(projects.indexOf(project) + 1) % projects.length]!
  const [first, ...others] = shots

  return (
    <div data-mode="professional" className="relative bg-ground text-text">
      <main id="content" tabIndex={-1}>
        {/* A lying picture reaches further than a standing one. */}
        <header className="contours overflow-x-clip border-b border-line/60">
          <Turning className="wrap grid items-center gap-x-[5%] gap-y-14 pb-14 pt-28 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.12fr)] lg:pb-20 lg:pt-32">
            <div>
              <ButtonLink href="/#projects" look="glass" size="small">
                All projects
              </ButtonLink>
              <Travelling part="title" slug={project.slug}>
                <h1 className="heading type-section mt-7 w-fit max-w-[18ch]">{project.name}</h1>
              </Travelling>
              <p className="type-lede mt-5 max-w-[40rem] text-[#dddcdb]">{project.line}.</p>
              {(links.live || links.code || links.video) && (
                <div className="mt-8 flex flex-wrap gap-3">
                  {links.live && <ButtonLink href={links.live}>Try it live</ButtonLink>}
                  {links.code && (
                    <ButtonLink href={links.code} look={links.live ? 'glass' : 'solid'}>
                      See the code
                    </ButtonLink>
                  )}
                  {links.video && (
                    <ButtonLink href={links.video} look="glass">
                      Watch the demo
                    </ButtonLink>
                  )}
                </div>
              )}
              {project.liveNote && <p className="type-small mt-4 text-quiet">{project.liveNote}</p>}
              <dl className="mt-10 grid gap-x-10 gap-y-5 sm:grid-cols-[auto_auto_1fr] lg:grid-cols-[auto_1fr]">
                <Fact label="Kind" value={project.note ? `${project.category}. ${project.note}` : project.category} />
                <Fact label="Year" value={project.year} />
                <Fact label="Built with" value={project.stack.join(', ')} className="lg:col-span-2" />
              </dl>
            </div>
            <Travelling part="face" slug={project.slug}>
              {first ? (
                <figure className={cx('slab', isNarrow(first) && 'mx-auto w-full max-w-[23rem]')}>
                  <div data-slab className="slab-body">
                    <Picture name={first.name} alt={first.alt} sizes={isNarrow(first) ? '23rem' : '(min-width: 64rem) 50vw, 92vw'} priority className="relative" />
                  </div>
                  <figcaption className="type-small relative mt-4 text-quiet lg:mt-8">{first.caption}</figcaption>
                </figure>
              ) : (
                <Relief name={project.name} className="max-lg:mx-auto max-lg:max-w-[30rem]" />
              )}
            </Travelling>
          </Turning>
        </header>

        <div className="wrap flex flex-col gap-20 py-20 lg:gap-28 lg:py-28">
          <Part id="problem" title="The problem">
            <Paragraphs text={study.problem} lede />
          </Part>

          {others.length === 1 && <Shot shot={others[0]!} />}

          <Part id="approach" title="The approach">
            <ul className="grid gap-x-10 gap-y-9 sm:grid-cols-2">
              {study.approach.map((step) => (
                <li key={step.title}>
                  <h3 className="text-[1.1875rem] font-semibold leading-snug">{step.title}</h3>
                  <p className="mt-2 text-[#d3d2d1]">{step.text}</p>
                </li>
              ))}
            </ul>
          </Part>

          <section aria-labelledby="diagram">
            <h2 id="diagram" className="heading type-title">
              How it works
            </h2>
            <Diagram data={project.diagram} drawnFrom="md" className="mx-auto mt-10 max-w-[64rem] lg:mt-12" />
          </section>

          {others.length > 1 && (
            <div className="grid items-start gap-x-6 gap-y-14 lg:grid-cols-2">
              {others.map((shot) => (
                <Shot key={shot.name} shot={shot} half />
              ))}
            </div>
          )}

          <Part id="result" title="The result">
            <p className="heading type-title max-w-[24ch] !leading-[1.16] text-accent-text">{project.result}</p>
            <div className="mt-6">
              <Paragraphs text={study.result} />
            </div>
          </Part>

          {study.change.length > 0 && (
            <Part id="change" title="What I would change">
              <ul className="flex max-w-[44rem] flex-col">
                {study.change.map((item) => (
                  <li key={item} className="border-t border-line py-4 text-[#d3d2d1] last:border-b">
                    {item}
                  </li>
                ))}
              </ul>
            </Part>
          )}
        </div>

        <nav aria-label="Next project" className="border-t border-line">
          <Link href={`/projects/${next.slug}`} className="next group block overflow-hidden transition-colors duration-200 hover:bg-raised">
            <span className="wrap grid items-center gap-x-[5%] md:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
              <span className="block py-14 lg:py-24">
                <span className="block text-quiet">Next project</span>
                <span className="heading type-section mt-2 block transition-colors duration-200 group-hover:text-accent">
                  <Travelling part="title" slug={next.slug}>
                    <span className="inline-block">{next.name}</span>
                  </Travelling>
                </span>
                <span className="mt-3 block text-[#d3d2d1]">{next.line}</span>
              </span>
              <Seen share={0.4} aria-hidden className="next-face max-md:hidden">
                <Travelling part="face" slug={next.slug}>
                  {next.shots?.[0] ? <Picture name={next.shots[0].name} alt="" sizes="40vw" /> : <Relief name={next.name} />}
                </Travelling>
              </Seen>
            </span>
          </Link>
        </nav>
      </main>
    </div>
  )
}

function Fact({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="type-small text-quiet">{label}</dt>
      <dd className="mt-0.5">{value}</dd>
    </div>
  )
}

function Part({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section aria-labelledby={id} className="grid gap-x-10 gap-y-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.1fr)]">
      <h2 id={id} className="heading type-title">
        {title}
      </h2>
      <div className="lg:pt-1.5">{children}</div>
    </section>
  )
}

function Paragraphs({ text, lede = false }: { text: string[]; lede?: boolean }) {
  return (
    <div className={`flex max-w-[44rem] flex-col gap-5 text-[#d3d2d1] ${lede ? 'type-lede' : ''}`}>
      {text.map((paragraph) => (
        <p key={paragraph.slice(0, 30)}>{paragraph}</p>
      ))}
    </div>
  )
}

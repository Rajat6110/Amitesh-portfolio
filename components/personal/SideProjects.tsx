import { ButtonFace } from '@/components/ui/Button'
import { Seen } from '@/components/ui/Seen'
import { sideProjects } from '@/content/hobbies'
import type { SideProject } from '@/content/types'
import { cx } from '@/lib/cx'
import { signFor } from '@/lib/signs'
import { Atlas, Relief, Tome } from './objects'

const desks = { map: 'desk-map', book: 'desk-book', hill: 'desk-hill' }

function Thing({ project: { object, name } }: { project: SideProject }) {
  if (object === 'map') return <Atlas />
  if (object === 'book') return <Tome title={name} line="What stays after the last page." />
  return <Relief name={name} />
}

export function SideProjects() {
  return (
    <section id="side-projects" data-rest="1184" data-cream tabIndex={-1} aria-labelledby="side-projects-title" className="bg-cream nav:-scroll-mt-20">
      <div className="wrap pb-20 pt-16 nav:pt-28 lg:pb-28">
        <h2 id="side-projects-title" className="heading dawn text-[clamp(2.25rem,3.75vw,4.25rem)]">
          Side projects
        </h2>
        <p className="mt-3 text-[1.1875rem] text-quiet">Small apps, built for fun.</p>
        <ul className="mt-9 grid gap-5 md:grid-cols-2 lg:mt-11 lg:gap-6">
          {sideProjects.map((project) => (
            <li key={project.name}>
              <a href={project.href} target="_blank" rel="noreferrer" className="thing flex h-full flex-col overflow-hidden rounded-md bg-white forced-colors:border">
                <Seen share={0.6} aria-hidden className={cx('desk', desks[project.object ?? 'hill'])}>
                  <div className="desk-view">
                    <Thing project={project} />
                  </div>
                </Seen>
                <span className="flex grow flex-col items-start px-5 pb-6 pt-5 sm:px-7 sm:pb-7 sm:pt-6">
                  <span className="subheading text-[clamp(1.375rem,1.9vw,2rem)]">{project.name}</span>
                  <span className="mt-0.5 text-quiet">{project.line}</span>
                  <span className="mb-6 mt-3.5 block max-w-[34rem] text-pretty">{project.text}</span>
                  <ButtonFace look="glass" size="small" sign={signFor(project.href)} className="mt-auto">
                    See the code<span className="sr-only"> on GitHub, opens in a new tab</span>
                  </ButtonFace>
                </span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

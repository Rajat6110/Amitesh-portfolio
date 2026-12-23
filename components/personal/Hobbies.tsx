import { sideProjects } from '@/content/hobbies'
import type { Hobby } from '@/content/types'
import { cx } from '@/lib/cx'

const looks = ['bg-apricot text-ink', 'bg-ink text-white', 'bg-[#cf3a1a] text-white', 'bg-white text-ink']

export function Hobbies({ hobbies }: { hobbies: Hobby[] }) {
  if (hobbies.length === 0) return null
  return (
    <div id="hobbies" tabIndex={-1} className="mt-14">
      <h2 className="text-[1.5rem] font-semibold leading-tight">Other hobbies</h2>
      <ul className="mt-5 grid grid-cols-2 gap-3">
        {hobbies.map((hobby, i) => (
          <li key={hobby.name} className={cx('flex min-h-[6.5rem] flex-col justify-end rounded-md px-[1.15rem] py-3.5', looks[i % looks.length])}>
            <span className="heading text-[clamp(1rem,1.2vw,1.25rem)] !leading-snug !tracking-[-0.01em]">{hobby.name}</span>
            <span className="type-small leading-snug opacity-90">{hobby.line}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function SideProjects({ alone = false }: { alone?: boolean }) {
  return (
    <div id={alone ? 'hobbies' : undefined} tabIndex={alone ? -1 : undefined} className={alone ? 'bg-cream' : 'mt-10'}>
      <div className={alone ? 'wrap py-20 lg:py-28' : undefined}>
        <h2 className={alone ? 'heading text-[clamp(1.875rem,2.85vw,3.25rem)]' : 'text-[1.5rem] font-semibold leading-tight'}>Side projects</h2>
        <p className="mt-2 text-quiet">Small apps, built for fun.</p>
        <ul className={cx('mt-4', alone && 'max-w-[40rem]')}>
          {sideProjects.map((project) => (
            <li key={project.name} className="border-t border-line last:border-b">
              <a href={project.href} target="_blank" rel="noreferrer" className="group flex min-h-[3.55rem] items-center justify-between gap-4">
                <span className="text-[1.1875rem] font-semibold underline-offset-4 group-hover:underline">
                  {project.name}
                  <span className="sr-only">, opens GitHub in a new tab</span>
                </span>
                <span className="text-quiet">{project.line}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

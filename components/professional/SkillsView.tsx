'use client'

import * as m from 'motion/react-m'
import Link from 'next/link'
import { useRef, useState, type ReactNode } from 'react'
import { Moving } from '@/components/ui/Moving'
import { SectionTitle } from '@/components/ui/SectionTitle'
import { roles } from '@/content/roles'
import type { SkillGroupId } from '@/content/types'
import { cx } from '@/lib/cx'
import { orderGroups } from '@/lib/order'
import { useRole } from '@/lib/role'
import { curves } from '@/motion/easing'
import { RoleSelect } from './RoleSelect'

export interface ShownSkill {
  id: string
  name: string
  group: SkillGroupId
  count: number
  at: [number, number]
  projects: { slug: string; name: string }[]
}

interface Group {
  id: SkillGroupId
  name: string
  also: string[]
}

interface Props {
  skills: ShownSkill[]
  names: { id: SkillGroupId; name: string; at: [number, number] }[]
  groups: Group[]
  /** The contour lines, drawn on the server. */
  children: ReactNode
}

const count = (n: number) => `${n} ${n === 1 ? 'project' : 'projects'}`
const place = ([x, y]: [number, number]) => ({ left: `${(x / 1600) * 100}%`, top: `${(y / 770) * 100}%` })

export function SkillsView({ skills, names, groups, children }: Props) {
  const [view, setView] = useState<'map' | 'list'>('map')
  const [active, setActive] = useState<string | null>(null)
  const current = useRole()
  const role = roles.find((r) => r.id === current) ?? null
  const skill = skills.find((s) => s.id === active)
  const map = view === 'map'
  // Skills that were used in the same projects as the chosen one.
  const near = (s: ShownSkill) => !skill || s.projects.some(({ slug }) => skill.projects.some((p) => p.slug === slug))
  const panel = useRef<HTMLDivElement>(null)
  const chosen = useRef<HTMLButtonElement>(null)

  return (
    <div className="relative mx-auto max-w-[120rem]">
      <div className={cx('wrap relative z-10 pt-24', map ? 'xl:absolute xl:inset-x-0 xl:top-0 xl:pt-[4.9%] xl:pointer-events-none' : 'xl:pt-28')}>
        <SectionTitle id="skills-title">
          Skills, <br className="hidden xl:block" />
          mapped
        </SectionTitle>
        <p className="mt-5 max-w-[25.5rem] text-[#d3d2d1] xl:hidden">Every skill here was used in a project on this page. Choose one to see where.</p>
        <p className="mt-5 hidden max-w-[min(25.5rem,25.5vw)] text-[#d3d2d1] xl:block">
          {map ? 'Higher ground means more projects. Point at a skill to light up the work that used it.' : 'Choose a skill to see the work that used it.'}
        </p>
        <RoleSelect label="Show for" className="pointer-events-auto mt-3 xl:mt-4 xl:flex xl:w-fit" />
        <button
          type="button"
          onClick={() => setView(map ? 'list' : 'map')}
          className="pointer-events-auto hidden min-h-11 font-semibold underline decoration-accent decoration-[1.5px] underline-offset-[7px] hover:text-accent xl:block"
        >
          {map ? 'Switch to list view' : 'Switch to map view'}
        </button>
        {map && (
          <div
            ref={panel}
            aria-live="polite"
            onKeyDown={(event) => event.key === 'Escape' && chosen.current?.focus()}
            className="pointer-events-auto mt-6 hidden w-[19.5%] min-w-[16.5rem] xl:block"
          >
            {skill && (
              <>
                <h3 className="text-[1.1875rem] font-semibold">
                  <span className="text-accent">{skill.name}</span>, {count(skill.count)}
                </h3>
                <ProjectLinks projects={skill.projects} />
              </>
            )}
          </div>
        )}
      </div>

      {map && (
        <div className="relative hidden aspect-[1600/770] w-full xl:block">
          {children}
          {skill && <Light at={skill.at} />}
          {names.map((group) => (
            <h3
              key={group.id}
              style={place(group.at)}
              className={cx(
                'subheading pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 whitespace-nowrap text-[clamp(1.125rem,1.46vw,1.75rem)] transition-opacity duration-200 [text-shadow:0_1px_12px_#0e0e0f,0_0_4px_#0e0e0f]',
                role && !role.skills.slice(0, 2).includes(group.id) && 'opacity-55',
              )}
            >
              {group.name}
            </h3>
          ))}
          <ul>
            {[...skills].sort((a, b) => order(a, b, role?.skills)).map((s) => (
              <li key={s.id} style={place(s.at)} className="absolute -translate-x-1/2 -translate-y-1/2">
                <button
                  ref={s.id === active ? chosen : undefined}
                  type="button"
                  aria-pressed={s.id === active}
                  onPointerEnter={() => setActive(s.id)}
                  onFocus={() => setActive(s.id)}
                  onClick={(event) => {
                    setActive(s.id)
                    // Enter on the keyboard goes on to the projects. Escape comes back.
                    if (event.detail === 0) panel.current?.querySelector('a')?.focus()
                  }}
                  className={cx(
                    'whitespace-nowrap px-2 py-1 text-[clamp(0.8125rem,1vw,1.1875rem)] leading-tight transition-[color,opacity] duration-200 [text-shadow:0_0_6px_#0e0e0f,0_1px_3px_#0e0e0f]',
                    s.id === active ? 'font-semibold text-accent' : 'text-paper',
                    !near(s) && 'opacity-60',
                  )}
                >
                  {s.name}
                  <span className="sr-only">, {count(s.count)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <Moving>
        <m.div layout="position" layoutRoot layoutDependency={current} transition={{ duration: 0 }} className={cx('wrap pb-4 pt-10 [overflow-anchor:none]', map && 'xl:hidden')}>
          {orderGroups(groups, role).map((group) => (
            <m.div key={group.id} layout="position" layoutDependency={current} transition={{ duration: 0.7, ease: curves.scene }}>
              <ListGroup group={group} skills={skills.filter((s) => s.group === group.id)} active={active} choose={setActive} />
            </m.div>
          ))}
        </m.div>
      </Moving>
    </div>
  )
}

/** The contour lines once more, in the colours of the trail. They are only seen through a round light, which travels from skill to skill. */
function Light({ at: [x, y] }: { at: [number, number] }) {
  const there = { transform: `translate(${x}px, ${y}px)` }
  return (
    <svg viewBox="0 0 1600 770" className="map-lit map-sheet pointer-events-none absolute inset-0 size-full" aria-hidden>
      <defs>
        <radialGradient id="beam">
          <stop offset="0" stopColor="#fff" />
          <stop offset="0.4" stopColor="#fff" stopOpacity="0.8" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="warmth">
          <stop offset="0" stopColor="#ff7a33" stopOpacity="0.22" />
          <stop offset="1" stopColor="#ff7a33" stopOpacity="0" />
        </radialGradient>
        <mask id="lit" maskUnits="userSpaceOnUse" x="0" y="0" width="1600" height="770">
          <circle r="250" fill="url(#beam)" className="map-light" style={there} />
        </mask>
      </defs>
      <ellipse rx="210" ry="150" fill="url(#warmth)" className="map-warmth" style={there} />
      <use href="#map-lines" mask="url(#lit)" className="[--line:#c65f2a] [--strong-line:#ff9a5c]" />
    </svg>
  )
}

/** Tab order on the map follows the groups, not the order in the file. */
function order(a: ShownSkill, b: ShownSkill, groups?: SkillGroupId[]) {
  const rank = (s: ShownSkill) => groups?.indexOf(s.group) ?? 0
  return rank(a) - rank(b)
}

function ListGroup({ group, skills, active, choose }: { group: Group; skills: ShownSkill[]; active: string | null; choose: (id: string | null) => void }) {
  const open = skills.find((s) => s.id === active)
  return (
    <div className="grid gap-x-10 gap-y-3 border-t border-line py-7 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.6fr)]">
      <h3 className="subheading type-sub">{group.name}</h3>
      <div>
        <ul className="-mx-2 flex flex-wrap gap-x-2">
          {[...skills]
            .sort((a, b) => b.count - a.count)
            .map((s) => {
              const on = s.id === active
              return (
                <li key={s.id}>
                  <button
                    type="button"
                    aria-expanded={on}
                    aria-controls={`${group.id}-projects`}
                    onClick={() => choose(on ? null : s.id)}
                    className={cx('min-h-11 rounded-sm px-2 text-left transition-colors duration-200 hover:text-accent', on && 'font-semibold text-accent')}
                  >
                    {s.name}
                    <span aria-hidden className={cx('ml-1.5', on ? 'text-accent' : 'text-quiet')}>
                      {s.count}
                    </span>
                    <span className="sr-only">, {count(s.count)}</span>
                  </button>
                </li>
              )
            })}
        </ul>
        <div id={`${group.id}-projects`} aria-live="polite">
          {open && (
            <div className="mb-3 mt-2 border-l-2 border-accent pl-4">
              <ProjectLinks projects={open.projects} />
            </div>
          )}
        </div>
        <p className="type-small mt-1 text-quiet">Also used at work or in study: {group.also.join(', ')}</p>
      </div>
    </div>
  )
}

function ProjectLinks({ projects }: { projects: ShownSkill['projects'] }) {
  return (
    <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-0.5">
      {projects.map((project) => (
        <li key={project.slug}>
          <Link href={`/projects/${project.slug}`} className="inline-block py-0.5 text-[#d3d2d1] underline decoration-edge underline-offset-4 hover:text-text hover:decoration-accent">
            {project.name}
          </Link>
        </li>
      ))}
    </ul>
  )
}

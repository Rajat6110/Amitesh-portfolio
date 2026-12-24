import type { CSSProperties } from 'react'
import { Seen } from '@/components/ui/Seen'
import { skillGroups } from '@/content/skills'
import { projects } from '@/content/projects'
import { projectsWith } from '@/lib/order'
import { Certifications } from './Certifications'
import { mapLines, mapNames, mapSkills, sheet } from './skill-map'
import { SkillsView, type ShownSkill } from './SkillsView'

export function Skills() {
  const skills: ShownSkill[] = mapSkills.map((skill) => ({
    ...skill,
    projects: projectsWith(projects, skill.id).map(({ slug, name }) => ({ slug, name })),
  }))

  return (
    <section id="skills" tabIndex={-1} aria-labelledby="skills-title" className="relative overflow-hidden bg-ground supports-[overflow:clip]:overflow-clip">
      <SkillsView skills={skills} names={mapNames} groups={skillGroups.map(({ id, name, also }) => ({ id, name, also }))}>
        <Seen share={0.3} aria-hidden className="map-rise absolute inset-0">
        <svg viewBox={`0 0 ${sheet.width} ${sheet.height}`} className="map-sheet absolute inset-0 size-full">
          <defs>
            <radialGradient id="ground">
              <stop offset="0" stopColor="#434245" />
              <stop offset="0.45" stopColor="#2c2c2e" stopOpacity="0.85" />
              <stop offset="1" stopColor="#1a1a1c" stopOpacity="0" />
            </radialGradient>
          </defs>
          {mapNames.map(({ id, at }) => (
            <ellipse key={id} cx={at[0]} cy={at[1]} rx="250" ry="175" fill="url(#ground)" />
          ))}
          {/* The light in SkillsView draws the same lines again, in its own colours. */}
          <g id="map-lines" fill="none">
            {mapLines.map((line, i) => (
              <path key={line.level} d={line.d} style={{ '--below': mapLines.length - 1 - i } as CSSProperties} stroke={line.strong ? 'var(--strong-line, #98979a)' : 'var(--line, #4b4b4e)'} strokeWidth={line.strong ? 1.35 : 1} />
            ))}
          </g>
        </svg>
        </Seen>
      </SkillsView>
      <Certifications />
    </section>
  )
}

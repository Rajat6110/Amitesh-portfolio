import { About } from '@/components/professional/About'
import { Contact } from '@/components/professional/Contact'
import { Experience } from '@/components/professional/Experience'
import { Hero } from '@/components/professional/Hero'
import { Learnings } from '@/components/professional/Learnings'
import { Projects } from '@/components/professional/Projects'
import { Skills } from '@/components/professional/Skills'
import { AltitudeLine } from '@/components/site/AltitudeLine'
import { projects } from '@/content/projects'
import { toCard } from '@/lib/cards'

export default function Professional() {
  return (
    <div data-mode="professional" className="relative text-text">
      <AltitudeLine />
      <main id="content" tabIndex={-1}>
        <Hero projects={projects.map(({ slug, name }) => ({ slug, name }))} />
        <About />
        <Projects projects={projects.map(toCard)} />
        <Learnings />
        <Experience />
        <Skills />
        <Contact />
      </main>
    </div>
  )
}

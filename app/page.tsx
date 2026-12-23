import type { Metadata } from 'next'
import { About } from '@/components/professional/About'
import { Contact } from '@/components/professional/Contact'
import { Experience } from '@/components/professional/Experience'
import { Hero } from '@/components/professional/Hero'
import { Learnings } from '@/components/professional/Learnings'
import { Projects } from '@/components/professional/Projects'
import { Skills } from '@/components/professional/Skills'
import { AltitudeLine } from '@/components/site/AltitudeLine'
import { profile } from '@/content/profile'
import { projects } from '@/content/projects'
import { roles } from '@/content/roles'
import { toCard } from '@/lib/cards'
import { pageMeta } from '@/lib/meta'
import { siteUrl } from '@/lib/site'

export const metadata: Metadata = pageMeta({
  path: '/',
  title: `${profile.name}, AI and machine learning engineer`,
  description: `${profile.sentence} ${projects.length} projects, from AI agents to forecasts, and how each one works.`,
  share: { picture: 'professional', alt: `${profile.headline.join(' ')} A dark mountain with a glowing trail to its top.` },
})

/** Tells search engines who this page is about. */
const person = {
  '@context': 'https://schema.org',
  '@type': 'ProfilePage',
  mainEntity: {
    '@type': 'Person',
    name: profile.name,
    url: siteUrl,
    description: profile.sentence,
    hasOccupation: roles.map(({ title }) => ({ '@type': 'Occupation', name: title })),
    sameAs: [profile.github.href, profile.linkedin.href],
  },
}

export default function Professional() {
  return (
    <div data-mode="professional" className="relative text-text">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(person).replaceAll('<', '\\u003c') }} />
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

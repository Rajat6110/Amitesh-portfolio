import type { Metadata, Viewport } from 'next'
import { Books } from '@/components/personal/Books'
import { Footer } from '@/components/personal/Footer'
import { Hobbies } from '@/components/personal/Hobbies'
import { Home } from '@/components/personal/Home'
import { SideProjects } from '@/components/personal/SideProjects'
import { Treks } from '@/components/personal/Treks'
import { Writing } from '@/components/personal/Writing'
import { articles } from '@/content/articles'
import { books } from '@/content/books'
import { hobbies } from '@/content/hobbies'
import { profile } from '@/content/profile'
import { treks } from '@/content/treks'
import { pageMeta } from '@/lib/meta'
import { personalLine } from '@/lib/personal'
import { visible } from '@/lib/samples'

export const metadata: Metadata = pageMeta({
  path: '/personal',
  title: `The personal side of ${profile.name}`,
  description: personalLine({ books: visible(books).length, articles: visible(articles).length, treks: visible(treks).length }),
  share: { picture: 'personal', alt: 'Same mountain, day off. The mountain in warm daylight, under a clear apricot sky.' },
})

export const viewport: Viewport = { themeColor: '#ffc27d' }

/** Sections without real entries are left out of the published site. See lib/samples.ts. */
export default function Personal() {
  const [shelf, desk, log, rest] = [visible(books), visible(articles), visible(treks), visible(hobbies)]
  return (
    <div data-mode="personal" className="relative text-text">
      <main id="content" tabIndex={-1}>
        <Home />
        {shelf.length > 0 && <Books books={shelf} />}
        {desk.length > 0 && <Writing articles={desk} />}
        {log.length > 0 && (
          <Treks treks={log}>
            <Hobbies hobbies={rest} />
          </Treks>
        )}
        {log.length === 0 && rest.length > 0 && (
          <section data-cream aria-label="Hobbies" className="bg-cream">
            <div className="wrap pb-4 pt-10">
              <Hobbies hobbies={rest} />
            </div>
          </section>
        )}
        <SideProjects />
      </main>
      <Footer />
    </div>
  )
}

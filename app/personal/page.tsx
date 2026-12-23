import type { Metadata } from 'next'
import { Books } from '@/components/personal/Books'
import { Footer } from '@/components/personal/Footer'
import { Hobbies, SideProjects } from '@/components/personal/Hobbies'
import { Home } from '@/components/personal/Home'
import { Treks } from '@/components/personal/Treks'
import { Writing } from '@/components/personal/Writing'
import { articles } from '@/content/articles'
import { books } from '@/content/books'
import { hobbies } from '@/content/hobbies'
import { treks } from '@/content/treks'
import { visible } from '@/lib/samples'

export const metadata: Metadata = {
  title: 'Personal',
  description: 'The books, half-written articles and long walks uphill that happen when the laptop is closed.',
}

/** Sections without real entries are left out of the published site. See lib/samples.ts. */
export default function Personal() {
  const [shelf, desk, log, rest] = [visible(books), visible(articles), visible(treks), visible(hobbies)]
  return (
    <div data-mode="personal" className="bg-ground text-text">
      <main id="content" tabIndex={-1}>
        <Home />
        {shelf.length > 0 && <Books books={shelf} />}
        {desk.length > 0 && <Writing articles={desk} />}
        {log.length > 0 ? (
          <Treks treks={log}>
            <Hobbies hobbies={rest} />
            <SideProjects />
          </Treks>
        ) : (
          <SideProjects alone />
        )}
      </main>
      <Footer />
    </div>
  )
}

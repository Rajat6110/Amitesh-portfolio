import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { Glide } from '@/components/site/Glide'
import { Header } from '@/components/site/Header'
import { firstVisit } from '@/components/stage/first-visit'
import { Intro } from '@/components/stage/Intro'
import { Stage } from '@/components/stage/Stage'
import { Wipe } from '@/components/stage/Wipe'
import type { NavLink } from '@/components/site/nav'
import { articles } from '@/content/articles'
import { books } from '@/content/books'
import { hobbies } from '@/content/hobbies'
import { profile } from '@/content/profile'
import { treks } from '@/content/treks'
import { visible } from '@/lib/samples'
import { opening, siteUrl } from '@/lib/site'
import { archivo, archivoItalic, archivoNarrow, archivoRupee } from './fonts'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: `${profile.name}, AI and machine learning engineer`, template: `%s, ${profile.name}` },
  description: profile.sentence,
}

export const viewport: Viewport = { themeColor: '#0e0e0f', width: 'device-width', initialScale: 1 }

/** A link only appears when its section has something in it. */
const personalNav: NavLink[] = [
  visible(books).length > 0 && { label: 'Books', id: 'books', page: '/personal' as const },
  visible(articles).length > 0 && { label: 'Writing', id: 'writing', page: '/personal' as const },
  visible(treks).length > 0 && { label: 'Treks', id: 'treks', page: '/personal' as const },
  { label: visible(hobbies).length > 0 ? 'Other hobbies' : 'Side projects', id: 'hobbies', page: '/personal' as const },
].filter((link) => link !== false)

export default function Layout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning className={`${archivo.variable} ${archivoItalic.variable} ${archivoNarrow.variable} ${archivoRupee.variable}`}>
      {opening !== 'off' && (
        <head>
          <script dangerouslySetInnerHTML={{ __html: firstVisit }} />
        </head>
      )}
      <body>
        <Stage />
        <Intro />
        <Header personalNav={personalNav} />
        {children}
        <Wipe />
        <Glide />
      </body>
    </html>
  )
}

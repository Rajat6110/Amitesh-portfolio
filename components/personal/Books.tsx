'use client'

import { useState } from 'react'
import type { Book } from '@/content/types'
import { cx } from '@/lib/cx'

/** Spine colours by name, with a title colour that stays readable on each. */
const covers: Record<string, { back: string; text: string }> = {
  ink: { back: '#2a1512', text: '#ffc27d' },
  red: { back: '#d8401f', text: '#ffffff' },
  cream: { back: '#fff4e6', text: '#2a1512' },
  wine: { back: '#8a2136', text: '#ffffff' },
  white: { back: '#ffffff', text: '#b8320f' },
  plum: { back: '#5c2a42', text: '#ffd9b0' },
  yellow: { back: '#f6df5f', text: '#2a1512' },
  slate: { back: '#3b3a42', text: '#ffffff' },
  orange: { back: '#ee6c3a', text: '#2a1512' },
  pale: { back: '#ffd5a0', text: '#7a3420' },
}

export function Books({ books }: { books: Book[] }) {
  const read = books.filter((b) => b.shelf === 'read')
  const next = books.filter((b) => b.shelf === 'next')

  return (
    <section id="books" data-rest="0" tabIndex={-1} aria-labelledby="books-title" className="bg-apricot">
      <div className="wrap pb-16 pt-24 nav:pt-[7.4rem]">
        <h2 id="books-title" className="heading text-[clamp(2.25rem,3.75vw,4.25rem)]">
          On the shelf
        </h2>
        <div className="mt-8 grid gap-x-12 gap-y-14 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {read.length > 0 && <Shelf title="Read" books={read} hint={{ title: 'One idea each', text: 'Pull out any book to read the one idea I kept from it.' }} />}
          {next.length > 0 && <Shelf title="Want to read" books={next} hint={{ title: 'Next up', text: 'Spines stay pale until I finish the book, then they get their colour.' }} />}
        </div>
      </div>
    </section>
  )
}

function Shelf({ title, books, hint }: { title: string; books: Book[]; hint: { title: string; text: string } }) {
  const [out, setOut] = useState<string | null>(null)
  const book = books.find((b) => b.title === out)

  return (
    <div>
      <h3 className="text-[1.5rem] font-semibold leading-tight">{title}</h3>
      <div className="mt-3 flex flex-col gap-x-6 lg:mt-6 lg:flex-row lg:border-b-[14px] lg:border-[#7e2f1e]">
        {/* Books are measured in em, so a whole shelf shrinks together on smaller laptops. */}
        <ul className="flex shrink-0 flex-wrap items-end gap-x-1 max-lg:bg-[repeating-linear-gradient(180deg,transparent_0_300px,#7e2f1e_300px_314px,transparent_314px_338px)] lg:flex-nowrap xl:text-[length:clamp(0.8rem,1vw,1rem)]">
          {books.map((b) => {
            const cover = covers[b.spine.color] ?? covers.pale!
            const pulled = b.title === out
            return (
              <li key={b.title} className="flex h-[300px] items-end max-lg:mb-[38px] lg:h-[18.75em]">
                <button
                  type="button"
                  aria-pressed={pulled}
                  onClick={() => setOut(pulled ? null : b.title)}
                  className={cx('flex items-center justify-center rounded-t-[3px] transition-transform duration-200 ease-ui hover:-translate-y-2', pulled && '-translate-y-6 hover:-translate-y-6')}
                  style={{
                    width: `${b.spine.width / 16}em`,
                    height: `${b.spine.height / 16}em`,
                    color: cover.text,
                    backgroundColor: cover.back,
                    backgroundImage: 'linear-gradient(90deg, #ffffff2b 0 6px, transparent 6px calc(100% - 6px), #0000001a calc(100% - 6px))',
                  }}
                >
                  <span className="font-narrow max-h-[calc(100%-1.5em)] text-[1.0625em] font-semibold leading-none [writing-mode:vertical-rl]">{b.title}</span>
                  <span className="sr-only">, by {b.author}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <div aria-live="polite" className="max-lg:order-first max-lg:mb-2 max-lg:min-h-[7.5rem] lg:max-w-[24rem] lg:self-center lg:pb-6 xl:max-w-[16.5rem]">
          <p className="text-[1.1875rem] font-semibold leading-snug">{book ? book.title : hint.title}</p>
          {book && <p className="type-small mt-0.5 text-[#6a3a2b]">{book.author}</p>}
          <p className="mt-1.5">{book?.idea ?? hint.text}</p>
        </div>
      </div>
    </div>
  )
}

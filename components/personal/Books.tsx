'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Lit } from '@/components/ui/Lit'
import type { Book } from '@/content/types'
import { cx } from '@/lib/cx'
import { hill } from '@/lib/hill'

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
    <section id="books" data-rest="1184" tabIndex={-1} aria-labelledby="books-title" className="overflow-x-clip bg-apricot nav:-scroll-mt-20">
      <div className="wrap pb-16 pt-16 nav:pt-28">
        <h2 id="books-title" className="heading dawn text-[clamp(2.25rem,3.75vw,4.25rem)]">
          On the shelf
        </h2>
        <div className="mt-8 grid gap-x-12 gap-y-14 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          {read.length > 0 && <Shelf title="Read" books={read} room={550} hint={{ title: 'One idea each', text: 'Pull out any book to read the one idea I kept from it.' }} />}
          {next.length > 0 && <Shelf title="Want to read" books={next} room={310} hint={{ title: 'Next up', text: 'Spines stay pale until I finish the book, then they get their colour.' }} />}
        </div>
      </div>
    </section>
  )
}

/** The longest word of a title should fit on the cover in one piece. */
function titleSize({ title, spine }: Book) {
  const longest = Math.max(...title.split(/[\s-]+/).map((word) => word.length))
  return Math.min(1.25, Math.max(0.7, (0.042 * spine.height) / longest))
}

/** `room` is what one board holds next to the text. More books than that stand on several boards, below the text. */
function Shelf({ title, books, room, hint }: { title: string; books: Book[]; room: number; hint: { title: string; text: string } }) {
  const [out, setOut] = useState<string | null>(null)
  // The last book keeps its cover while it goes back.
  const [last, setLast] = useState<string | null>(null)
  const book = books.find((b) => b.title === out)
  const one = books.reduce((width, b) => width + b.spine.width + 4, 0) <= room
  const list = useRef<HTMLUListElement>(null)

  // A turned book is wider than its spine. Near the end of a board it moves inwards, so it covers neither the text nor the edge of the screen.
  function makeRoom() {
    const turned = list.current?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (!turned) return
    const place = turned.parentElement!
    const half = turned.offsetWidth * 0.4 + turned.offsetHeight * 0.31
    const middle = place.offsetLeft + place.offsetWidth / 2
    const free = Math.max(half, Math.min(list.current!.clientWidth - half, middle))
    turned.style.setProperty('--shift', `${Math.round(free - middle)}px`)
  }
  useEffect(() => {
    makeRoom()
    window.addEventListener('resize', makeRoom)
    return () => window.removeEventListener('resize', makeRoom)
  }, [out])

  return (
    <div>
      <h3 className="subheading type-sub">{title}</h3>
      <div className={cx('mt-3 flex flex-col gap-x-6', one && 'lg:mt-0 lg:flex-row lg:border-b-[14px] lg:border-[#7e2f1e]')}>
        {/* Books are measured in em, so a whole shelf shrinks together on smaller laptops. */}
        <ul
          ref={list}
          className={cx(
            'boards relative flex flex-wrap items-end gap-x-1 xl:text-[length:clamp(0.8rem,1vw,1rem)]',
            one && 'shrink-0 lg:flex-nowrap lg:bg-none',
          )}
        >
          {books.map((b) => {
            const cover = covers[b.spine.color] ?? covers.pale!
            const pulled = b.title === out
            return (
              <li key={b.title} className={cx('mb-[2.375em] flex h-[18.75em] items-end', one && 'lg:mb-0')}>
                <button
                  type="button"
                  aria-pressed={pulled}
                  onClick={() => {
                    setLast(out)
                    setOut(pulled ? null : b.title)
                  }}
                  className="book"
                  style={{ '--w': `${b.spine.width / 16}em`, '--h': `${b.spine.height / 16}em`, '--back': cover.back, '--ink': cover.text } as CSSProperties}
                >
                  <span className="book-shadow" aria-hidden />
                  <span className="book-body">
                    <span className="book-top" aria-hidden />
                    <span className="book-cover" aria-hidden>
                      {(pulled || b.title === last) && (
                        <>
                          <svg viewBox="0 0 100 150" preserveAspectRatio="xMaxYMax slice" fill="none" stroke="currentColor">
                            {hill(b.title).map((d) => (
                              <path key={d} d={d} vectorEffect="non-scaling-stroke" />
                            ))}
                          </svg>
                          <span className="subheading" style={{ fontSize: `${titleSize(b)}em` }}>
                            {b.title}
                          </span>
                          <span>{b.author}</span>
                        </>
                      )}
                    </span>
                    <span className="book-spine">
                      <span className="font-narrow">{b.title}</span>
                    </span>
                  </span>
                  <span className="sr-only">, by {b.author}</span>
                </button>
              </li>
            )
          })}
        </ul>
        <div aria-live="polite" className={cx('shelf-note order-first mb-4 min-h-32', one && 'lg:static lg:mb-0 lg:order-none lg:min-h-0 lg:max-w-[24rem] lg:self-center lg:p-0 lg:pb-6 xl:max-w-[16.5rem]')}>
          <Lit on={out} className="text-[1.1875rem] font-semibold leading-snug">
            {book ? book.title : hint.title}
          </Lit>
          {book && <p className="type-small mt-0.5 text-[#6a3a2b]">{book.author}</p>}
          <Lit on={out} className="mt-1.5">
            {book?.idea ?? hint.text}
          </Lit>
        </div>
      </div>
    </div>
  )
}

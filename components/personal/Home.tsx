import { ButtonLink } from '@/components/ui/Button'
import { MountainView } from '@/components/ui/Scene'
import { articles } from '@/content/articles'
import { books } from '@/content/books'
import { hobbies } from '@/content/hobbies'
import { treks } from '@/content/treks'
import { cx } from '@/lib/cx'
import { personalLine } from '@/lib/personal'
import { visible } from '@/lib/samples'

/** "3 climbed, 1 planned", without the parts that are zero. */
const tally = (parts: [number, string][]) =>
  parts
    .filter(([n]) => n > 0)
    .map(([n, what]) => `${n} ${what}`)
    .join(', ')

export function Home() {
  const [shelf, desk, log, rest] = [visible(books), visible(articles), visible(treks), visible(hobbies)]
  const read = shelf.filter((b) => b.shelf === 'read').length
  const published = desk.filter((a) => a.status === 'Published').length
  const climbed = log.filter((t) => !t.planned).length
  const cards = [
    { id: 'books', name: 'Books', note: tally([[read, 'read'], [shelf.length - read, 'waiting']]), show: shelf.length > 0 },
    { id: 'writing', name: 'Writing', note: tally([[published, 'published'], [desk.length - published, 'on the way']]), show: desk.length > 0 },
    { id: 'treks', name: 'Treks', note: tally([[climbed, 'climbed'], [log.length - climbed, 'planned']]), show: log.length > 0 },
    rest.length > 0 ? { id: 'hobbies', name: 'Other hobbies', note: 'The rest of the week', show: true } : { id: 'side-projects', name: 'Side projects', note: 'Small apps, built for fun', show: true },
  ].filter((card) => card.show)
  const nothingElse = cards.every((card) => card.id === 'side-projects')

  return (
    <section data-window="home" aria-labelledby="hero-title" className="relative isolate overflow-hidden">
      <MountainView priority name="day" alt="The same mountain in warm daylight, under a clear apricot sky." />
      <div className="wrap full-screen flex flex-col pb-7 pt-24 sm:pb-11 nav:pt-[max(8rem,14.9svh)]">
        <h1 id="hero-title" className="heading type-hero !leading-none">
          <span className="block sm:whitespace-nowrap">Same mountain, </span>
          <span className="block sm:whitespace-nowrap">day off.</span>
        </h1>
        <p className="type-lede mt-5 max-w-[34rem] sm:mt-7">{personalLine({ books: shelf.length, articles: desk.length, treks: log.length })}</p>
        {nothingElse ? (
          <p className="mt-8 flex">
            <ButtonLink href="#side-projects">View side projects</ButtonLink>
          </p>
        ) : (
          <ul className="mt-auto grid grid-cols-2 gap-2.5 pt-16 sm:gap-3 lg:grid-cols-4 lg:gap-4">
            {cards.map((card) => (
              <li key={card.id}>
                <a href={`#${card.id}`} className="group flex h-full flex-col justify-center rounded-sm bg-cream forced-colors:border px-3 py-3.5 transition-colors duration-200 ease-ui hover:bg-white sm:px-5 lg:min-h-[6.45rem] lg:px-[1.4rem]">
                  <span className="subheading type-sub underline-offset-[5px] group-hover:underline max-sm:!text-lg">{card.name}</span>
                  <span className="mt-1 text-quiet max-sm:text-[0.9375rem] max-sm:leading-snug">{card.note}</span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>
      {/* The books stand on apricot, every other section on cream. */}
      <div aria-hidden className={cx('fade-home', shelf.length === 0 && '[--into:var(--color-cream)]')} />
    </section>
  )
}

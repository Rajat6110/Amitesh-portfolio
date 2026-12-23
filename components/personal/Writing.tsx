import type { Article } from '@/content/types'

const label: Record<Article['status'], string> = {
  Idea: 'border-[1.5px] border-[#a5603f] text-[#7a3420]',
  Drafting: 'border-[1.5px] border-apricot bg-apricot text-ink',
  Published: 'border-[1.5px] border-ink bg-ink text-white',
}

export function Writing({ articles }: { articles: Article[] }) {
  return (
    <section id="writing" data-cream tabIndex={-1} aria-labelledby="writing-title" className="bg-cream">
      <div className="wrap py-16 lg:pb-24 lg:pt-12">
        <h2 id="writing-title" className="heading text-[clamp(1.875rem,2.85vw,3.25rem)]">
          On the writing desk
        </h2>
        <ul className="mt-7 grid gap-4 md:grid-cols-3 lg:gap-5">
          {articles.map((article) => (
            <li key={article.title} className="flex min-h-[12.8rem] flex-col rounded-md bg-white p-7 md:max-lg:p-5">
              <p className={`self-start rounded-full px-[0.7rem] py-[0.3rem] text-[0.9375rem] font-semibold leading-tight ${label[article.status]}`}>{article.status}</p>
              <h3 className="heading mt-4 text-[clamp(1.25rem,1.56vw,1.625rem)] !leading-[1.14] !tracking-[-0.015em]">{article.title}</h3>
              <div className="mt-auto pt-5">
                {article.href ? (
                  <a href={article.href} target="_blank" rel="noreferrer" className="font-semibold text-accent-text underline-offset-4 hover:underline">
                    Read the article<span className="sr-only">: {article.title}, opens in a new tab</span>
                  </a>
                ) : (
                  <p className="text-quiet">{article.about}</p>
                )}
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

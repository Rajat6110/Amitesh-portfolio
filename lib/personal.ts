/** The first sentence of the personal side. It never promises something that is not there yet. */
export function personalLine({ books, articles, treks }: { books: number; articles: number; treks: number }) {
  const found = [books > 0 && 'books', articles > 0 && 'half-written articles', treks > 0 && 'long walks uphill'].filter((part) => part !== false)
  if (found.length === 0) return 'The small apps I build for fun, when nobody is waiting for them.'
  const last = found.pop()
  return `The ${found.length > 0 ? `${found.join(', ')} and ${last}` : last} that happen when the laptop is closed.`
}

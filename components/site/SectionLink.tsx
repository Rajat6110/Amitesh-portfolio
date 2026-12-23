import Link from 'next/link'
import type { ComponentProps } from 'react'

/** Leads to a section. On its own page the browser goes there, from any other page the site changes without loading again. */
export function SectionLink({ page, id, here, ...rest }: Omit<ComponentProps<'a'>, 'href' | 'id'> & { page: string; id: string; here: string }) {
  return here === page ? <a href={`#${id}`} {...rest} /> : <Link href={`${page}#${id}`} {...rest} />
}

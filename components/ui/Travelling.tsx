import { ViewTransition, type ReactNode } from 'react'

/**
 * The name or the picture of a project. While a case study opens, it travels to its place on the new page.
 * On the page that is left, only the project that is being opened may have `going`. Otherwise the other ones would move as well.
 */
export function Travelling({ part, slug, going = true, children }: { part: 'title' | 'face'; slug: string; going?: boolean; children: ReactNode }) {
  return (
    <ViewTransition name={going ? `${part}-${slug}` : undefined} share="morph" default="none">
      {children}
    </ViewTransition>
  )
}

import Link from 'next/link'
import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'

export const buttonLook = {
  base: 'inline-flex min-h-[3.25rem] items-center justify-center gap-2.5 rounded-sm px-4 text-base font-semibold leading-tight tracking-[-0.005em] transition-colors duration-200 ease-ui sm:min-h-14 sm:px-[1.6rem] sm:text-[1.0625rem]',
  solid: 'bg-accent text-on-accent forced-colors:border-[1.5px] hover:bg-[color-mix(in_oklab,var(--accent),white_18%)]',
  outline: 'border-[1.5px] border-edge bg-ground/35 text-text hover:border-text hover:bg-ground/60',
  /** On its own, without the base. */
  outlineSmall:
    'inline-flex min-h-11 items-center justify-center rounded-sm border-[1.5px] border-edge bg-ground/35 px-[1.1rem] text-base font-semibold leading-tight tracking-[-0.005em] text-text transition-colors duration-200 ease-ui hover:border-text hover:bg-ground/60',
}

type Props = Omit<ComponentProps<'a'>, 'href'> & { href: string; look?: 'solid' | 'outline' }

/** A link that looks like a button. Pages inside the site use the router. */
export function ButtonLink({ href, look = 'solid', className, ...rest }: Props) {
  const classes = cx(buttonLook.base, buttonLook[look], className)
  if (href.startsWith('/') && !rest.download && !rest.target) return <Link href={href} className={classes} {...rest} />
  const outside = href.startsWith('http')
  return <a href={href} className={classes} {...(outside && { target: '_blank', rel: 'noreferrer' })} {...rest} />
}

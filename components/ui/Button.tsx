import Link from 'next/link'
import type { ComponentProps, ReactNode } from 'react'
import { cx } from '@/lib/cx'
import { signFor, type Sign } from '@/lib/signs'
import { SignMark } from './SignMark'

interface Look {
  /** One solid button on a screen leads the way. Everything else is glass. */
  look?: 'solid' | 'glass'
  size?: 'small' | 'tiny'
}

const looks = ({ look = 'solid', size }: Look, more?: string) => cx('button', `button-${look}`, size && `button-${size}`, more)

const Face = ({ sign, children }: { sign: Sign; children: ReactNode }) => (
  <>
    <span>{children}</span>
    <SignMark sign={sign} />
  </>
)

/** A link that looks like a button. Its address picks the sign, and pages inside the site use the router. */
export function ButtonLink({ href, look, size, className, children, ...rest }: Omit<ComponentProps<'a'>, 'href'> & Look & { href: string }) {
  const all = { href, className: looks({ look, size }, className), children: <Face sign={signFor(href, Boolean(rest.download))}>{children}</Face>, ...rest }
  if (href.startsWith('/') && !rest.download && !rest.target) return <Link {...all} />
  return <a {...(href.startsWith('http') && { target: '_blank', rel: 'noreferrer' })} {...all} />
}

/** A button that does something on this page. */
export function Button({ sign, look, size, className, children, ...rest }: ComponentProps<'button'> & Look & { sign: Sign }) {
  return (
    <button type="button" className={looks({ look, size }, className)} {...rest}>
      <Face sign={sign}>{children}</Face>
    </button>
  )
}

/** Only the look, for a place inside a larger link. */
export function ButtonFace({ sign, look, size, className, children }: Look & { sign: Sign; className?: string; children: ReactNode }) {
  return (
    <span className={looks({ look, size }, className)}>
      <Face sign={sign}>{children}</Face>
    </span>
  )
}

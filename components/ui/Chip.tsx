'use client'

import * as m from 'motion/react-m'
import type { ComponentProps } from 'react'
import { cx } from '@/lib/cx'
import { curves } from '@/motion/easing'

type Props = ComponentProps<'button'> & {
  /** The choices that share one light fill. */
  group: string
  /** What is chosen in this group. The fill only moves when this changes. */
  chosen: string | null
  on: boolean
}

/** One of several choices. It lives inside <Moving> and a box with the class "chips". */
export function Chip({ group, chosen, on, className, children, ...rest }: Props) {
  return (
    <button type="button" aria-pressed={on} className={cx('chip', className)} {...rest}>
      <span>{children}</span>
      {on && <m.span aria-hidden layoutId={`${group}-fill`} layoutDependency={chosen} transition={{ duration: 0.45, ease: curves.scene }} style={{ borderRadius: 99 }} className="thumb" />}
    </button>
  )
}

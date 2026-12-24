import type { ReactNode } from 'react'
import { cx } from '@/lib/cx'

export function SectionTitle({ id, children, className }: { id: string; children: ReactNode; className?: string }) {
  return (
    <h2 id={id} className={cx('heading type-section dawn', className)}>
      {children}
    </h2>
  )
}

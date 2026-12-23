'use client'

import { useLayoutEffect, useRef } from 'react'
import { roles } from '@/content/roles'
import { cx } from '@/lib/cx'
import { chooseRole, isRole, useRole } from '@/lib/role'

/** The choice from the home screen, next to the things it puts in order. */
export function RoleSelect({ label, className }: { label: string; className?: string }) {
  const current = useRole()
  const box = useRef<HTMLLabelElement>(null)
  const top = useRef<number | null>(null)
  const place = () => box.current!.getBoundingClientRect().top

  // A role also changes what is further up. The page follows, so the control stays where the visitor just used it.
  useLayoutEffect(() => {
    if (top.current !== null) window.scrollBy({ top: place() - top.current, behavior: 'instant' })
    top.current = null
  }, [current])

  return (
    <label ref={box} className={cx('relative inline-flex min-h-11 items-center gap-2 [overflow-anchor:none]', className)}>
      <span className="text-quiet">{label}</span>
      <select
        value={current ?? ''}
        onChange={({ target }) => {
          top.current = place()
          chooseRole(isRole(target.value) ? target.value : null)
        }}
        className="min-h-11 cursor-pointer appearance-none bg-transparent pr-5 [field-sizing:content] font-semibold text-text transition-colors duration-200 hover:text-accent-text [&>option]:bg-raised [&>option]:text-text"
      >
        <option value="">any role</option>
        {roles.map(({ id, title }) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
      <svg viewBox="0 0 12 12" className="pointer-events-none absolute right-0 size-3" fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="m2 4 4 4 4-4" />
      </svg>
    </label>
  )
}

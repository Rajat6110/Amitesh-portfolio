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
    <label ref={box} className={cx('chip inline-flex min-h-11 items-center pl-4 [--sign:1.75rem] [overflow-anchor:none]', className)}>
      <span className="text-quiet">{label}</span>
      <select
        value={current ?? ''}
        onChange={({ target }) => {
          top.current = place()
          chooseRole(isRole(target.value) ? target.value : null)
        }}
        className="min-h-[2.625rem] cursor-pointer appearance-none rounded-full bg-transparent pl-2 pr-11 [field-sizing:content] font-semibold text-text [&>option]:bg-raised [&>option]:text-text"
      >
        <option value="">any role</option>
        {roles.map(({ id, title }) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </select>
      <span aria-hidden className="sign pointer-events-none absolute! right-1.5 bg-[#ffffff21]">
        <svg viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="m2.5 4.5 3.5 3.5 3.5-3.5" />
        </svg>
      </span>
    </label>
  )
}

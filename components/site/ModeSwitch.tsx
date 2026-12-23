'use client'

import Link from 'next/link'
import { useRole } from '@/lib/role'
import { cx } from '@/lib/cx'
import type { Mode } from './nav'

/** Two links, so it works with the keyboard, the back button and without JavaScript. */
export function ModeSwitch({ mode, tinted = false, className }: { mode: Mode; tinted?: boolean; className?: string }) {
  const role = useRole()
  const sides = [
    { mode: 'professional', label: 'Professional', href: role ? `/?role=${role}` : '/' },
    { mode: 'personal', label: 'Personal', href: '/personal' },
  ] as const

  return (
    <nav
      aria-label="Professional or personal"
      className={cx(
        'flex shrink-0 rounded-full p-[3px] text-[0.8125rem] font-semibold leading-none max-[23.4rem]:text-xs xs:text-sm sm:p-[5px] sm:text-base',
        mode === 'professional' ? 'border-[1.5px] border-[#5c5c60] bg-[#212123]' : cx('p-[4.5px] transition-colors duration-200 sm:p-[6.5px]', tinted ? 'bg-[#ffe3c0]' : 'bg-cream'),
        className,
      )}
    >
      {sides.map((side) => {
        const active = side.mode === mode
        return (
          <Link
            key={side.mode}
            href={side.href}
            aria-current={active ? 'page' : undefined}
            className={cx(
              'flex h-9 items-center rounded-full px-[11px] transition-colors duration-200 ease-ui max-[23.4rem]:px-2 sm:h-[41px] sm:px-[18px]',
              mode === 'professional'
                ? active
                  ? 'bg-paper text-[#161617]'
                  : 'text-[#d0cfce] hover:text-white'
                : active
                  ? 'bg-ink text-white'
                  : 'text-ink hover:bg-apricot/60',
            )}
          >
            {side.label}
          </Link>
        )
      })}
    </nav>
  )
}

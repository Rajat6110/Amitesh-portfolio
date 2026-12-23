'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useRole } from '@/lib/role'
import { cx } from '@/lib/cx'
import type { Mode } from './nav'

/** Two links, so it works with the keyboard, the back button and without JavaScript. */
export function ModeSwitch({ mode, tinted = false, className }: { mode: Mode; tinted?: boolean; className?: string }) {
  const role = useRole()
  const path = usePathname()
  const sides = [
    { mode: 'professional', label: 'Professional', page: '/', href: role ? `/?role=${role}` : '/' },
    { mode: 'personal', label: 'Personal', page: '/personal', href: '/personal' },
  ] as const

  return (
    <nav
      aria-label="Professional or personal"
      data-arrive="5"
      className={cx(
        'relative flex shrink-0 rounded-full p-[3px] text-[0.8125rem] font-semibold leading-none max-[23.4rem]:text-xs xs:text-sm sm:p-[5px] sm:text-base',
        mode === 'professional' ? 'border-[1.5px] border-[#5c5c60] bg-[#212123]' : cx('p-[4.5px] forced-colors:border transition-colors duration-200 sm:p-[6.5px]', tinted ? 'bg-[#ffe3c0]' : 'bg-cream'),
        className,
      )}
    >
      {sides.map((side) => {
        const active = side.mode === mode
        return (
          <Link
            key={side.mode}
            data-side={side.mode}
            href={side.href}
            aria-current={active ? (path === side.page ? 'page' : 'true') : undefined}
            className={cx(
              'relative flex h-9 items-center rounded-full px-[11px] after:absolute after:inset-x-0 after:-inset-y-1 after:content-[""] transition-colors duration-200 ease-ui max-[23.4rem]:px-2 sm:h-[41px] sm:px-[18px]',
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

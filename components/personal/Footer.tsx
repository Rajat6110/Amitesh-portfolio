import Link from 'next/link'
import { profile } from '@/content/profile'

export function Footer() {
  const links = [
    { label: 'Email', href: `mailto:${profile.email}` },
    { label: 'GitHub', href: profile.github.href },
    { label: 'LinkedIn', href: profile.linkedin.href },
  ]
  return (
    <footer className="bg-ink text-cream">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-2 py-8 [--focus:#ffc79c]">
        <Link href="/" className="flex min-h-11 items-center font-semibold underline decoration-[#ff7a33] underline-offset-[6px]">
          Back to work
        </Link>
        <ul className="flex flex-wrap gap-x-7">
          {links.map((link) => (
            <li key={link.label}>
              <a href={link.href} className="flex min-h-11 items-center underline-offset-4 hover:underline">
                {link.label}
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}

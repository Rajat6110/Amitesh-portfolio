import { ButtonLink } from '@/components/ui/Button'
import { profile } from '@/content/profile'

/** The dark end of a light page, and the way back to the dark one. */
export function Footer() {
  const links = [
    { label: 'Email', href: `mailto:${profile.email}` },
    { label: 'GitHub', href: profile.github.href },
    { label: 'LinkedIn', href: profile.linkedin.href },
  ]
  return (
    <footer data-mode="professional" className="bg-ink text-cream">
      <div className="wrap flex flex-wrap items-center justify-between gap-x-10 gap-y-5 py-10">
        <ButtonLink href="/">Back to work</ButtonLink>
        <ul className="flex flex-wrap gap-2.5">
          {links.map((link) => (
            <li key={link.label}>
              <ButtonLink href={link.href} look="glass" size="small">
                {link.label}
              </ButtonLink>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  )
}

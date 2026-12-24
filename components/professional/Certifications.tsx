import { ButtonLink } from '@/components/ui/Button'
import { Leaning } from '@/components/ui/Leaning'
import { certifications } from '@/content/certifications'

export function Certifications() {
  return (
    <div id="certifications" tabIndex={-1} className="wrap pb-24 pt-12 lg:pb-28 xl:pt-5">
      <h2 className="subheading type-sub">Certifications</h2>
      <Leaning className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {certifications.map((certificate) => (
          <li key={certificate.name}>
            <div className="flex h-full flex-col rounded-sm bg-[#222223] px-[1.4rem] py-5 forced-colors:border xl:min-h-[8.7rem]">
              <h3 className="strong-label text-[1.1875rem] leading-snug">{certificate.name}</h3>
              <p className="mt-1.5 text-base text-quiet">
                {certificate.issuer}, {certificate.date}
              </p>
              {certificate.proof && (
                <span className="mt-auto pt-4">
                  <ButtonLink href={certificate.proof} look="glass" size="small">
                    Verify<span className="sr-only"> {certificate.name}, opens in a new tab</span>
                  </ButtonLink>
                </span>
              )}
            </div>
          </li>
        ))}
      </Leaning>
    </div>
  )
}

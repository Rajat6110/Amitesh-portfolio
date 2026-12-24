import { ButtonLink } from '@/components/ui/Button'
import { Leaning } from '@/components/ui/Leaning'
import { certifications } from '@/content/certifications'
import { hill } from '@/lib/hill'

export function Certifications() {
  return (
    <div id="certifications" tabIndex={-1} className="wrap pb-24 pt-12 lg:pb-28 xl:pt-5">
      <h2 className="subheading type-sub">Certifications</h2>
      <Leaning className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {certifications.map((certificate) => (
          <li key={certificate.name}>
            <div className="lamp peak flex h-full min-h-[10.5rem] flex-col rounded-md bg-[#1b1b1c] px-[1.4rem] py-5 forced-colors:border xl:min-h-[12rem]">
              <Peak name={certificate.name} />
              <h3 className="strong-label max-w-[15rem] text-[1.1875rem] leading-snug">{certificate.name}</h3>
              <p className="mt-1.5 text-base text-quiet">
                {certificate.issuer}
                <br />
                {certificate.date}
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

/** Every certificate is a peak of its own. The same lines are there twice: once in the dark, once in the light of the pointer. */
function Peak({ name }: { name: string }) {
  const lines = hill(name).map((d) => <path key={d} d={d} vectorEffect="non-scaling-stroke" />)
  return (
    <span aria-hidden>
      {['peak-dark', 'peak-lit'].map((look) => (
        <svg key={look} viewBox="-26 58 128 78" preserveAspectRatio="xMaxYMax slice" fill="none" className={`${look} absolute inset-0 size-full rounded-md`}>
          {lines}
        </svg>
      ))}
    </span>
  )
}

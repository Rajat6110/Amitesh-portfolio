import type { Hobby } from '@/content/types'
import { cx } from '@/lib/cx'

const looks = ['bg-apricot text-ink', 'bg-ink text-white', 'bg-[#cf3a1a] text-white', 'bg-white text-ink']

export function Hobbies({ hobbies }: { hobbies: Hobby[] }) {
  if (hobbies.length === 0) return null
  return (
    <div id="hobbies" tabIndex={-1} className="mt-14">
      <h2 className="subheading type-sub">Other hobbies</h2>
      <ul className="mt-5 grid grid-cols-2 gap-3">
        {hobbies.map((hobby, i) => (
          <li key={hobby.name} className={cx('flex min-h-[6.5rem] flex-col justify-end rounded-md px-[1.15rem] py-3.5 forced-colors:border', looks[i % looks.length])}>
            <span className="subheading text-[clamp(1.0625rem,1.25vw,1.375rem)] !leading-snug">{hobby.name}</span>
            <span className="type-small leading-snug">{hobby.line}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

import type { ReactNode } from 'react'
import type { Sign } from '@/lib/signs'

/** All drawn on 24 by 24, with the same line. The words beside a sign say the same, so screen readers skip it. */
const marks: Record<Sign, ReactNode> = {
  trail: (
    <>
      <path pathLength={1} d="M4 20c4.5 0 3.5-5.5 8-6s2.5-5 5.5-7.5" />
      <circle cx="19" cy="5" r="2" fill="currentColor" />
    </>
  ),
  back: <path d="M19.5 12H5M11 6l-6 6 6 6" />,
  out: <path d="M7 17 17 7M8.5 7H17v8.5" />,
  download: (
    <>
      <path d="M12 4v11M7 10.5l5 5 5-5" />
      <path d="M5 20h14" />
    </>
  ),
  github: (
    <path
      fill="currentColor"
      stroke="none"
      transform="translate(2.4 2.4) scale(1.2)"
      d="M8 0c4.42 0 8 3.58 8 8a8.013 8.013 0 0 1-5.45 7.59c-.4.08-.55-.17-.55-.38 0-.27.01-1.13.01-2.2 0-.75-.25-1.23-.54-1.48 1.78-.2 3.65-.88 3.65-3.95 0-.88-.31-1.59-.82-2.15.08-.2.36-1.02-.08-2.12 0 0-.67-.22-2.2.82-.64-.18-1.32-.27-2-.27-.68 0-1.36.09-2 .27-1.53-1.03-2.2-.82-2.2-.82-.44 1.1-.16 1.92-.08 2.12-.51.56-.82 1.28-.82 2.15 0 3.06 1.86 3.75 3.64 3.95-.23.2-.44.55-.51 1.07-.46.21-1.61.55-2.33-.66-.15-.24-.6-.83-1.23-.82-.67.01-.27.38.01.53.34.19.73.9.82 1.13.16.45.68 1.31 2.69.94 0 .67.01 1.3.01 1.49 0 .21-.15.45-.55.38A7.995 7.995 0 0 1 0 8c0-4.42 3.58-8 8-8Z"
    />
  ),
  linkedin: (
    <path
      fill="currentColor"
      stroke="none"
      d="M4.9 9.6h3.3V19H4.9zM6.55 4.7a1.9 1.9 0 1 1 0 3.8 1.9 1.9 0 0 1 0-3.8M10.4 9.6h3.15v1.3c.55-.95 1.65-1.55 3.05-1.55 2.7 0 3.7 1.65 3.7 4.35V19h-3.3v-4.7c0-1.3-.4-2.15-1.55-2.15-1.2 0-1.75.85-1.75 2.25V19h-3.3z"
    />
  ),
  play: <path fill="currentColor" d="M9 7v10l8-5z" />,
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2" />
      <path d="m4.5 7.5 7.5 5.5 7.5-5.5" />
    </>
  ),
  phone: <path d="M6.4 4h2.9l1.5 4-2 1.5a11.5 11.5 0 0 0 5.7 5.7l1.5-2 4 1.5v2.9a2.1 2.1 0 0 1-2.3 2.1A15.8 15.8 0 0 1 4.3 6.3 2.1 2.1 0 0 1 6.4 4Z" />,
  copy: (
    <>
      <rect x="9" y="9" width="10.5" height="10.5" rx="2" />
      <path d="M15 5.5a1 1 0 0 0-1-1H6a1.5 1.5 0 0 0-1.5 1.5v8a1 1 0 0 0 1 1" />
    </>
  ),
  done: <path pathLength={1} d="m5 12.5 4.7 4.7L19 7.5" />,
  map: (
    <>
      <path d="M12.5 4.5c4.3 0 7.5 2.8 7.5 7s-3.7 8-8.2 8S4 16.7 4 12.6s4.2-8.1 8.5-8.1Z" />
      <path d="M12.9 9c1.9 0 3 1.2 3 2.8s-1.6 3.2-3.6 3.2S9 13.8 9 12.3 11 9 12.9 9Z" />
    </>
  ),
  list: <path d="M9.5 6.5h10M9.5 12h10M9.5 17.5h10M5 6.5h.01M5 12h.01M5 17.5h.01" />,
  skip: <path d="m5 6 6 6-6 6M13 6l6 6-6 6" />,
  again: (
    <>
      <path d="M19.6 13.5a7.8 7.8 0 1 1-2.1-6.9L20 9" />
      <path d="M20 4.5V9h-4.5" />
    </>
  ),
}

export function SignMark({ sign }: { sign: Sign }) {
  return (
    <span aria-hidden data-sign={sign} className="sign">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {marks[sign]}
      </svg>
    </span>
  )
}

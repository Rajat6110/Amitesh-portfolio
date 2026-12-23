import { cx } from '@/lib/cx'

/** The trail down the side of a list. motion/scroll/thread.ts lets it grow with the scrolling. */
export function Thread({ className }: { className?: string }) {
  return (
    <span aria-hidden data-thread className={cx('absolute w-[3px] bg-line', className)}>
      <span className="absolute inset-0 origin-top scale-y-(--drawn,1) bg-accent shadow-[0_0_12px_#ff7a33b3]" />
    </span>
  )
}

import type { ReactNode } from 'react'

/**
 * A row that drifts sideways on its own, forever. The content is rendered twice so the loop is seamless;
 * the copy is hidden from screen readers. It pauses under the pointer and stands still under reduced motion.
 */
export default function Marquee({ children, seconds = 40, className = '', label }: { children: ReactNode; seconds?: number; className?: string; label: string }) {
  return (
    <div className={`marquee ${className}`} role="group" aria-label={label} style={{ ['--marquee-s' as string]: `${seconds}s` }}>
      <div className="marquee__track">
        <ul className="marquee__set">{children}</ul>
        <ul className="marquee__set" aria-hidden="true">{children}</ul>
      </div>
    </div>
  )
}

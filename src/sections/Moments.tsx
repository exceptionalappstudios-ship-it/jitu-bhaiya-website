import { useRef } from 'react'
import { ArrowLeft, ArrowRight } from 'lucide-react'
import Photo, { captionOf } from '../components/Photo'
import SectionHead from '../components/SectionHead'

const SHOTS = [
  '2024-phone-lights-21',
  '2025-participants-listening-02',
  '2026-participants-writing-14',
  'unknown-meditation-closeup-04',
  '2026-participants-smiling-17',
  '2026-blessing-26',
  'unknown-hand-raised-question-12',
  '2024-cake-cutting-05',
  '2026-writing-by-the-wall-25',
  'unknown-group-meditation-13',
  '2025-jitu-on-stage-08',
  'unknown-registration-desk-15',
]

/** A strip of photographs from past sessions. Scrolls sideways by touch, trackpad, arrow keys or the two buttons. */
export default function Moments() {
  const strip = useRef<HTMLUListElement>(null)
  const move = (dir: 1 | -1) => {
    const el = strip.current
    if (!el) return
    el.scrollBy({ left: dir * Math.max(280, el.clientWidth * 0.8), behavior: 'smooth' })
  }
  return (
    <section id="moments" className="section section--deep" aria-labelledby="moments-title">
      <div className="wrap moments-head">
        <SectionHead kicker="From the hall" title="Moments you can't plan." id="moments-title">
          Real photographs from the 2024, 2025 and 2026 sessions.
        </SectionHead>
        <div className="strip__nav">
          <button type="button" className="roundbtn" onClick={() => move(-1)} aria-label="Previous photographs">
            <ArrowLeft size={22} strokeWidth={2.6} aria-hidden="true" />
          </button>
          <button type="button" className="roundbtn" onClick={() => move(1)} aria-label="Next photographs">
            <ArrowRight size={22} strokeWidth={2.6} aria-hidden="true" />
          </button>
        </div>
      </div>
      <ul
        ref={strip}
        className="strip"
        tabIndex={0}
        aria-label="Photographs from past sessions"
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') move(1)
          if (e.key === 'ArrowLeft') move(-1)
        }}
      >
        {SHOTS.map((stem) => (
          <li key={stem} className="strip__item">
            <figure>
              <Photo stem={stem} sizes="(max-width: 700px) 78vw, 420px" />
              <figcaption>{captionOf(stem)}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
    </section>
  )
}

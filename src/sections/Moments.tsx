import Photo, { captionOf } from '../components/Photo'
import SectionHead from '../components/SectionHead'
import Marquee from '../components/Marquee'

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

/** A strip of photographs from past sessions that drifts sideways on its own and pauses under the pointer. */
export default function Moments() {
  return (
    <section id="moments" className="section section--deep" aria-labelledby="moments-title">
      <div className="wrap">
        <SectionHead kicker="From the sessions" title="Moments you can't plan." id="moments-title">
          Real photographs from the 2024, 2025 and 2026 sessions.
        </SectionHead>
      </div>
      <Marquee label="Photographs from past sessions" seconds={70} className="strip">
        {SHOTS.map((stem) => (
          <li key={stem} className="strip__item">
            <figure>
              <Photo stem={stem} sizes="(max-width: 700px) 70vw, 400px" />
              <figcaption>{captionOf(stem)}</figcaption>
            </figure>
          </li>
        ))}
      </Marquee>
    </section>
  )
}

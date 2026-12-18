import { CalendarDays, DoorClosed, MapPin, Mic, Users } from 'lucide-react'
import { EVENT } from '../config/event'
import Photo from '../components/Photo'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

/** Moments every past session has had, each shown with a real photograph of it. */
const MOMENTS = [
  { stem: '2026-jitu-speaking-20', word: 'Listen', text: 'Jitu bhaiya sets up the year ahead.' },
  { stem: '2026-wristband-writing-27', word: 'Write', text: 'You put your plan on paper.' },
  { stem: '2026-meditation-24', word: 'Look within', text: 'Find the answers to your goals.' },
  { stem: '2026-dancing-celebration-18', word: 'Celebrate', text: 'Everyone starts the year together.' },
]

const POINTS = [
  { Icon: Users, text: `Open for all, ${EVENT.minAge} years and above.` },
  { Icon: CalendarDays, text: `${EVENT.dateLabel}, ${EVENT.timeLabel}.` },
  { Icon: DoorClosed, text: `Entry closes at ${EVENT.entryClosesLabel}, 15 minutes after the start. Late entry is not allowed.` },
  { Icon: Mic, text: `Led in person by ${EVENT.facilitator} (${EVENT.facilitatorNick}).` },
  { Icon: MapPin, text: `${EVENT.venue}, ${EVENT.venueAddress}.`, href: EVENT.mapUrl },
]

export default function Session() {
  return (
    <section id="session" className="section section--tint" aria-labelledby="session-title">
      <div className="wrap">
        <div className="split">
          <div>
            <SectionHead kicker="The session" title="One evening. A whole year." id="session-title">
              For {EVENT.edition} years, {EVENT.city} has started its new year at the Resolution Session. You walk in with
              intentions. You walk out with a clear plan in your own handwriting, daily habits to follow it, and a calmer
              mind.
            </SectionHead>
            <ul className="points">
              {POINTS.map(({ Icon, text, href }: { Icon: typeof POINTS[number]['Icon']; text: string; href?: string }, i) => (
                <Rise as="li" key={text} delay={i * 0.05}>
                  <span className="points__icon">
                    <Icon size={18} strokeWidth={2.5} aria-hidden="true" />
                  </span>
                  {href ? (
                    <a className="points__link" href={href} target="_blank" rel="noopener noreferrer">
                      {text}
                    </a>
                  ) : (
                    <span>{text}</span>
                  )}
                </Rise>
              ))}
            </ul>
          </div>
          <Rise as="figure" className="frame frame--tilt">
            <Photo stem="2026-hands-up-hall-28" sizes="(max-width: 900px) 92vw, 540px" />
            <figcaption>Every hand up, 2026</figcaption>
          </Rise>
        </div>

        <Rise className="moments__label">
          <h3>The shape of the evening</h3>
          <p>Photographs from past sessions. The schedule for {EVENT.dateShort} will be posted here.</p>
        </Rise>
        <ol className="moments">
          {MOMENTS.map((m, i) => (
            <Rise as="li" key={m.word} className="moment" delay={i * 0.07}>
              <Photo stem={m.stem} sizes="(max-width: 700px) 46vw, 270px" />
              <div className="moment__text">
                <span className="moment__word">{m.word}</span>
                <span>{m.text}</span>
              </div>
            </Rise>
          ))}
        </ol>
      </div>
    </section>
  )
}

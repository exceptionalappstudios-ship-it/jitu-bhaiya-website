import { EVENT } from '../config/event'
import { asset } from '../lib'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'
import Marquee from '../components/Marquee'

/** Figures as published on jitendrakhimlani.com. */
const STATS = [
  { value: '12', label: 'years of workshops' },
  { value: '2,00,000+', label: 'people at his sessions' },
  { value: '200+', label: 'Team Happiness volunteers' },
]

/** Organisations that have invited him to take sessions (the logo wall on the home page of jitendrakhimlani.com). */
const CLIENTS = [
  ['army', 'Indian Army'],
  ['gujarat-police', 'Gujarat Police'],
  ['railways', 'Indian Railways'],
  ['reliance', 'Reliance Industries'],
  ['lt', 'Larsen & Toubro'],
  ['bank-of-baroda', 'Bank of Baroda'],
  ['parul', 'Parul Institute'],
  ['navrachana', 'Navrachana University'],
  ['charusat', 'CHARUSAT'],
  ['mmu', 'Maharishi Markandeshwar University'],
  ['adit', 'A. D. Patel Institute of Technology'],
  ['inox-cva', 'INOX CVA'],
  ['enagic', 'Enagic'],
  ['rotary', 'Rotary International'],
  ['pawan', 'Pawan Group'],
  ['ankur', 'Ankur'],
  ['cube', 'Cube Construction Engineering'],
] as const

export default function Mentor() {
  return (
    <section id="jitu" className="section section--emerald mentor" aria-labelledby="jitu-title">
      <div className="wrap mentor__grid">
        <Rise as="figure" className="portrait">
          <img
            src={asset('mentor/jitu-720.webp')}
            srcSet={`${asset('mentor/jitu-400.webp')} 400w, ${asset('mentor/jitu-720.webp')} 800w`}
            sizes="(max-width: 900px) 70vw, 380px"
            alt="Jitu bhaiya in a navy kurta, speaking into a microphone with one hand reaching out, marigold garlands behind him"
            width={800}
            height={1000}
            loading="lazy"
            decoding="async"
          />
          <figcaption>
            <span>with</span> {EVENT.facilitator}
          </figcaption>
        </Rise>
        <div className="mentor__body">
          <SectionHead kicker={`Meet ${EVENT.facilitatorNick}`} title="12 years of going beyond." id="jitu-title">
            Senior Art of Living faculty, NLP trainer and life coach from {EVENT.city}.
          </SectionHead>
          <Rise>
            <p className="mentor__about">
              {EVENT.facilitatorNick} has spent 12 years helping students, professionals and families find direction and
              calm. He also mentors Team Happiness, the youth team behind seva drives across {EVENT.city}.
            </p>
          </Rise>
          <ul className="stats">
            {STATS.map((s, i) => (
              <Rise as="li" key={s.label} delay={i * 0.07}>
                <span className="stats__value">{s.value}</span>
                <span className="stats__label">{s.label}</span>
              </Rise>
            ))}
          </ul>
        </div>
      </div>
      <div className="mentor__trusted">
        <p className="mentor__trusted-label">Invited to speak at</p>
        <Marquee label="Organisations that have invited Jitu bhaiya to take sessions" seconds={48} className="logos">
          {CLIENTS.map(([file, name]) => (
            <li key={file} className="logos__tile">
              <img src={asset(`logos/${file}.png`)} alt={name} loading="lazy" decoding="async" />
            </li>
          ))}
        </Marquee>
      </div>
    </section>
  )
}

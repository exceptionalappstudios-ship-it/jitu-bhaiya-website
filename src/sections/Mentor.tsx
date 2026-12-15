import { ArrowUpRight } from 'lucide-react'
import { EVENT } from '../config/event'
import { asset } from '../lib'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

/** Figures and biography as published on jitendrakhimlani.com. */
const STATS = [
  { value: '12', label: 'years of workshops' },
  { value: '2,00,000+', label: 'people at his sessions' },
  { value: '200+', label: 'Team Happiness volunteers' },
]

export default function Mentor() {
  const portrait = 'photos/cards/2025-jitu-portrait-mic-10'
  return (
    <section id="jitu" className="section section--emerald" aria-labelledby="jitu-title">
      <div className="wrap split split--mentor">
        <Rise as="figure" className="portrait">
          <img
            src={asset(`${portrait}-720.webp`)}
            srcSet={`${asset(`${portrait}-400.webp`)} 400w, ${asset(`${portrait}-720.webp`)} 720w`}
            sizes="(max-width: 900px) 78vw, 420px"
            alt="Jitu bhaiya laughing with a microphone in hand at the 2025 session"
            width={720}
            height={900}
            loading="lazy"
            decoding="async"
          />
          <figcaption>
            <span>with</span> {EVENT.facilitator}
          </figcaption>
        </Rise>
        <div>
          <SectionHead kicker={`Meet ${EVENT.facilitatorNick}`} title="12 years of going beyond." id="jitu-title">
            {EVENT.facilitator}, known to thousands as {EVENT.facilitatorNick}, is a senior Art of Living faculty, motivational
            speaker, NLP trainer and life transformation coach based in {EVENT.city}.
          </SectionHead>
          <Rise>
            <p className="prose">
              He has been conducting workshops for youth, corporates, children and adults for the past 12 years. More than
              2,00,000 people have attended his workshops, sessions and seminars at universities, institutes, companies and
              government organisations. He also founded and mentors Team Happiness, the youth team behind the #SevaTrend
              movement and seva drives across {EVENT.city}.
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
          <Rise>
            <blockquote className="quote">
              <p>“Sometimes, what a person needs most is not advice, but a silent, compassionate listener.”</p>
              <cite>{EVENT.facilitator}</cite>
            </blockquote>
            <a className="textlink textlink--light" href={EVENT.contact.about} target="_blank" rel="noopener noreferrer">
              More about {EVENT.facilitatorNick} <ArrowUpRight size={18} strokeWidth={2.6} aria-hidden="true" />
            </a>
          </Rise>
        </div>
      </div>
    </section>
  )
}

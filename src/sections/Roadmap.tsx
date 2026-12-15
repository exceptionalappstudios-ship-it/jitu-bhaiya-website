import { EVENT } from '../config/event'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

const STEPS = [
  { when: EVENT.dateShort.replace(` ${EVENT.year}`, ''), what: 'The session', text: 'One evening to design your plan for the year.' },
  { when: 'Every day', what: EVENT.appName, text: 'Small daily actions, kept in view and ticked off.' },
  { when: 'Every quarter', what: 'Review', text: 'Look at what is working. Adjust what is not.' },
  { when: 'December', what: 'Look back', text: 'See the year you built, one day at a time.' },
]

export default function Roadmap() {
  return (
    <section id="roadmap" className="section section--tint" aria-labelledby="roadmap-title">
      <div className="wrap">
        <SectionHead kicker="After the evening" title={`Your ${EVENT.year} roadmap.`} id="roadmap-title" center />
        <ol className="road">
          {STEPS.map((s, i) => (
            <Rise as="li" key={s.what} className="road__step" delay={i * 0.08}>
              <span className="road__dot" aria-hidden="true" />
              <span className="road__when">{s.when}</span>
              <h3>{s.what}</h3>
              <p>{s.text}</p>
            </Rise>
          ))}
        </ol>
      </div>
    </section>
  )
}

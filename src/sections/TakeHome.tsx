import { ArrowRight, ChartNoAxesColumnIncreasing, Flower2, Target } from 'lucide-react'
import { EVENT } from '../config/event'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

const PILLARS = [
  {
    Icon: Target,
    title: 'Design Your Action Plan',
    text: `Turn intentions into a clear, written plan for ${EVENT.year}, one you can open on any ordinary Tuesday and know what to do next.`,
  },
  {
    Icon: ChartNoAxesColumnIncreasing,
    title: 'Build Daily Momentum',
    text: 'Choose the habits and the daily rhythm that make goals stick, so progress comes from small steps repeated, not from willpower.',
  },
  {
    Icon: Flower2,
    title: 'Inner Stability & Clarity',
    text: 'Find the calm and the focus to stay on course when the year gets busy, noisy or hard.',
  },
]

export default function TakeHome() {
  return (
    <section id="takeaways" className="section" aria-labelledby="takeaways-title">
      <div className="wrap">
        <SectionHead kicker="What you'll walk away with" title="Three things you take home." id="takeaways-title" center />
        <ul className="pillars">
          {PILLARS.map(({ Icon, title, text }, i) => (
            <Rise as="li" key={title} className="pillar" delay={i * 0.08}>
              <span className="pillar__icon">
                <Icon size={30} strokeWidth={2.3} aria-hidden="true" />
              </span>
              <h3 className="pillar__title">{title}</h3>
              <p>{text}</p>
            </Rise>
          ))}
        </ul>
        <Rise className="plus">
          <p>
            <span className="plus__and">…and</span> <strong>{EVENT.appName}</strong>, your companion app for the whole year.
          </p>
          <a className="plus__link" href={EVENT.appUrl}>
            See the app <ArrowRight size={18} strokeWidth={2.6} aria-hidden="true" />
          </a>
        </Rise>
      </div>
    </section>
  )
}

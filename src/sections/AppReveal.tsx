import { ChartLine, Check, Gift, Languages, ListChecks, Lock, Map, NotebookPen, Smartphone, Users } from 'lucide-react'
import { EVENT } from '../config/event'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'
import Star from '../components/Star'

const FEATURES = [
  { Icon: Map, name: 'Life Map', text: `Your goals for ${EVENT.year}, laid out across the areas of your life that matter most.` },
  { Icon: ListChecks, name: 'Habit Tracker', text: 'The daily habits you chose at the session, ticked off one day at a time.' },
  { Icon: NotebookPen, name: 'My Daily Space', text: 'A page of your own for each day: notes, gratitude and reflections.' },
  { Icon: Users, name: 'Connect', text: 'Stay close to the people who made their plan at the same session as you.' },
  { Icon: ChartLine, name: 'Progress & Reviews', text: 'See how far you have come, with a review every quarter.' },
]

const CHIPS = [
  { Icon: Gift, text: `Exclusive access for ${EVENT.year}` },
  { Icon: Lock, text: 'Private by default' },
  { Icon: Languages, text: 'English, Gujarati, Hindi' },
  { Icon: Smartphone, text: 'Works on your phone' },
]

/** Sample content for the drawn phone. It illustrates the idea; it is not a screenshot. */
const HABITS = [
  { name: 'Morning meditation', done: true },
  { name: 'Write three lines', done: true },
  { name: 'Walk for 20 minutes', done: false },
]

function Phone() {
  return (
    <div className="phone" role="img" aria-label={`Illustration of the ${EVENT.appName} app showing a day's habits. Preview only: the app is in development.`}>
      <div className="phone__screen" aria-hidden="true">
        <div className="phone__top">
          <span className="phone__brand">{EVENT.appName}</span>
          <span className="phone__day">Day 1 of 365</span>
        </div>
        <div className="phone__ring">
          <svg viewBox="0 0 120 120">
            <circle cx="60" cy="60" r="50" className="phone__ring-track" />
            <circle cx="60" cy="60" r="50" className="phone__ring-fill" pathLength={100} strokeDasharray="67 100" />
          </svg>
          <div className="phone__ring-text">
            <strong>2 of 3</strong>
            <span>habits today</span>
          </div>
        </div>
        <ul className="phone__habits">
          {HABITS.map((h) => (
            <li key={h.name} className={h.done ? 'is-done' : ''}>
              <span className="phone__check">{h.done && <Check size={13} strokeWidth={3.5} />}</span>
              {h.name}
            </li>
          ))}
        </ul>
        <div className="phone__week">
          <span className="phone__week-label">This week</span>
          <div className="phone__days">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
              <span key={i} className={i === 0 ? 'is-today' : ''}>
                {d}
              </span>
            ))}
          </div>
        </div>
        <div className="phone__tabs">
          {FEATURES.map(({ Icon, name }, i) => (
            <span key={name} className={i === 1 ? 'is-on' : ''}>
              <Icon size={17} strokeWidth={2.3} />
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

export default function AppReveal() {
  return (
    <section id="app" className="section section--emerald app" aria-labelledby="app-title">
      <Star className="app__star app__star--a" />
      <Star className="app__star app__star--b" />
      <div className="wrap">
        <SectionHead kicker={`The big reveal · New for ${EVENT.year}`} title="This year, you leave with more than a plan." id="app-title" center>
          Every participant gets exclusive access to <strong>{EVENT.appName}</strong>, a companion app that keeps your
          plan alive after the evening ends.
        </SectionHead>
        <div className="app__grid">
          <ul className="features features--left">
            {FEATURES.slice(0, 3).map(({ Icon, name, text }, i) => (
              <Rise as="li" key={name} className="feature" delay={i * 0.07}>
                <span className="feature__icon">
                  <Icon size={22} strokeWidth={2.3} aria-hidden="true" />
                </span>
                <div>
                  <h3>{name}</h3>
                  <p>{text}</p>
                </div>
              </Rise>
            ))}
          </ul>
          <Rise className="app__phone">
            <Phone />
            <p className="app__by">
              Conceptualised by <strong>{EVENT.facilitator}</strong> himself
            </p>
            <p className="app__note">Preview: app in development</p>
          </Rise>
          <ul className="features features--right">
            {FEATURES.slice(3).map(({ Icon, name, text }, i) => (
              <Rise as="li" key={name} className="feature" delay={i * 0.07}>
                <span className="feature__icon">
                  <Icon size={22} strokeWidth={2.3} aria-hidden="true" />
                </span>
                <div>
                  <h3>{name}</h3>
                  <p>{text}</p>
                </div>
              </Rise>
            ))}
            <Rise as="li" className="chips-wrap" delay={0.14}>
              <ul className="chips">
                {CHIPS.map(({ Icon, text }) => (
                  <li key={text}>
                    <Icon size={16} strokeWidth={2.5} aria-hidden="true" />
                    {text}
                  </li>
                ))}
              </ul>
            </Rise>
          </ul>
        </div>
      </div>
    </section>
  )
}

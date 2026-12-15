import { useRef } from 'react'
import { motion, useReducedMotion, useScroll, useTransform } from 'motion/react'
import { Map, Repeat, NotebookPen, MessageCircleHeart, LineChart, Lock, Languages, Smartphone, Gift, Check } from 'lucide-react'
import { EVENT } from '../config/event'
import Star from './Star'

/** Benefits only. Every claim here is confirmed in the MAGIC 365 requirements (v3.0). */
const FEATURES = [
  { Icon: Map, title: 'Life Map', text: 'Your ten goals for the year, each with milestones, a why, and progress you can see.' },
  { Icon: Repeat, title: 'Habit Tracker', text: 'Daily, weekly or custom habits. Forgiving streaks: a missed day never erases your history.' },
  { Icon: NotebookPen, title: 'My Daily Space', text: 'A to-do list, a private scratchpad, a daily planner and a place to note your daily wins.' },
  { Icon: MessageCircleHeart, title: 'Connect', text: `Message ${EVENT.facilitatorNick} directly: ask for guidance, share a breakthrough, or a challenge.` },
  { Icon: LineChart, title: 'Progress & Reviews', text: 'Weekly, monthly and quarterly reviews, and a year-end reflection you can download.' },
]

const TRUST = [
  { Icon: Gift, text: `Free for all of ${EVENT.year}` },
  { Icon: Lock, text: 'Private by default' },
  { Icon: Languages, text: 'English, Gujarati, Hindi' },
  { Icon: Smartphone, text: 'Works on your phone' },
]

const fade = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.4, ease: 'easeOut' as const },
}

export default function AppReveal() {
  const ref = useRef<HTMLElement>(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const phoneY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [40, -40])
  const glowY = useTransform(scrollYProgress, [0, 1], reduce ? [0, 0] : [60, -60])

  return (
    <section ref={ref} id="app" className="app" aria-labelledby="app-title">
      <motion.div className="app__glow" style={{ y: glowY }} aria-hidden="true" />
      <div className="app__inner">
        <div className="app__copy">
          <motion.p className="eyebrow eyebrow--light" {...fade}>
            <Star className="eyebrow__star" />
            <span>This year it gets even better</span>
          </motion.p>
          <motion.h2 id="app-title" className="app__title" {...fade}>
            This year, you leave with more than a plan.
          </motion.h2>
          <motion.p className="app__lede" {...fade}>
            <strong>Every participant will receive {EVENT.appName}</strong>, a year-long companion app, free for all of{' '}
            {EVENT.year}. Plan your goals, build habits, organise your day and stay in touch with {EVENT.facilitatorNick}.
            Private by default.
          </motion.p>
          <motion.ul className="trust" {...fade}>
            {TRUST.map(({ Icon, text }) => (
              <li key={text}>
                <Icon size={16} strokeWidth={2.4} aria-hidden="true" />
                {text}
              </li>
            ))}
          </motion.ul>
          <motion.a className="btn btn--gold" href={EVENT.registerUrl} {...fade}>
            Claim my seat and the app · {EVENT.currency}
            {EVENT.earlyBirdPrice.toLocaleString('en-IN')}
          </motion.a>
        </div>

        <motion.div className="phone-wrap" style={{ y: phoneY }}>
          <span className="phone__badge">Preview · app in development</span>
          <div className="phone" role="img" aria-label={`A design preview of the ${EVENT.appName} home screen: today's priorities and a habit checklist. The app is in development.`}>
            <div className="phone__screen">
              <div className="ps__top">
                <span className="ps__brand">{EVENT.appName}</span>
                <span className="ps__day">Sunday, 3 Jan</span>
              </div>
              <p className="ps__hello">Good evening. What matters most today?</p>
              <div className="ps__card">
                <span className="ps__label">Today's three priorities</span>
                <ul className="ps__list">
                  <li className="is-done"><i><Check size={12} strokeWidth={3} /></i>Write my ten goals</li>
                  <li><i />Call one person I'm grateful for</li>
                  <li><i />20 minutes of reading</li>
                </ul>
              </div>
              <div className="ps__card">
                <span className="ps__label">Habits</span>
                <ul className="ps__habits">
                  <li className="is-done">Meditation</li>
                  <li className="is-done">Walk</li>
                  <li>Journal</li>
                  <li>Water</li>
                </ul>
              </div>
              <div className="ps__card ps__card--goal">
                <span className="ps__label">Life Map</span>
                <strong>3 of 10 goals have a plan</strong>
                <span className="ps__bar"><i style={{ width: '30%' }} /></span>
              </div>
              <nav className="ps__nav" aria-hidden="true">
                <span className="is-on">Home</span><span>Goals</span><span>Habits</span><span>Daily</span><span>Connect</span>
              </nav>
            </div>
          </div>
        </motion.div>
      </div>

      <div className="app__features">
        {FEATURES.map(({ Icon, title, text }, i) => (
          <motion.article key={title} className="feature" {...fade} transition={{ ...fade.transition, delay: i * 0.05 }}>
            <span className="feature__icon">
              <Icon size={22} strokeWidth={2.2} aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </motion.article>
        ))}
      </div>
    </section>
  )
}

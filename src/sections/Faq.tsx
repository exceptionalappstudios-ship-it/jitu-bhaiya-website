import type { ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { EVENT } from '../config/event'
import { isEarlyBird, money, whatsappHref } from '../lib'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

/** Only questions we can answer from confirmed facts. Refunds, language and waitlist join once the owner confirms them. */
const QA: { q: string; a: ReactNode }[] = [
  {
    q: 'Who can join?',
    a: `Anyone aged ${EVENT.minAge} or above. The session is open for all.`,
  },
  {
    q: 'When and where is it?',
    a: (
      <>
        {EVENT.dateLabel}, {EVENT.timeLabel}, at the {EVENT.venue}, {EVENT.venueAddress}.{' '}
        <a href={EVENT.mapUrl} target="_blank" rel="noopener noreferrer">
          Open in Google Maps
        </a>
        . Please arrive on time: entry closes at {EVENT.entryClosesLabel}, 15 minutes after the start, and late entry is not
        allowed.
      </>
    ),
  },
  {
    q: 'What does it cost?',
    a: isEarlyBird()
      ? `The Early Bird rate is ${money(EVENT.earlyBirdPrice)} per person until ${EVENT.earlyBirdLastDay}, after which the registration fee will be ${money(EVENT.regularPrice)} per person.`
      : `The registration fee is ${money(EVENT.regularPrice)} per person.`,
  },
  {
    q: 'How many seats are there?',
    a: `Seats are limited to a maximum of ${EVENT.capacity}.`,
  },
  {
    q: `What is ${EVENT.appName}, and when do I get it?`,
    a: `${EVENT.appName} is your personal companion app for the year, bringing together your goals, daily habits and progress reviews in one place. Currently in development, the app will be available exclusively to all registered participants throughout ${EVENT.year}. Details on how to access and get started will be shared with participants.`,
  },
  {
    q: `Is the information I share on ${EVENT.appName} private and confidential?`,
    a: `Yes. ${EVENT.appName} is private by default.`,
  },
  {
    q: 'How do I reach you?',
    a: (
      <>
        Message us on{' '}
        <a href={whatsappHref('Hi, I have a question about Beyond the Impossible 2027.')} target="_blank" rel="noopener noreferrer">
          WhatsApp at {EVENT.contact.whatsappLabel}
        </a>{' '}
        or call <a href={`tel:${EVENT.contact.phone}`}>{EVENT.contact.phoneLabel}</a>.
      </>
    ),
  },
]

export default function Faq() {
  return (
    <section id="faq" className="section" aria-labelledby="faq-title">
      <div className="wrap wrap--narrow">
        <SectionHead kicker="FAQ" title="Good questions." id="faq-title" center />
        <div className="faq">
          {QA.map(({ q, a }, i) => (
            <Rise key={q} delay={Math.min(i, 4) * 0.04}>
              <details className="faq__item">
                <summary>
                  <span>{q}</span>
                  <span className="faq__plus">
                    <Plus size={20} strokeWidth={3} aria-hidden="true" />
                  </span>
                </summary>
                <p>{a}</p>
              </details>
            </Rise>
          ))}
        </div>
      </div>
    </section>
  )
}

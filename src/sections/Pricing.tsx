import { Check, MessageCircle } from 'lucide-react'
import { EVENT } from '../config/event'
import { ordinal } from '../data/editions'
import { money, registerHref, registersOnWhatsApp } from '../lib'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'
import Star from '../components/Star'

const INCLUDED = [
  `The full session on ${EVENT.dateLabel}, ${EVENT.timeLabel}`,
  `Your action plan for ${EVENT.year}, designed with ${EVENT.facilitatorNick}`,
  `${EVENT.appName}, your companion app, free for all of ${EVENT.year}`,
]

export default function Pricing() {
  const onWhatsApp = registersOnWhatsApp()
  return (
    <section id="register" className="section section--tint" aria-labelledby="register-title">
      <div className="wrap">
        <SectionHead kicker="Register" title={`Your seat for ${EVENT.year}.`} id="register-title" center>
          Open for all, {EVENT.minAge} years and above. Seats are limited to {EVENT.capacity}.
        </SectionHead>
        <Rise className="ticket">
          <div className="ticket__main">
            <span className="pill">Early Bird</span>
            <p className="price">
              <span className="sr-only">Early Bird price </span>
              <span className="price__now">{money(EVENT.earlyBirdPrice)}</span>
              <span className="price__was">
                <span className="sr-only">Regular price </span>
                <s>{money(EVENT.regularPrice)}</s>
              </span>
            </p>
            <p className="price__note">
              {EVENT.earlyBirdSeats !== null ? `For the first ${EVENT.earlyBirdSeats} seats. ` : ''}
              After that, {money(EVENT.regularPrice)}.
            </p>
            <ul className="ticks">
              {INCLUDED.map((t) => (
                <li key={t}>
                  <span className="ticks__mark">
                    <Check size={15} strokeWidth={3.4} aria-hidden="true" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
            <a className="btn btn--gold btn--block btn--lg" href={registerHref()} target="_blank" rel="noopener noreferrer">
              <span className="btn__row">
                {onWhatsApp && <MessageCircle size={20} strokeWidth={2.6} aria-hidden="true" />}
                Register now · {money(EVENT.earlyBirdPrice)}
              </span>
            </a>
            <p className="fine">
              {onWhatsApp
                ? `Opens WhatsApp with your message ready to send to ${EVENT.contact.whatsappLabel}.`
                : 'Opens the registration form in a new tab.'}
            </p>
          </div>
          <div className="ticket__stub">
            <Star className="ticket__star" />
            <p className="ticket__edition">{ordinal(EVENT.edition)} Annual Resolution Session</p>
            <p className="ticket__name">
              {EVENT.brand} <span>{EVENT.year}</span>
            </p>
            <dl className="ticket__facts">
              <div>
                <dt>Date</dt>
                <dd>{EVENT.dateLabel}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{EVENT.timeLabel}</dd>
              </div>
              <div>
                <dt>Venue</dt>
                <dd>
                  {EVENT.venue}, {EVENT.venueAddress}
                </dd>
              </div>
            </dl>
            <p className="ticket__admit">Admit one</p>
          </div>
        </Rise>
      </div>
    </section>
  )
}

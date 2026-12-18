import { Check, MessageCircle, Plane } from 'lucide-react'
import { EVENT } from '../config/event'
import { currentPrice, isEarlyBird, money, registerHref, registersOnWhatsApp } from '../lib'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'
import Star from '../components/Star'

const INCLUDED = [
  `The full session on ${EVENT.dateLabel}, ${EVENT.timeLabel}`,
  `Your action plan for ${EVENT.year}, designed with ${EVENT.facilitatorNick}`,
  `Exclusive access to ${EVENT.appName}, your companion app for ${EVENT.year}`,
]

export default function Pricing() {
  const onWhatsApp = registersOnWhatsApp()
  const early = isEarlyBird()
  return (
    <section id="register" className="section section--tint" aria-labelledby="register-title">
      <div className="wrap">
        <SectionHead kicker="Register" title={`Your seat for ${EVENT.year}.`} id="register-title" center>
          Open for all, {EVENT.minAge} years and above. Seats are limited to {EVENT.capacity}.
        </SectionHead>
        <Rise className="pass">
          <div className="pass__main">
            <div className="pass__head">
              <span className="pass__title">Your ticket to {EVENT.year}</span>
              <span className="pass__edition">
                <Star className="pass__star" />
                Resolution Session {EVENT.year}
              </span>
            </div>
            <div className="pass__route" aria-label={`From ${EVENT.year - 1} to ${EVENT.year}`}>
              <div className="pass__stop">
                <span className="pass__label">From</span>
                <span className="pass__code">{EVENT.year - 1}</span>
                <span className="pass__where">Where you are today</span>
              </div>
              <div className="pass__path" aria-hidden="true">
                <Plane size={30} strokeWidth={2.2} />
              </div>
              <div className="pass__stop pass__stop--to">
                <span className="pass__label">To</span>
                <span className="pass__code">{EVENT.year}</span>
                <span className="pass__where">{EVENT.brand}</span>
              </div>
            </div>
            <dl className="pass__fields">
              <div>
                <dt>Passenger</dt>
                <dd>You</dd>
              </div>
              <div>
                <dt>Date</dt>
                <dd>{EVENT.dateLabel}</dd>
              </div>
              <div>
                <dt>Time</dt>
                <dd>{EVENT.timeLabel}</dd>
              </div>
              <div className="pass__wide">
                <dt>Venue</dt>
                <dd>
                  <a className="pass__map" href={EVENT.mapUrl} target="_blank" rel="noopener noreferrer">
                    {EVENT.venue}, {EVENT.venueAddress}
                  </a>
                </dd>
              </div>
              <div>
                <dt>Seats</dt>
                <dd>Only {EVENT.capacity}</dd>
              </div>
              <div className="pass__wide">
                <dt>Entry closes</dt>
                <dd>{EVENT.entryClosesLabel} sharp. No entry after that.</dd>
              </div>
            </dl>
            <ul className="pass__incl">
              {INCLUDED.map((t) => (
                <li key={t}>
                  <span className="ticks__mark">
                    <Check size={13} strokeWidth={3.4} aria-hidden="true" />
                  </span>
                  {t}
                </li>
              ))}
            </ul>
          </div>
          <div className="pass__stub">
            <span className="pass__label">Class</span>
            <span className="pass__class">{early ? 'Early Bird' : 'Regular'}</span>
            <p className="price">
              <span className="sr-only">{early ? 'Early Bird price ' : 'Price '}</span>
              <span className="price__now">{money(currentPrice())}</span>
              {early && (
                <span className="price__was">
                  <span className="sr-only">Regular price </span>
                  <s>{money(EVENT.regularPrice)}</s>
                </span>
              )}
            </p>
            <p className="price__note">
              {early
                ? `Valid till ${EVENT.earlyBirdLastDay}. After that, ${money(EVENT.regularPrice)}.`
                : `Seats are limited to ${EVENT.capacity}.`}
            </p>
            <a className="btn btn--gold btn--block btn--lg" href={registerHref()} target="_blank" rel="noopener noreferrer">
              <span className="btn__row">
                {onWhatsApp && <MessageCircle size={20} strokeWidth={2.6} aria-hidden="true" />}
                {early ? 'Book Early Bird seat' : 'Book your seat'}
              </span>
            </a>
            <p className="fine">
              {onWhatsApp
                ? `Opens WhatsApp with your message ready to send to ${EVENT.contact.whatsappLabel}.`
                : 'Takes about two minutes. Opens the registration page in a new tab.'}
            </p>
            <div className="pass__barcode" aria-hidden="true" />
            <p className="pass__admit">Admit one</p>
          </div>
        </Rise>
      </div>
    </section>
  )
}

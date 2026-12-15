import { ArrowUpRight, Globe, MapPin, MessageCircle, Phone } from 'lucide-react'
import { EVENT } from '../config/event'
import { ordinal } from '../data/editions'
import { whatsappHref } from '../lib'
import Star from '../components/Star'

export default function Footer() {
  const { contact } = EVENT
  return (
    <footer className="footer">
      <div className="wrap footer__grid">
        <div>
          <p className="footer__brand">
            <span>Beyond the</span>
            <strong>Impossible</strong>
            <em>{EVENT.year}</em>
          </p>
          <p className="footer__tag">
            {EVENT.tagline} <Star className="footer__star" />
          </p>
          <p className="footer__small">
            The {ordinal(EVENT.edition)} Annual Resolution Session with {EVENT.facilitator}.
          </p>
        </div>
        <div>
          <h2 className="footer__h">The session</h2>
          <p>
            {EVENT.dateLabel}
            <br />
            {EVENT.timeLabel}
          </p>
          <p>
            <a href={EVENT.mapUrl} target="_blank" rel="noopener noreferrer" className="footer__icon-link">
              <MapPin size={17} strokeWidth={2.4} aria-hidden="true" />
              <span>
                {EVENT.venue}, {EVENT.venueAddress}
              </span>
            </a>
          </p>
        </div>
        <div>
          <h2 className="footer__h">Contact</h2>
          <ul className="footer__list">
            <li>
              <a
                href={whatsappHref('Hi, I have a question about Beyond the Impossible 2027.')}
                target="_blank"
                rel="noopener noreferrer"
                className="footer__icon-link"
              >
                <MessageCircle size={17} strokeWidth={2.4} aria-hidden="true" />
                <span>WhatsApp {contact.whatsappLabel}</span>
              </a>
            </li>
            <li>
              <a href={`tel:${contact.phone}`} className="footer__icon-link">
                <Phone size={17} strokeWidth={2.4} aria-hidden="true" />
                <span>Call {contact.phoneLabel}</span>
              </a>
            </li>
            <li>
              <a href={contact.website} target="_blank" rel="noopener noreferrer" className="footer__icon-link">
                <Globe size={17} strokeWidth={2.4} aria-hidden="true" />
                <span>{contact.websiteLabel}</span>
              </a>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="footer__h">Follow {EVENT.facilitatorNick}</h2>
          <ul className="footer__list">
            {contact.socials.map((s) => (
              <li key={s.label}>
                <a href={s.href} target="_blank" rel="noopener noreferrer" className="footer__icon-link">
                  <span>{s.label}</span>
                  <ArrowUpRight size={16} strokeWidth={2.4} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="wrap footer__base">
        <p>
          © {EVENT.year} {EVENT.facilitator}. Held at the {EVENT.venue}, {EVENT.city}.
        </p>
        <a href="#top">Back to top</a>
      </div>
    </footer>
  )
}

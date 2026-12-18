import { CalendarDays, Clock, MapPin, Armchair, BadgeCheck } from 'lucide-react'
import { EVENT } from '../config/event'

const FACTS = [
  { Icon: CalendarDays, label: 'Date', value: EVENT.dateLabel },
  { Icon: Clock, label: 'Time', value: EVENT.timeLabel, note: `Entry closes at ${EVENT.entryClosesLabel}` },
  { Icon: MapPin, label: 'Venue', value: `${EVENT.venue}, ${EVENT.venueAddress}`, href: EVENT.mapUrl },
  { Icon: BadgeCheck, label: 'Open for all', value: `${EVENT.minAge} years and above` },
  { Icon: Armchair, label: 'Limited seats', value: `Max ${EVENT.capacity}` },
]

export default function FactsStrip() {
  return (
    <section className="facts" aria-label="Event details">
      <ul className="facts__list">
        {FACTS.map(({ Icon, label, value, href, note }: { Icon: (typeof FACTS)[number]['Icon']; label: string; value: string; href?: string; note?: string }) => (
          <li key={label} className="facts__item">
            <span className="facts__icon">
              <Icon size={22} strokeWidth={2.4} aria-hidden="true" />
            </span>
            <span>
              <span className="facts__label">{label}</span>
              {href ? (
                <a className="facts__value facts__link" href={href} target="_blank" rel="noopener noreferrer">
                  {value}
                </a>
              ) : (
                <span className="facts__value">{value}</span>
              )}
              {note && <span className="facts__note">{note}</span>}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

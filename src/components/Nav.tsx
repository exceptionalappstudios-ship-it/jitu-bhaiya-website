import { EVENT } from '../config/event'
import { money } from '../lib'

const LINKS = [
  { href: '#session', label: 'The Session' },
  { href: '#journey', label: 'Journey' },
  { href: '#app', label: EVENT.appName },
  { href: '#register', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
]

export default function Nav() {
  return (
    <header className="nav">
      <a className="nav__brand" href="#top" aria-label={`${EVENT.brand} ${EVENT.year}, back to top`}>
        <span className="nav__brand-small">Beyond the</span>
        <span className="nav__brand-big">Impossible</span>
      </a>
      <nav className="nav__links" aria-label="Primary">
        {LINKS.map((l) => (
          <a key={l.href} href={l.href}>
            {l.label}
          </a>
        ))}
        <a className="btn btn--gold btn--sm" href={EVENT.registerUrl}>
          Register · {money(EVENT.earlyBirdPrice)}
        </a>
      </nav>
    </header>
  )
}

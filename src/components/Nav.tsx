import { EVENT } from '../config/event'
import { money } from '../lib'

export default function Nav() {
  return (
    <header className="nav">
      <a className="nav__brand" href="#top" aria-label={`${EVENT.brand} ${EVENT.year}`}>
        <span className="nav__brand-small">BEYOND THE</span>
        <span className="nav__brand-big">IMPOSSIBLE</span>
      </a>
      <nav className="nav__links" aria-label="Primary">
        <a href={EVENT.appUrl}>{EVENT.appName} app</a>
        <a className="btn btn--gold btn--sm" href={EVENT.registerUrl}>
          Register · {money(EVENT.earlyBirdPrice)}
        </a>
      </nav>
    </header>
  )
}

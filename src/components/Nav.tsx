import { useEffect, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { EVENT } from '../config/event'
import { bookLabel, currentPrice, money, registerHref } from '../lib'

const LINKS = [
  { href: '#session', label: 'The Session' },
  { href: '#journey', label: 'Journey' },
  { href: '#app', label: EVENT.appName },
  { href: '#register', label: 'Pricing' },
  { href: '#faq', label: 'FAQ' },
]

export default function Nav() {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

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
        {/* The header button goes straight to the registration page (the ticket's own button does the same). */}
        <a className="btn btn--gold btn--sm" href={registerHref()} target="_blank" rel="noopener">
          <span className="nav__book-full">{bookLabel()}</span>
          <span className="nav__book-short">Book · {money(currentPrice())}</span>
        </a>
        <button
          type="button"
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="nav-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={24} strokeWidth={2.6} aria-hidden="true" /> : <Menu size={24} strokeWidth={2.6} aria-hidden="true" />}
        </button>
      </nav>
      <div id="nav-menu" className={`nav__menu ${open ? 'is-open' : ''}`} hidden={!open}>
        {LINKS.map((l) => (
          <a key={l.href} href={l.href} onClick={() => setOpen(false)}>
            {l.label}
          </a>
        ))}
      </div>
    </header>
  )
}

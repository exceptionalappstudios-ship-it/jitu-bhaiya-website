import { useEffect, useState } from 'react'
import { EVENT } from '../config/event'
import { money } from '../lib'

/** Mobile-only bottom bar. Appears once the hero's own Register button has scrolled out of view. */
export default function StickyCta() {
  const [show, setShow] = useState(false)
  useEffect(() => {
    const target = document.getElementById('hero-cta')
    if (!target) return
    const io = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { threshold: 0 })
    io.observe(target)
    return () => io.disconnect()
  }, [])
  return (
    <div className={`sticky-cta ${show ? 'is-on' : ''}`} aria-hidden={!show}>
      <a className="btn btn--gold btn--block" href={EVENT.registerUrl} tabIndex={show ? 0 : -1}>
        Claim Early Bird seat · {money(EVENT.earlyBirdPrice)}
      </a>
    </div>
  )
}

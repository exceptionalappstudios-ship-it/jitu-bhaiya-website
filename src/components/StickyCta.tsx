import { useEffect, useState } from 'react'
import { EVENT } from '../config/event'
import { bookLabel } from '../lib'

/**
 * Mobile-only bottom bar. Appears once the first screen of the hero has scrolled away.
 * One tap takes the visitor to the ticket section, and then the bar goes away for the rest of the visit.
 */
export default function StickyCta() {
  const [show, setShow] = useState(false)
  const [used, setUsed] = useState(false)
  useEffect(() => {
    const target = document.getElementById('cta-sentinel') ?? document.getElementById('hero-cta')
    if (!target) return
    const io = new IntersectionObserver(([entry]) => setShow(!entry.isIntersecting), { threshold: 0 })
    io.observe(target)
    return () => io.disconnect()
  }, [])
  return (
    <div className={`sticky-cta ${show && !used ? 'is-on' : ''}`} aria-hidden={!show || used}>
      <a className="btn btn--gold btn--block" href={EVENT.registerUrl} tabIndex={show && !used ? 0 : -1} onClick={() => setUsed(true)}>
        {bookLabel()}
      </a>
    </div>
  )
}

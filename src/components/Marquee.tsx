import { useEffect, useRef, type ReactNode } from 'react'

/** How long the row waits after the visitor lets go before it drifts again. */
const RESUME_MS = 1400

/**
 * A row that drifts sideways on its own, forever, and that the visitor can also swipe or scroll by hand.
 * The content is rendered twice so the loop is seamless; the copy is hidden from screen readers.
 * The drift moves the row's own scroll position, so a touch never freezes it: it waits while the
 * visitor is swiping, then carries on from wherever they left it. It stands still under reduced motion.
 */
export default function Marquee({ children, seconds = 40, className = '', label }: { children: ReactNode; seconds?: number; className?: string; label: string }) {
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = box.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const set = el.querySelector<HTMLElement>('.marquee__set')
    if (!set) return

    let raf = 0
    let last = 0
    let pos = el.scrollLeft
    let holdUntil = 0
    let touching = false
    let moved = false
    let visible = false

    /** Keep the scroll position inside the first copy so the loop never reaches an end. */
    const wrap = () => {
      const w = set.offsetWidth
      if (w <= 0) return
      if (pos >= w) pos -= w
      else if (pos <= 0 && (touching || performance.now() < holdUntil)) pos += w
      else return
      el.scrollLeft = pos
    }

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick)
      const dt = Math.min(64, now - (last || now))
      last = now
      // The visitor moved the row (swipe, momentum, wheel, keyboard): follow them and wait.
      if (Math.abs(el.scrollLeft - pos) > 1.5) {
        pos = el.scrollLeft
        holdUntil = now + RESUME_MS
        moved = true
      }
      if (!touching && now >= holdUntil) {
        pos += (set.offsetWidth / (seconds * 1000)) * dt
        el.scrollLeft = pos
      }
      wrap()
    }

    const start = () => {
      if (raf || !visible || document.hidden) return
      last = 0
      pos = el.scrollLeft
      raf = requestAnimationFrame(tick)
    }
    const stop = () => {
      cancelAnimationFrame(raf)
      raf = 0
    }

    const down = () => {
      touching = true
      moved = false
    }
    const up = () => {
      touching = false
      // A plain tap carries on at once; after a swipe the row waits a moment first.
      holdUntil = moved ? performance.now() + RESUME_MS : 0
    }
    // Mouse: press and drag the row sideways, the way a finger swipes it.
    let dragX: number | null = null
    let dragFrom = 0
    const mouseDown = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return
      dragX = e.clientX
      dragFrom = el.scrollLeft
      down()
      el.classList.add('is-dragging')
      e.preventDefault()
    }
    const mouseMove = (e: PointerEvent) => {
      if (dragX === null) return
      const w = set.offsetWidth
      let next = dragFrom - (e.clientX - dragX)
      if (w > 0) next = ((next % w) + w) % w
      el.scrollLeft = next
    }
    const mouseUp = () => {
      if (dragX === null) return
      dragX = null
      el.classList.remove('is-dragging')
      up()
    }
    const onVisibility = () => (document.hidden ? stop() : start())

    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (visible) start()
        else stop()
      },
      { rootMargin: '200px 0px' },
    )
    io.observe(el)
    el.addEventListener('touchstart', down, { passive: true })
    el.addEventListener('touchend', up, { passive: true })
    el.addEventListener('touchcancel', up, { passive: true })
    el.addEventListener('pointerdown', mouseDown)
    window.addEventListener('pointermove', mouseMove)
    window.addEventListener('pointerup', mouseUp)
    window.addEventListener('pointercancel', mouseUp)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      el.removeEventListener('pointerdown', mouseDown)
      window.removeEventListener('pointermove', mouseMove)
      window.removeEventListener('pointerup', mouseUp)
      window.removeEventListener('pointercancel', mouseUp)
      stop()
      io.disconnect()
      el.removeEventListener('touchstart', down)
      el.removeEventListener('touchend', up)
      el.removeEventListener('touchcancel', up)
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [seconds])

  return (
    <div ref={box} className={`marquee ${className}`} role="group" aria-label={label} tabIndex={0}>
      <div className="marquee__track">
        <ul className="marquee__set">{children}</ul>
        <ul className="marquee__set" aria-hidden="true">{children}</ul>
      </div>
    </div>
  )
}

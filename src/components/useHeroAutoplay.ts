import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'

/** Seconds the whole hero takes to play from the first screen to the 2027 card. */
const PLAY_SECONDS = 10.5
/** Pause on the finished card before moving on to the next section. */
const HOLD_MS = 2200
const EXIT_MS = 900

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const jump = (y: number) => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })

/**
 * The hero is drawn from the page's scroll position. Left to the visitor, people scroll too fast or stop half way,
 * so the first scroll gesture hands over to this: it plays the hero through at a steady pace, pauses on the card,
 * then moves on to the next section. It runs once; after that the hero follows the scroll as usual.
 */
export function useHeroAutoplay(wrap: RefObject<HTMLElement | null>) {
  const [playing, setPlaying] = useState(false)
  const state = useRef({ played: false, raf: 0, timer: 0, playing: false })

  const range = useCallback(() => {
    const el = wrap.current
    if (!el) return null
    const top = el.getBoundingClientRect().top + window.scrollY
    return { top, end: top + el.offsetHeight - window.innerHeight, next: top + el.offsetHeight - (document.querySelector('.nav')?.getBoundingClientRect().height ?? 0) }
  }, [wrap])

  const stop = useCallback(() => {
    const s = state.current
    cancelAnimationFrame(s.raf)
    window.clearTimeout(s.timer)
    s.playing = false
    s.played = true
    setPlaying(false)
  }, [])

  const glide = useCallback((to: number, ms: number, done: () => void) => {
    const from = window.scrollY
    const t0 = performance.now()
    const step = (now: number) => {
      const t = Math.min(1, (now - t0) / ms)
      jump(from + (to - from) * ease(t))
      if (t < 1) state.current.raf = requestAnimationFrame(step)
      else done()
    }
    state.current.raf = requestAnimationFrame(step)
  }, [])

  const skip = useCallback(() => {
    const r = range()
    stop()
    if (r) jump(r.next)
  }, [range, stop])

  useEffect(() => {
    const s = state.current
    const start = () => {
      const r = range()
      if (!r || s.playing || s.played) return false
      const p = (window.scrollY - r.top) / Math.max(1, r.end - r.top)
      if (p > 0.9) return false
      s.playing = true
      setPlaying(true)
      glide(r.end, Math.max(1500, PLAY_SECONDS * 1000 * (1 - Math.max(0, p))), () => {
        s.timer = window.setTimeout(() => {
          const now = range()
          if (!now) return stop()
          glide(now.next, EXIT_MS, stop)
        }, HOLD_MS)
      })
      return true
    }

    // While it plays, the visitor's own scrolling is held so the two do not fight.
    const onWheel = (e: WheelEvent) => {
      if (s.playing) return e.preventDefault()
      if (e.deltaY > 0 && !e.ctrlKey && start()) e.preventDefault()
    }
    let touchY = 0
    const onTouchStart = (e: TouchEvent) => {
      touchY = e.touches[0]?.clientY ?? 0
    }
    const onTouchMove = (e: TouchEvent) => {
      if (s.playing) {
        if (e.cancelable) e.preventDefault()
        return
      }
      const dy = touchY - (e.touches[0]?.clientY ?? touchY)
      if (dy > 6 && start() && e.cancelable) e.preventDefault()
    }
    const onKey = (e: KeyboardEvent) => {
      const down = ['ArrowDown', 'PageDown', ' ', 'Spacebar'].includes(e.key) && !e.shiftKey
      const scrolls = down || ['ArrowUp', 'PageUp', 'Home', 'End'].includes(e.key) || (e.key === ' ' && e.shiftKey)
      const typing = e.target instanceof HTMLElement && e.target.closest('input, textarea, select, button, a, summary, [contenteditable]')
      if (s.playing) {
        if (scrolls) e.preventDefault()
        return
      }
      if (down && !typing && start()) e.preventDefault()
    }
    // Reaching the end any other way (a menu link, the scroll bar) counts as having seen it.
    const onScroll = () => {
      const r = range()
      if (r && !s.playing && window.scrollY >= r.end - 4) s.played = true
    }

    window.addEventListener('wheel', onWheel, { passive: false })
    window.addEventListener('touchstart', onTouchStart, { passive: true })
    window.addEventListener('touchmove', onTouchMove, { passive: false })
    window.addEventListener('keydown', onKey)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('touchstart', onTouchStart)
      window.removeEventListener('touchmove', onTouchMove)
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('scroll', onScroll)
      cancelAnimationFrame(s.raf)
      window.clearTimeout(s.timer)
    }
  }, [glide, range, stop])

  return { playing, skip }
}

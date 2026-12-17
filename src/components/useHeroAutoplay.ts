import { useCallback, useEffect, useRef, useState, type RefObject } from 'react'
import { animate, type MotionValue } from 'motion/react'

/** Seconds the whole hero takes to play from the first screen to the 2027 card. */
const PLAY_SECONDS = 7
/** Pause on the finished card before moving on to the next section. */
const HOLD_MS = 1200
const EXIT_MS = 800

const ease = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
const jump = (y: number) => window.scrollTo({ top: y, behavior: 'instant' as ScrollBehavior })

/**
 * Left to the visitor, people scroll the hero too fast or stop half way. So the first scroll gesture hands over
 * to this: it plays the hero through at a steady pace, pauses on the card, then moves on to the next section.
 *
 * While it plays, the page does not scroll at all. The hero's progress comes from `clock` (a timed value, 0 to 1)
 * instead of the scroll position, so every frame is one cheap transform update, which stays smooth on slow phones.
 * `clock` is -1 whenever the hero should follow the scroll as usual. It runs once per visit.
 */
export function useHeroAutoplay(wrap: RefObject<HTMLElement | null>, clock: MotionValue<number>) {
  const [playing, setPlaying] = useState(false)
  const startRef = useRef<(replay?: boolean) => boolean>(() => false)
  const state = useRef({ played: false, playing: false, exiting: false, lockY: 0, raf: 0, timer: 0, stopClock: () => {} })

  const range = useCallback(() => {
    const el = wrap.current
    if (!el) return null
    const top = el.getBoundingClientRect().top + window.scrollY
    return { top, end: top + el.offsetHeight - window.innerHeight, next: top + el.offsetHeight - (document.querySelector('.nav')?.getBoundingClientRect().height ?? 0) }
  }, [wrap])

  const stop = useCallback(() => {
    const s = state.current
    s.stopClock()
    cancelAnimationFrame(s.raf)
    window.clearTimeout(s.timer)
    s.playing = false
    s.exiting = false
    s.played = true
    clock.set(-1)
    setPlaying(false)
  }, [clock])

  const skip = useCallback(() => {
    const r = range()
    stop()
    if (r) jump(r.next)
  }, [range, stop])

  useEffect(() => {
    const s = state.current

    const exit = () => {
      const r = range()
      if (!r) return stop()
      s.exiting = true
      const from = window.scrollY
      const t0 = performance.now()
      const step = (now: number) => {
        const t = Math.min(1, (now - t0) / EXIT_MS)
        jump(from + (r.next - from) * ease(t))
        if (t < 1) s.raf = requestAnimationFrame(step)
        else stop()
      }
      s.raf = requestAnimationFrame(step)
    }

    const start = (replay = false) => {
      const r = range()
      if (!r || s.playing) return false
      const p = Math.max(0, (window.scrollY - r.top) / Math.max(1, r.end - r.top))
      // A tap back on the first screen plays it again; scrolling only starts it once per visit.
      if (s.played && !(replay && p < 0.05)) return false
      if (p > 0.9) return false
      s.played = false
      s.playing = true
      s.lockY = window.scrollY
      setPlaying(true)
      clock.set(p)
      const run = animate(clock, 1, {
        duration: Math.max(1.5, PLAY_SECONDS * (1 - p)),
        ease: [0.3, 0, 0.5, 1],
        onComplete: () => {
          // Put the page where the finished hero belongs, unseen: the picture is the same at both positions.
          const now = range()
          if (now) {
            s.lockY = now.end
            jump(now.end)
          }
          s.timer = window.setTimeout(exit, HOLD_MS)
        },
      })
      s.stopClock = () => run.stop()
      return true
    }

    startRef.current = start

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
    const onScroll = () => {
      const r = range()
      if (!r) return
      // The page moved some other way while playing (a menu link, the scroll bar): let go.
      if (s.playing && !s.exiting && Math.abs(window.scrollY - s.lockY) > 40) return stop()
      // Reaching the end any other way counts as having seen it.
      if (!s.playing && window.scrollY >= r.end - 4) s.played = true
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
      s.stopClock()
      cancelAnimationFrame(s.raf)
      window.clearTimeout(s.timer)
    }
  }, [clock, range, stop])

  const play = useCallback(() => startRef.current(true), [])

  return { playing, skip, play }
}

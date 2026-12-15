import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from 'motion/react'
import { ChevronsDown, Flag, Flower2, CalendarCheck, Rocket, Target, Trophy, Sparkles } from 'lucide-react'
import { EVENT } from '../config/event'
import { EDITIONS, type Edition } from '../data/editions'
import { asset, clamp01, easeInOutCubic, easeOutCubic, lerp, money } from '../lib'
import EditionFace from './EditionFace'
import Star from './Star'
import { MountainBack, MountainFront, MountainMid } from './Mountains'

/* ------------------------------------------------------------------ */
/* Layout: everything is sized from the orbit box (px), so the ring     */
/* always fits whatever room the copy above leaves on screen.           */
/* ------------------------------------------------------------------ */
interface Layout {
  W: number
  H: number
  small: boolean
  size: number
  rx: number
  ry: number
  posterW: number
  posterH: number
  pileScale: number
  startW: number
}

function computeLayout(W: number, H: number): Layout {
  const small = W < 640
  const size = small ? Math.min(H * 0.23, W * 0.24) : Math.min(H * 0.22, W * 0.12)
  const rx = small ? (W - size) / 2 - 6 : Math.min(W * 0.4, 660)
  const ry = Math.max(40, (H - size) / 2 - 20)
  const posterH = small ? Math.min(H * 0.5, W * 0.6) : Math.min(H * 0.6, 430)
  const pileScale = small ? 1.1 : 0.85
  const startW = small ? Math.min(W * 0.42, H * 0.34) : Math.min(size * 1.25, H * 0.3)
  return { W, H, small, size, rx, ry, posterW: posterH * 0.8, posterH, pileScale, startW }
}

/** Card angles spaced by equal arc length along the ellipse, so cards never bunch up on the short sides. */
const angleCache = new Map<string, number[]>()
function ringAngles(rx: number, ry: number): number[] {
  const key = `${Math.round(rx)}x${Math.round(ry)}`
  const hit = angleCache.get(key)
  if (hit) return hit
  const steps = 720
  const start = -Math.PI / 2
  const cum: number[] = [0]
  for (let k = 1; k <= steps; k++) {
    const th = start + (k / steps) * Math.PI * 2
    cum.push(cum[k - 1] + Math.hypot(rx * Math.sin(th), ry * Math.cos(th)) * ((Math.PI * 2) / steps))
  }
  const total = cum[steps]
  const out: number[] = []
  let k = 0
  for (let i = 0; i < EDITIONS.length; i++) {
    const target = (i / EDITIONS.length) * total
    while (k < steps && cum[k + 1] < target) k++
    const f = (target - cum[k]) / Math.max(1e-6, cum[k + 1] - cum[k])
    out.push(start + ((k + f) / steps) * Math.PI * 2)
  }
  if (angleCache.size > 40) angleCache.clear()
  angleCache.set(key, out)
  return out
}

/** Layout numbers as motion values, so every card re-computes live when the box resizes. */
interface LayoutMV {
  size: MotionValue<number>
  rx: MotionValue<number>
  ry: MotionValue<number>
  posterW: MotionValue<number>
  posterH: MotionValue<number>
  pileScale: MotionValue<number>
  startW: MotionValue<number>
}

function useLayoutMV(): [LayoutMV, (L: Layout) => void] {
  const init = computeLayout(1100, 520)
  const size = useMotionValue(init.size)
  const rx = useMotionValue(init.rx)
  const ry = useMotionValue(init.ry)
  const posterW = useMotionValue(init.posterW)
  const posterH = useMotionValue(init.posterH)
  const pileScale = useMotionValue(init.pileScale)
  const startW = useMotionValue(init.startW)
  const apply = (L: Layout) => {
    size.set(L.size)
    rx.set(L.rx)
    ry.set(L.ry)
    posterW.set(L.posterW)
    posterH.set(L.posterH)
    pileScale.set(L.pileScale)
    startW.set(L.startW)
  }
  return [{ size, rx, ry, posterW, posterH, pileScale, startW }, apply]
}

const N = EDITIONS.length

/* ------------------------------------------------------------------ */
/* Pointer parallax (desktop, after the ring has opened)                */
/* ------------------------------------------------------------------ */
function usePointerParallax(enabled: boolean) {
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 60, damping: 20, mass: 0.5 })
  const y = useSpring(rawY, { stiffness: 60, damping: 20, mass: 0.5 })
  useEffect(() => {
    if (!enabled || !window.matchMedia('(pointer: fine)').matches) {
      rawX.set(0)
      rawY.set(0)
      return
    }
    const onMove = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth - 0.5) * 2)
      rawY.set((e.clientY / window.innerHeight - 0.5) * 2)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [enabled, rawX, rawY])
  return { x, y }
}

/* ------------------------------------------------------------------ */
/* One past-session card: starts in the pile, spreads onto the ring      */
/* ------------------------------------------------------------------ */
function RingCard({
  edition,
  i,
  spread,
  pointer,
  layout,
}: {
  edition: Edition
  i: number
  spread: MotionValue<number>
  pointer: { x: MotionValue<number>; y: MotionValue<number> }
  layout: LayoutMV
}) {
  // First card at 12 o'clock, then clockwise, oldest to newest (equal arc-length spacing).
  const depth = 0.4 + (i / N) * 0.6
  const pile = { x: (i - N / 2) * 5, y: (i - N / 2) * 1.5, r: (i - N / 2) * 2.2 }

  const x = useTransform([spread, pointer.x, layout.rx, layout.ry], ([p, mx, rx, ry]: number[]) =>
    lerp(pile.x, Math.cos(ringAngles(rx, ry)[i]) * rx, easeInOutCubic(p)) - mx * 10 * depth * p,
  )
  const y = useTransform([spread, pointer.y, layout.rx, layout.ry], ([p, my, rx, ry]: number[]) =>
    lerp(pile.y, Math.sin(ringAngles(rx, ry)[i]) * ry, easeInOutCubic(p)) - my * 10 * depth * p,
  )
  // Gentle outward tilt (not a full spin) keeps the creatives readable.
  const rotate = useTransform([spread, layout.rx, layout.ry], ([p, rx, ry]: number[]) =>
    lerp(pile.r, Math.sin(ringAngles(rx, ry)[i]) * 12, easeInOutCubic(p)),
  )
  const scale = useTransform([spread, layout.pileScale], ([p, ps]: number[]) => lerp(ps, 1, easeInOutCubic(p)))

  return (
    <motion.div
      className="ring-card"
      style={{ width: layout.size, height: layout.size, x, y, rotate, scale, zIndex: i + 1 }}
    >
      <div className="ring-card__in" style={{ animationDelay: `${(i % 5) * -0.9}s` }}>
        <EditionFace edition={edition} />
      </div>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* The 2027 card: face-down on top of the pile, flips + grows to reveal  */
/* ------------------------------------------------------------------ */
function RevealCard({ reveal, layout }: { reveal: MotionValue<number>; layout: LayoutMV }) {
  const w = useTransform([reveal, layout.startW, layout.posterW], ([r, sw, pw]: number[]) =>
    lerp(sw, pw, easeOutCubic(r)),
  )
  const h = useTransform([reveal, layout.startW, layout.posterH], ([r, sw, ph]: number[]) =>
    lerp(sw * 1.25, ph, easeOutCubic(r)),
  )
  const flip = useTransform(reveal, (r) => lerp(180, 0, easeInOutCubic(clamp01(r / 0.7))))
  const lift = useTransform(reveal, [0, 0.5, 1], [0, -10, 0])

  return (
    <motion.div className="reveal-card" style={{ width: w, height: h, y: lift }}>
      <motion.div className="reveal-card__flip" style={{ rotateY: flip }}>
        <div className="reveal-card__face reveal-card__front">
          <img
            src={asset('editions/poster-2027.webp')}
            alt={`${EVENT.brand} ${EVENT.year}, ${EVENT.edition}th Annual Resolution Session with ${EVENT.facilitator}. ${EVENT.dateLabel}, ${EVENT.timeLabel}, ${EVENT.venue}.`}
            width={900}
            height={1125}
            draggable={false}
            fetchPriority="high"
          />
        </div>
        <div className="reveal-card__face reveal-card__back" aria-hidden="true">
          <span className="back__kicker">The {EVENT.edition}th edition</span>
          <Star className="back__star" />
          <span className="back__year">{EVENT.year}</span>
          <i className="back__shine" />
        </div>
      </motion.div>
    </motion.div>
  )
}

/** Sparkle that bursts out of the card as it is revealed (scroll-linked, so it reverses too). */
function BurstStar({ reveal, k, total, layout }: { reveal: MotionValue<number>; k: number; total: number; layout: LayoutMV }) {
  const a = (k / total) * Math.PI * 2 + 0.3
  const reach = 0.55 + (k % 3) * 0.16
  const t = useTransform(reveal, (r) => clamp01((r - 0.55) / 0.45))
  const x = useTransform([t, layout.posterH], ([p, ph]: number[]) => Math.cos(a) * easeOutCubic(p) * ph * reach * 1.1)
  const y = useTransform([t, layout.posterH], ([p, ph]: number[]) => Math.sin(a) * easeOutCubic(p) * ph * reach * 0.8)
  const opacity = useTransform(t, (p) => (p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI)))
  const scale = useTransform(t, (p) => 0.3 + Math.sin(clamp01(p) * Math.PI) * (0.9 + (k % 2) * 0.5))
  const rotate = useTransform(t, (p) => p * 120)
  return (
    <motion.span className={`burst burst--${k % 2 ? 'gold' : 'green'}`} style={{ x, y, opacity, scale, rotate }}>
      <Star />
    </motion.span>
  )
}

/* ------------------------------------------------------------------ */
/* Floating icon chips (parallax: scroll depth + pointer)                */
/* ------------------------------------------------------------------ */
const ICONS = [
  { Icon: Target, left: '2.5%', top: '10%', depth: 0.9, tone: 'gold', hideSmall: true },
  { Icon: Rocket, left: '95%', top: '12%', depth: 0.6, tone: 'white', hideSmall: true },
  { Icon: Trophy, left: '2%', top: '52%', depth: 1.2, tone: 'white', hideSmall: true },
  { Icon: Flower2, left: '95.5%', top: '50%', depth: 0.8, tone: 'gold', hideSmall: true },
  { Icon: CalendarCheck, left: '3%', top: '82%', depth: 0.5, tone: 'green', hideSmall: true },
  { Icon: Flag, left: '95%', top: '82%', depth: 1.0, tone: 'green', hideSmall: true },
  { Icon: Sparkles, left: '20%', top: '8%', depth: 0.7, tone: 'white', hideSmall: true },
] as const

function FloatChip({
  Icon,
  left,
  top,
  depth,
  tone,
  hideSmall,
  progress,
  pointer,
}: (typeof ICONS)[number] & { progress: MotionValue<number>; pointer: { x: MotionValue<number>; y: MotionValue<number> } }) {
  const y = useTransform(progress, [0, 1], [0, -depth * 120])
  const px = useTransform(pointer.x, (v) => v * depth * -16)
  const py = useTransform(pointer.y, (v) => v * depth * -16)
  return (
    <motion.div className={`chip-wrap ${hideSmall ? 'hide-sm' : ''}`} style={{ left, top, y }}>
      <motion.span className={`chip chip--${tone}`} style={{ x: px, y: py }}>
        <Icon size={24} strokeWidth={2.4} aria-hidden="true" />
      </motion.span>
    </motion.div>
  )
}

/* ------------------------------------------------------------------ */
/* Hero                                                                  */
/* ------------------------------------------------------------------ */
export default function Hero() {
  const wrap = useRef<HTMLElement>(null)
  const orbit = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()
  const [layout, applyLayout] = useLayoutMV()

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })
  const smooth = useSpring(scrollYProgress, { stiffness: 80, damping: 25, restDelta: 0.001 })
  const spreadScroll = useTransform(smooth, [0.08, 0.6], [0, 1], { clamp: true })
  const revealScroll = useTransform(smooth, [0.6, 0.9], [0, 1], { clamp: true })
  const done = useMotionValue(1)
  const spread = reduce ? done : spreadScroll
  const reveal = reduce ? done : revealScroll
  const bgProgress = reduce ? done : smooth

  const [open, setOpen] = useState(false)
  const [compact, setCompact] = useState(!!reduce)
  useMotionValueEvent(spread, 'change', (v) => {
    setOpen(v > 0.95)
    // Once the cards start to spread, tuck the copy away so the ring and poster get the room (with hysteresis).
    setCompact((c) => (reduce ? true : c ? v > 0.04 : v > 0.2))
  })
  const pointer = usePointerParallax(open && !reduce)

  useLayoutEffect(() => {
    const el = orbit.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      applyLayout(computeLayout(r.width, r.height))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  // Background parallax: mountains rise, glow and rays bloom as the card is revealed.
  const mtnBack = useTransform(bgProgress, [0, 1], [24, 0])
  const mtnMid = useTransform(bgProgress, [0, 1], [56, 0])
  const mtnFront = useTransform(bgProgress, [0, 1], [96, 0])
  const glowOpacity = useTransform(reveal, [0, 1], [0.35, 1])
  const glowScale = useTransform(bgProgress, [0, 1], [0.7, 1.15])
  const raysOpacity = useTransform(reveal, [0.25, 1], [0, 1])
  const hintOpacity = useTransform(spread, [0, 0.06], [1, 0])

  return (
    <section ref={wrap} id="top" className={`hero ${reduce ? 'hero--static' : ''}`} aria-labelledby="hero-title">
      <div className={`hero__sticky ${compact ? 'is-compact' : ''}`}>
        {/* ---------- background ---------- */}
        <div className="hero__bg" aria-hidden="true">
          <motion.div className="hero__glow" style={{ opacity: glowOpacity, scale: glowScale }} />
          <motion.div className="hero__rays" style={{ opacity: raysOpacity }} />
          <motion.div className="mtn" style={{ y: mtnBack }}><MountainBack /></motion.div>
          <motion.div className="mtn" style={{ y: mtnMid }}><MountainMid /></motion.div>
          <motion.div className="mtn" style={{ y: mtnFront }}><MountainFront /></motion.div>
          {ICONS.map((c) => (
            <FloatChip key={c.left + c.top} {...c} progress={bgProgress} pointer={pointer} />
          ))}
          <Star className="twinkle twinkle--a" />
          <Star className="twinkle twinkle--b" />
          <Star className="twinkle twinkle--c" />
          <Star className="twinkle twinkle--d" />
        </div>

        {/* ---------- copy (always visible, so Register is one tap away) ---------- */}
        <div className="hero__copy">
          <p className="eyebrow">
            <Star className="eyebrow__star" />
            <span>
              {EVENT.edition}th Annual<span className="hide-sm"> Resolution Session</span> · {EVENT.dateShort}
            </span>
          </p>
          <h1 id="hero-title" className="slab">
            <span className="slab__line">READY TO MAKE <em>{EVENT.year}</em></span>
            <span className="slab__line">YOUR YEAR?</span>
          </h1>
          <p className="hero__sub">
            Ready to achieve your biggest goals in {EVENT.year}? Design your plan, build daily momentum, and take home{' '}
            <strong>{EVENT.appName}</strong>, a free app for your whole year.
          </p>
          <div className="hero__cta" id="hero-cta">
            <a className="btn btn--gold" href={EVENT.registerUrl}>
              <span>Claim my Early Bird seat · {money(EVENT.earlyBirdPrice)}</span>
              <small>Later {money(EVENT.regularPrice)}</small>
            </a>
            <a className="btn btn--ghost" href={EVENT.appUrl}>See what's new</a>
          </div>
        </div>

        {/* ---------- the radial reveal ---------- */}
        <div className="hero__orbit" ref={orbit}>
          <p className="sr-only">
            Past Resolution Sessions from 2016 to 2026 open into a ring around this year's creative: Beyond the Impossible 2027.
          </p>
          <div className="orbit__stage" role="group" aria-label="Past Resolution Sessions, 2016 to 2026">
            {EDITIONS.map((ed, i) => (
              <RingCard key={ed.year} edition={ed} i={i} spread={spread} pointer={pointer} layout={layout} />
            ))}
          </div>
          <div className="orbit__center">
            {Array.from({ length: 10 }, (_, k) => (
              <BurstStar key={k} k={k} total={10} reveal={reveal} layout={layout} />
            ))}
            <RevealCard reveal={reveal} layout={layout} />
          </div>
          <motion.div className="hero__hint" style={{ opacity: hintOpacity }} aria-hidden="true">
            <span>Scroll to reveal {EVENT.year}</span>
            <ChevronsDown size={20} strokeWidth={2.6} />
          </motion.div>
        </div>
      </div>
    </section>
  )
}

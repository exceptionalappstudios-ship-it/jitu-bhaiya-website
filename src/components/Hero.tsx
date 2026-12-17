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
import { ChevronsDown } from 'lucide-react'
import { EVENT } from '../config/event'
import { TUNNEL, TUNNEL_MOBILE, type TunnelCard } from '../data/tunnel'
import { asset, bookLabel, clamp01, easeInOutCubic, easeOutCubic, lerp } from '../lib'
import { useHeroAutoplay } from './useHeroAutoplay'
import Star from './Star'

/* ------------------------------------------------------------------ */
/* Timeline (p = scroll progress through the pinned hero, 0 to 1)       */
/*   0.00 to 0.10  copy centred, hint visible                           */
/*   0.10 to 0.27  copy scales up and fades (camera flies past it)      */
/*   0.16 to 0.80  past-session cards fly from deep in the scene,       */
/*                 toward and past the viewer, oldest year first        */
/*   0.60 to 0.92  the 2027 card arrives, straightens and settles       */
/*   0.92 to 1.00  final composition with caption and Register          */
/* ------------------------------------------------------------------ */
const FLIGHT_START = 0.16
const FLIGHT_END = 0.8
const REVEAL_START = 0.56
const REVEAL_END = 0.97
/** Within the reveal (0 to 1): the card has landed on its back by FLIP_START and faces front by FLIP_END. */
const FLIP_START = 0.42
const FLIP_END = 0.9
const BURST_START = 0.72
const BURST_COUNT = 44
const BURST_COUNT_MOBILE = 28

interface Stage {
  W: number
  H: number
  mobile: boolean
}

const flightSpan = (mobile: boolean) => (mobile ? 0.22 : 0.2)
const cardStart = (i: number, total: number, span: number) =>
  FLIGHT_START + (i / Math.max(1, total)) * (FLIGHT_END - FLIGHT_START - span)

/* ------------------------------------------------------------------ */
/* Pointer parallax (fine pointers only)                                */
/* ------------------------------------------------------------------ */
function usePointerParallax(enabled: boolean) {
  const rawX = useMotionValue(0)
  const rawY = useMotionValue(0)
  const x = useSpring(rawX, { stiffness: 60, damping: 22, mass: 0.6 })
  const y = useSpring(rawY, { stiffness: 60, damping: 22, mass: 0.6 })
  useEffect(() => {
    if (!enabled || !window.matchMedia('(pointer: fine)').matches) return
    const onMove = (e: PointerEvent) => {
      rawX.set((e.clientX / window.innerWidth - 0.5) * 2)
      rawY.set((e.clientY / window.innerHeight - 0.5) * 2)
    }
    window.addEventListener('pointermove', onMove, { passive: true })
    return () => window.removeEventListener('pointermove', onMove)
  }, [enabled, rawX, rawY])
  return { x, y }
}

type Pointer = { x: MotionValue<number>; y: MotionValue<number> }

/* ------------------------------------------------------------------ */
/* One past-session card flying through the tunnel                     */
/* ------------------------------------------------------------------ */
function FlightCard({
  card,
  i,
  total,
  progress,
  pointer,
  stage,
}: {
  card: TunnelCard
  i: number
  total: number
  progress: MotionValue<number>
  pointer: Pointer
  stage: Stage
}) {
  const span = flightSpan(stage.mobile)
  const start = cardStart(i, total, span)
  const local = useTransform(progress, [start, start + span], [0, 1], { clamp: true })

  const farZ = stage.mobile ? -1500 : -2300
  const nearZ = stage.mobile ? 520 : 760
  const z = useTransform(local, (t) => lerp(farZ, nearZ, t))
  const opacity = useTransform(local, [0, 0.1, 0.82, 0.97], [0, 1, 1, 0])
  // Cards that are not in flight are taken out of rendering altogether, which keeps slow phones smooth.
  const visibility = useTransform(local, (t) => (t <= 0 || t >= 1 ? 'hidden' : 'visible'))

  // Golden-angle placement keeps cards evenly spread around the centre without a visible pattern.
  const angle = i * 137.508 * (Math.PI / 180)
  const rx = (stage.mobile ? 0.26 : 0.2) + (i % 3) * 0.07
  const ry = (stage.mobile ? 0.16 : 0.15) + (i % 2) * 0.1
  const baseX = Math.cos(angle) * stage.W * rx
  const baseY = Math.sin(angle) * stage.H * ry
  const tilt = (i % 2 ? -1 : 1) * (2 + (i % 5) * 1.4)
  const pan = stage.mobile ? 14 : 36

  const transform = useTransform([z, pointer.x, pointer.y], ([cz, px, py]: number[]) => {
    return `translate3d(calc(-50% + ${baseX - px * pan}px), calc(-50% + ${baseY - py * pan}px), ${cz}px) rotateZ(${tilt}deg)`
  })

  const width = stage.mobile
    ? Math.max(118, Math.min(168, stage.W * 0.36))
    : Math.max(168, Math.min(268, stage.W * 0.17))

  return (
    <motion.figure
      className={`tcard ${card.square ? 'tcard--square' : ''}`}
      style={{ width: card.square ? width * 0.92 : width, transform, opacity, visibility }}
    >
      <img
        src={asset(card.src)}
        srcSet={card.srcSet ? card.srcSet.replace(/(^|, )(photos)/g, (_m, sep: string, p: string) => `${sep}${asset(p)}`) : undefined}
        sizes={stage.mobile ? '40vw' : '18vw'}
        alt={card.alt}
        width={card.square ? 709 : 400}
        height={card.square ? 709 : 500}
        loading="eager"
        decoding="async"
        draggable={false}
      />
      <figcaption className="tcard__tag">{card.year}</figcaption>
    </motion.figure>
  )
}

/* ------------------------------------------------------------------ */
/* The 2027 card arriving from the far end of the tunnel                */
/* ------------------------------------------------------------------ */
function RevealCard({
  reveal,
  pointer,
  stage,
  size,
  lift,
}: {
  reveal: MotionValue<number>
  pointer: Pointer
  stage: Stage
  size: number
  lift: number
}) {
  const z = useTransform(reveal, (r) => lerp(stage.mobile ? -1700 : -2600, 0, easeOutCubic(clamp01(r / FLIP_START))))
  // Arrives showing its back, then flips over as it settles.
  // It flies in and settles on its back first, then turns over slowly.
  const ry = useTransform(reveal, (r) => lerp(180, 0, easeInOutCubic(clamp01((r - FLIP_START) / (FLIP_END - FLIP_START)))))
  // Only the side facing the viewer is drawn, so the front can never show through mirrored.
  const frontOpacity = useTransform(ry, (a) => (a < 90 ? 1 : 0))
  const backOpacity = useTransform(ry, (a) => (a < 90 ? 0 : 1))
  const opacity = useTransform(reveal, [0, 0.14], [0, 1])
  const pan = stage.mobile ? 0 : 10
  const transform = useTransform([z, ry, pointer.x, pointer.y, reveal], ([cz, cry, px, py, r]: number[]) => {
    const settle = easeOutCubic(clamp01(r))
    return `translate3d(calc(-50% + ${-px * pan * settle}px), calc(-50% - ${lift}px + ${-py * pan * settle}px), ${cz}px) rotateY(${cry}deg)`
  })
  return (
    <motion.div className="reveal" style={{ width: size, height: size, transform, opacity }}>
      <motion.div className="reveal__face reveal__face--back" style={{ opacity: backOpacity }}>
        <span>{EVENT.year}</span>
      </motion.div>
      <motion.div className="reveal__face reveal__face--front" style={{ opacity: frontOpacity }}>
        <img
          src={asset(EVENT.card.src)}
          srcSet={`${asset(EVENT.card.src)} 709w, ${asset(EVENT.card.srcLarge)} 1080w`}
          sizes={`${Math.round(size)}px`}
          alt={EVENT.card.alt}
          width={709}
          height={709}
          fetchPriority="high"
          draggable={false}
        />
        <span className="reveal__sheen" />
      </motion.div>
    </motion.div>
  )
}

/** Sparks and confetti that burst out as the card turns over (scroll-linked, so scrolling back reverses them). */
function BurstStar({ reveal, k, total, reach }: { reveal: MotionValue<number>; k: number; total: number; reach: number }) {
  const a = (k / total) * Math.PI * 2 + 0.4 + (k % 4) * 0.11
  const spread = (0.6 + ((k * 7) % 10) * 0.11) * reach
  const delay = ((k * 3) % 7) * 0.02
  const t = useTransform(reveal, (r) => clamp01((r - BURST_START - delay) / (1 - BURST_START - delay)))
  const x = useTransform(t, (p) => Math.cos(a) * easeOutCubic(p) * spread)
  // Pieces fly out, then sag a little as if falling.
  const y = useTransform(t, (p) => Math.sin(a) * easeOutCubic(p) * spread * 0.85 + p * p * reach * 0.22)
  const opacity = useTransform(t, (p) => (p <= 0 ? 0 : p < 0.15 ? p / 0.15 : p > 0.82 ? Math.max(0, (1 - p) / 0.18) * 0.9 + 0.1 : 1))
  const scale = useTransform(t, (p) => 0.4 + Math.sin(clamp01(p) * Math.PI * 0.75) * (0.8 + (k % 3) * 0.35))
  const rotate = useTransform(t, (p) => p * (k % 2 ? 260 : -200))
  const kind = k % 3 === 0 ? 'star' : 'bit'
  const tone = ['gold', 'green', 'white', 'emerald'][k % 4]
  return (
    <motion.span className={`burst burst--${kind} burst--${tone}`} style={{ x, y, opacity, scale, rotate }}>
      {kind === 'star' ? <Star /> : null}
    </motion.span>
  )
}

/** Faint year watermark behind the flight, changing as each year's cards pass. */
function YearMark({ year, window, progress }: { year: number; window: [number, number]; progress: MotionValue<number> }) {
  const [s, e] = window
  const opacity = useTransform(progress, [s - 0.03, s + 0.05, e - 0.06, e + 0.02], [0, 1, 1, 0])
  const y = useTransform(progress, [s, e], [30, -30])
  return (
    <motion.span className="hero__year" style={{ opacity, y }} aria-hidden="true">
      {year}
    </motion.span>
  )
}

/* ------------------------------------------------------------------ */
/* Copy block                                                           */
/* ------------------------------------------------------------------ */
function Copy({ hidden }: { hidden?: boolean }) {
  return (
    <>
      <p className="eyebrow">
        <Star className="eyebrow__star" />
        <span>
          Resolution Session {EVENT.year} · {EVENT.dateShort} · {EVENT.city}
        </span>
      </p>
      <h1 id="hero-title" className="slab">
        <span className="slab__line">Ready to make <em>{EVENT.year}</em></span>
        <span className="slab__line">your year?</span>
      </h1>
      <p className="hero__tagline">
        <Star className="hero__tagline-star" />
        <span>{EVENT.tagline}</span>
        <Star className="hero__tagline-star" />
      </p>
      <p className="hero__sub">
        Design your plan for the year, build daily momentum, and get exclusive access to{' '}
        <strong>{EVENT.appName}</strong>, your companion app for {EVENT.year}.
      </p>
      {EVENT.heroButtons && (
        <div className="hero__cta" id="hero-cta">
          <a className="btn btn--gold" href={EVENT.registerUrl} tabIndex={hidden ? -1 : 0}>
            <span>{bookLabel()}</span>
          </a>
          <a className="btn btn--ghost" href={EVENT.appUrl} tabIndex={hidden ? -1 : 0}>
            See what's new
          </a>
        </div>
      )}
    </>
  )
}

/* ------------------------------------------------------------------ */
/* Hero                                                                 */
/* ------------------------------------------------------------------ */
export default function Hero() {
  const reduce = useReducedMotion()
  if (reduce) return <StaticHero />
  return <TunnelHero />
}

function StaticHero() {
  return (
    <section id="top" className="hero hero--static" aria-labelledby="hero-title">
      <div className="hero__stage">
        <div className="hero__grid" aria-hidden="true" />
        <div className="hero__copy hero__copy--static">
          <Copy />
        </div>
        <div className="hero__static-card">
          <img src={asset(EVENT.card.srcLarge)} alt={EVENT.card.alt} width={1080} height={1080} fetchPriority="high" />
        </div>
      </div>
    </section>
  )
}

function TunnelHero() {
  const wrap = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const [stage, setStage] = useState<Stage>({ W: 1280, H: 760, mobile: false })

  useLayoutEffect(() => {
    const el = stageRef.current
    if (!el) return
    const measure = () => {
      const r = el.getBoundingClientRect()
      setStage({ W: r.width, H: r.height, mobile: r.width < 768 })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const { scrollYProgress } = useScroll({ target: wrap, offset: ['start start', 'end end'] })
  const scrolled = useSpring(scrollYProgress, { stiffness: 90, damping: 26, restDelta: 0.0005 })
  // -1: follow the scroll. 0 to 1: the autoplay's own timed progress (see useHeroAutoplay).
  const clock = useMotionValue(-1)
  const progress = useTransform([scrolled, clock], ([sc, c]: number[]) => (c >= 0 ? c : sc))
  const reveal = useTransform(progress, [REVEAL_START, REVEAL_END], [0, 1], { clamp: true })
  const pointer = usePointerParallax(true)
  const autoplay = useHeroAutoplay(wrap, clock)

  const cards = stage.mobile ? TUNNEL_MOBILE : TUNNEL
  const span = flightSpan(stage.mobile)
  const yearWindows = Array.from(new Set(cards.map((c) => c.year))).map((year) => {
    const idx = cards.map((c, i) => (c.year === year ? i : -1)).filter((i) => i >= 0)
    return { year, window: [cardStart(idx[0], cards.length, span), cardStart(idx[idx.length - 1], cards.length, span) + span] as [number, number] }
  })

  // Copy: hold, then fly past the camera.
  const copyOpacity = useTransform(progress, [0, 0.1, 0.27], [1, 1, 0])
  const copyScale = useTransform(progress, [0, 0.27], [1, 1.18])
  const [copyHidden, setCopyHidden] = useState(false)
  useMotionValueEvent(progress, 'change', (v) => setCopyHidden(v > 0.27))

  // Final composition.
  const hintOpacity = useTransform(progress, [0, 0.08], [1, 0])
  const hintPointer = useTransform(progress, (v) => (v < 0.04 ? 'auto' : 'none'))
  const glowOpacity = useTransform(progress, [0, 0.2, REVEAL_START + 0.15, 1], [0.4, 0.15, 0.15, 1])
  const glowScale = useTransform(progress, [0, REVEAL_START + 0.15, 1], [0.85, 0.6, 1])
  const finalOpacity = useTransform(progress, [0.955, 0.995], [0, 1])
  const finalY = useTransform(progress, [0.955, 0.995], [16, 0])
  const [finalOn, setFinalOn] = useState(false)
  useMotionValueEvent(progress, 'change', (v) => setFinalOn(v > 0.96))

  const revealSize = Math.min(stage.H * 0.56, stage.W * 0.84, 470)
  const lift = stage.mobile ? 54 : 62

  return (
    <section ref={wrap} id="top" className="hero" aria-labelledby="hero-title">
      <div id="cta-sentinel" className="hero__sentinel" aria-hidden="true" />
      <div
        ref={stageRef}
        className={`hero__stage ${stage.mobile ? 'is-mobile' : ''}`}
        onClick={(e) => {
          // A tap anywhere on the first screen starts the journey, not just on the hint.
          if (!(e.target as HTMLElement).closest('a, button')) autoplay.play()
        }}
      >
        <div className="hero__grid" aria-hidden="true" />
        <motion.div className="hero__glow" style={{ opacity: glowOpacity, scale: glowScale }} aria-hidden="true" />
        {yearWindows.map((y) => (
          <YearMark key={y.year} year={y.year} window={y.window} progress={progress} />
        ))}

        <motion.div
          className="hero__copy"
          style={{ opacity: copyOpacity, scale: copyScale, visibility: copyHidden ? 'hidden' : 'visible' }}
        >
          <Copy hidden={copyHidden} />
        </motion.div>

        <p className="sr-only">
          Photographs from the {EVENT.brand} sessions of 2024, 2025 and 2026 fly past, and this year's card arrives: {EVENT.brand}{' '}
          {EVENT.year}, {EVENT.tagline}.
        </p>
        <div className="tunnel" aria-hidden="true">
          {cards.map((card, i) => (
            <FlightCard key={card.key} card={card} i={i} total={cards.length} progress={progress} pointer={pointer} stage={stage} />
          ))}
          <RevealCard reveal={reveal} pointer={pointer} stage={stage} size={revealSize} lift={lift} />
        </div>

        <div className="hero__burst" style={{ transform: `translateY(-${lift}px)` }} aria-hidden="true">
          {Array.from({ length: stage.mobile ? BURST_COUNT_MOBILE : BURST_COUNT }, (_, k) => (
            <BurstStar key={k} k={k} total={stage.mobile ? BURST_COUNT_MOBILE : BURST_COUNT} reveal={reveal} reach={Math.min(stage.W * 0.5, revealSize * 1.25)} />
          ))}
        </div>

        <motion.div
          className="hero__final"
          style={{ opacity: finalOpacity, y: finalY, top: `calc(50% + ${revealSize / 2 - lift + 18}px)`, visibility: finalOn ? 'visible' : 'hidden' }}
        >
          <p className="hero__final-kicker">
            The {EVENT.edition}th edition · {EVENT.dateLabel} · {EVENT.timeLabel}
          </p>
        </motion.div>

        {autoplay.playing && (
          <button type="button" className="hero__skip" onClick={autoplay.skip}>
            Skip
          </button>
        )}

        <motion.div className="hero__hint" style={{ opacity: hintOpacity, pointerEvents: hintPointer }}>
          <button type="button" className="hero__tap" onClick={autoplay.play}>
            <span className="hero__tap-ring" aria-hidden="true" />
            Tap to travel through the years
          </button>
          <span className="hero__or" aria-hidden="true">
            or scroll
            <ChevronsDown size={18} strokeWidth={2.6} />
          </span>
        </motion.div>
      </div>
    </section>
  )
}

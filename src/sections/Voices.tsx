import { useEffect, useRef, useState } from 'react'
import { Play, X } from 'lucide-react'
import Photo from '../components/Photo'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

/**
 * Participant stories are 9:16 videos from the owner. `youtube` is the id of a YouTube Short.
 * A story without a video yet says so plainly: no quotes or names are invented.
 */
const STORIES: { label: string; youtube: string | null }[] = [
  { label: 'Story one', youtube: 'nNZCT6hjQn0' },
  { label: 'Story two', youtube: 'XHt1nXZAYS0' },
  { label: 'Story three', youtube: null },
]

/** The upright frame YouTube keeps for a Short; the standard frame is the fallback. */
const thumb = (id: string, upright = true) => `https://i.ytimg.com/vi/${id}/${upright ? 'oardefault' : 'hqdefault'}.jpg`

function Player({ id, label, onClose }: { id: string; label: string; onClose: () => void }) {
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    document.addEventListener('keydown', onKey)
    const overflow = document.documentElement.style.overflow
    document.documentElement.style.overflow = 'hidden'
    close.current?.focus()
    return () => {
      document.removeEventListener('keydown', onKey)
      document.documentElement.style.overflow = overflow
    }
  }, [onClose])
  return (
    <div className="player" role="dialog" aria-modal="true" aria-label={`${label}, video`} onClick={onClose}>
      <div className="player__box" onClick={(e) => e.stopPropagation()}>
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&playsinline=1&rel=0`}
          title={`${label}, a participant's story`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
        <button ref={close} type="button" className="player__close" onClick={onClose} aria-label="Close video">
          <X size={22} strokeWidth={2.8} aria-hidden="true" />
        </button>
      </div>
    </div>
  )
}

export default function Voices() {
  const [open, setOpen] = useState<number | null>(null)
  const playing = open !== null ? STORIES[open] : null
  return (
    <section id="voices" className="section" aria-labelledby="voices-title">
      <div className="wrap">
        <SectionHead kicker="Voices" title="In their words." id="voices-title">
          Participants from past sessions share their stories. Tap a story to watch.
        </SectionHead>
        <div className="voices">
          <Rise as="figure" className="frame">
            <Photo stem="2026-participants-smiling-17" sizes="(max-width: 900px) 92vw, 540px" />
            <figcaption>Laughter at the session, 2026</figcaption>
          </Rise>
          <ul className="stories">
            {STORIES.map(({ label, youtube }, i) => (
              <Rise as="li" key={label} delay={i * 0.08}>
                {youtube ? (
                  <button type="button" className="story story--video" onClick={() => setOpen(i)} aria-label={`Play ${label}`}>
                    <img
                      className="story__thumb"
                      src={thumb(youtube)}
                      alt=""
                      loading="lazy"
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget
                        if (img.dataset.fallback) img.style.display = 'none'
                        else {
                          img.dataset.fallback = '1'
                          img.src = thumb(youtube, false)
                        }
                      }}
                    />
                    <span className="story__play">
                      <Play size={22} strokeWidth={2.6} aria-hidden="true" />
                    </span>
                    <span className="story__label">{label}</span>
                  </button>
                ) : (
                  <div className="story">
                    <span className="story__play">
                      <Play size={22} strokeWidth={2.6} aria-hidden="true" />
                    </span>
                    <span className="story__label">{label}</span>
                    <span className="story__soon">Video coming soon</span>
                  </div>
                )}
              </Rise>
            ))}
          </ul>
        </div>
      </div>
      {playing?.youtube && <Player id={playing.youtube} label={playing.label} onClose={() => setOpen(null)} />}
    </section>
  )
}

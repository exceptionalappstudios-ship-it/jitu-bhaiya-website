import { useEffect, useRef, useState } from 'react'
import { Play, X } from 'lucide-react'
import { asset } from '../lib'
import Photo from '../components/Photo'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

/**
 * 9:16 videos from the owner. `youtube` is the id of a YouTube Short; `file` is a video hosted with the site
 * (public/videos/<file>.mp4 with a <file>.webp poster). An entry with neither says so plainly:
 * no quotes or names are invented.
 */
type Story = { label: string; youtube?: string; file?: string }
const STORIES: Story[] = [
  { label: 'The Turning Point', file: 'story-three' },
  { label: 'Participant review', youtube: 'nNZCT6hjQn0' },
  { label: 'Participant experience', youtube: 'XHt1nXZAYS0' },
]

const YT_ORIGIN = 'https://www.youtube-nocookie.com'
/** The upright frame YouTube keeps for a Short; the standard frame is the fallback. */
const thumb = (id: string, upright = true) => `https://i.ytimg.com/vi/${id}/${upright ? 'oardefault' : 'hqdefault'}.jpg`

/**
 * A YouTube video with none of YouTube's controls: the embed runs with its control bar off, and a clear layer
 * over it takes every tap, so tapping plays or pauses through our own button. If the browser refuses to start
 * the video by itself (some phones do), the layer steps aside after a moment so the visitor can start it.
 */
function YouTubeFrame({ id, label }: { id: string; label: string }) {
  const frame = useRef<HTMLIFrameElement>(null)
  const [state, setState] = useState<'loading' | 'playing' | 'paused'>('loading')
  const [direct, setDirect] = useState(false)
  const [blocked, setBlocked] = useState(false)
  const started = useRef(false)

  const send = (func: string) =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'command', func, args: [] }), YT_ORIGIN)

  useEffect(() => {
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== YT_ORIGIN || e.source !== frame.current?.contentWindow || typeof e.data !== 'string') return
      try {
        const data = JSON.parse(e.data)
        // The video's owner can switch off playing it on other sites (errors 101 and 150), and some videos are
        // limited by age or region. Then offer to watch it on YouTube instead of showing a dead frame.
        if (data?.event === 'onError') {
          setBlocked(true)
          return
        }
        const ps = data?.info?.playerState
        if (ps === 1) {
          started.current = true
          setState('playing')
        } else if (ps === 2) setState('paused')
      } catch {
        /* not a player message */
      }
    }
    window.addEventListener('message', onMessage)
    const giveUp = window.setTimeout(() => !started.current && setDirect(true), 4000)
    return () => {
      window.removeEventListener('message', onMessage)
      window.clearTimeout(giveUp)
    }
  }, [])

  const listen = () =>
    frame.current?.contentWindow?.postMessage(JSON.stringify({ event: 'listening', id: 1, channel: 'widget' }), YT_ORIGIN)

  const origin = typeof window !== 'undefined' ? encodeURIComponent(window.location.origin) : ''
  const src = `${YT_ORIGIN}/embed/${id}?autoplay=1&controls=0&playsinline=1&rel=0&modestbranding=1&iv_load_policy=3&fs=0&disablekb=1&loop=1&playlist=${id}&enablejsapi=1&origin=${origin}`
  const watchUrl = `https://www.youtube.com/shorts/${id}`
  return (
    <>
      {blocked && (
        <div className="player__blocked">
          <p>This video plays on YouTube.</p>
          <a className="btn btn--gold" href={watchUrl} target="_blank" rel="noopener noreferrer">
            Watch on YouTube
          </a>
        </div>
      )}
      <iframe ref={frame} src={src} title={`${label}, video`} allow="autoplay; encrypted-media; picture-in-picture" onLoad={listen} />
      {!direct && !blocked && (
        <button
          type="button"
          className={`player__tap ${state === 'paused' ? 'is-paused' : ''}`}
          onClick={() => send(state === 'paused' ? 'playVideo' : 'pauseVideo')}
          aria-label={state === 'paused' ? 'Play video' : 'Pause video'}
        >
          {state === 'paused' && (
            <span className="story__play">
              <Play size={26} strokeWidth={2.6} aria-hidden="true" />
            </span>
          )}
        </button>
      )}
    </>
  )
}

function Player({ story, onClose }: { story: Story; onClose: () => void }) {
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
    <div className="player" role="dialog" aria-modal="true" aria-label={`${story.label}, video`} onClick={onClose}>
      <div className="player__box" onClick={(e) => e.stopPropagation()}>
        {story.youtube && <YouTubeFrame id={story.youtube} label={story.label} />}
        {story.file && (
          <video
            src={asset(`videos/${story.file}.mp4`)}
            poster={asset(`videos/${story.file}.webp`)}
            controls
            autoPlay
            playsInline
            controlsList="nodownload noplaybackrate"
            disablePictureInPicture
          />
        )}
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
        <SectionHead kicker="Watch" title="Glimpses from past sessions." id="voices-title">
          Hear it from the people who were there. Tap a video to watch.
        </SectionHead>
        <div className="voices">
          <Rise as="figure" className="frame">
            <Photo stem="2026-participants-smiling-17" sizes="(max-width: 900px) 92vw, 540px" />
            <figcaption>Laughter at the session, 2026</figcaption>
          </Rise>
          <ul className="stories">
            {STORIES.map((story, i) => (
              <Rise as="li" key={story.label} delay={i * 0.08}>
                {story.youtube || story.file ? (
                  <button type="button" className="story story--video" onClick={() => setOpen(i)} aria-label={`Play ${story.label}`}>
                    {story.file ? (
                      <img className="story__thumb" src={asset(`videos/${story.file}.webp`)} alt="" loading="lazy" decoding="async" />
                    ) : (
                      <img
                        className="story__thumb"
                        src={thumb(story.youtube!)}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          const img = e.currentTarget
                          if (img.dataset.fallback) img.style.display = 'none'
                          else {
                            img.dataset.fallback = '1'
                            img.src = thumb(story.youtube!, false)
                          }
                        }}
                      />
                    )}
                    <span className="story__play">
                      <Play size={22} strokeWidth={2.6} aria-hidden="true" />
                    </span>
                    <span className="story__label">{story.label}</span>
                  </button>
                ) : (
                  <div className="story">
                    <span className="story__play">
                      <Play size={22} strokeWidth={2.6} aria-hidden="true" />
                    </span>
                    <span className="story__label">{story.label}</span>
                    <span className="story__soon">Video coming soon</span>
                  </div>
                )}
              </Rise>
            ))}
          </ul>
        </div>
      </div>
      {playing && <Player story={playing} onClose={() => setOpen(null)} />}
    </section>
  )
}

import { useEffect, useState } from 'react'
import { EVENT } from '../config/event'
import { bookLabel, isEarlyBird, money } from '../lib'
import Photo from '../components/Photo'
import Rise from '../components/Rise'

function useCountdown() {
  const target = new Date(EVENT.startsAt).getTime()
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [])
  const s = Math.max(0, Math.floor((target - now) / 1000))
  return { days: Math.floor(s / 86400), hours: Math.floor((s % 86400) / 3600), minutes: Math.floor((s % 3600) / 60), seconds: s % 60, over: s === 0 }
}

const pad = (n: number) => String(n).padStart(2, '0')

export default function FinalCta() {
  const c = useCountdown()
  const units = [
    { label: 'Days', value: String(c.days) },
    { label: 'Hours', value: pad(c.hours) },
    { label: 'Minutes', value: pad(c.minutes) },
    { label: 'Seconds', value: pad(c.seconds) },
  ]
  return (
    <section className="final" aria-labelledby="final-title">
      <Photo className="final__bg" stem="unknown-bw-view-from-stage-09" sizes="100vw" alt="" />
      <div className="final__inner">
        <Rise>
          <h2 className="h2 final__title" id="final-title">
            Your {EVENT.year} starts on {EVENT.dateLabel.replace(` ${EVENT.year}`, '')}.
          </h2>
          {!c.over && (
            <div className="count" role="timer" aria-label={`${c.days} days and ${c.hours} hours until the session`}>
              {units.map((u) => (
                <div key={u.label} className="count__unit" aria-hidden="true">
                  <span className="count__value">{u.value}</span>
                  <span className="count__label">{u.label}</span>
                </div>
              ))}
            </div>
          )}
          <a className="btn btn--gold btn--lg" href={EVENT.registerUrl}>
            <span>{bookLabel()}</span>
            {isEarlyBird() && (
              <small>
                Till {EVENT.earlyBirdLastDay}, then {money(EVENT.regularPrice)}
              </small>
            )}
          </a>
          <p className="final__where">
            {EVENT.timeLabel} · {EVENT.venue}, {EVENT.city}
          </p>
        </Rise>
      </div>
    </section>
  )
}

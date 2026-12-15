import { EVENT } from '../config/event'
import { EDITIONS, ordinal } from '../data/editions'
import { asset, money } from '../lib'
import Photo, { captionOf } from '../components/Photo'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

/** Two photographs for each past year we hold pictures of. */
const PHOTOS: Record<number, [string, string]> = {
  2024: ['2024-jitu-waving-11', '2024-group-photo-06'],
  2025: ['2025-jitu-walks-among-clapping-participants-01', '2025-group-photo-03'],
  2026: ['2026-jitu-on-stage-19', '2026-group-photo-16'],
}

export default function Journey() {
  return (
    <section id="journey" className="section" aria-labelledby="journey-title">
      <div className="wrap">
        <SectionHead kicker="The journey" title="Every year, we go beyond." id="journey-title">
          Each session has its own theme and its own card. Here are the last three, and the one that comes next.
        </SectionHead>
        <ol className="journey">
          {EDITIONS.map((e) => (
            <Rise as="li" key={e.year} className="jrow">
              <div className="jrow__head">
                <span className="jrow__year" aria-hidden="true">
                  {e.year}
                </span>
                <p className="jrow__edition">
                  {ordinal(e.n)} edition <span className="sr-only">, {e.year}</span>
                </p>
                <h3 className="jrow__title">{e.title}</h3>
              </div>
              <div className="jrow__media">
                {e.image && (
                  <img className="jrow__card" src={asset(e.image)} alt={e.alt} width={709} height={709} loading="lazy" decoding="async" />
                )}
                {PHOTOS[e.year]?.map((stem) => (
                  <figure key={stem} className="jrow__photo">
                    <Photo stem={stem} sizes="(max-width: 700px) 92vw, 330px" />
                    <figcaption>{captionOf(stem)}</figcaption>
                  </figure>
                ))}
              </div>
            </Rise>
          ))}
          <Rise as="li" className="jrow jrow--next">
            <div className="jrow__head">
              <span className="jrow__year" aria-hidden="true">
                {EVENT.year}
              </span>
              <p className="jrow__edition">
                {ordinal(EVENT.edition)} edition <span className="sr-only">, {EVENT.year}</span>
              </p>
              <h3 className="jrow__title">{EVENT.brand}</h3>
            </div>
            <div className="jrow__media jrow__media--next">
              <img
                className="jrow__card"
                src={asset(EVENT.card.src)}
                srcSet={`${asset(EVENT.card.src)} 709w, ${asset(EVENT.card.srcLarge)} 1080w`}
                sizes="(max-width: 700px) 60vw, 300px"
                alt={EVENT.card.alt}
                width={709}
                height={709}
                loading="lazy"
                decoding="async"
              />
              <div className="jrow__invite">
                <p className="jrow__invite-big">This year's photographs have not been taken yet.</p>
                <p>
                  {EVENT.dateLabel} · {EVENT.timeLabel} · {EVENT.venue}, {EVENT.city}
                </p>
                <a className="btn btn--gold" href={EVENT.registerUrl}>
                  <span>Be in the {EVENT.year} photo · {money(EVENT.earlyBirdPrice)}</span>
                </a>
              </div>
            </div>
          </Rise>
        </ol>
      </div>
    </section>
  )
}

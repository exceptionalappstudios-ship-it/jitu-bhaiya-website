import { ordinal, type Edition } from '../data/editions'
import { asset } from '../lib'

/** A past session: the real creative when we have it, otherwise a branded placeholder tile. */
export default function EditionFace({ edition }: { edition: Edition }) {
  if (edition.image) {
    return (
      <img
        className="edition__img"
        src={asset(edition.image)}
        alt={edition.alt ?? `${edition.year} session`}
        width={420}
        height={420}
        draggable={false}
      />
    )
  }
  return (
    <div
      className={`edition__tile edition__tile--${edition.tone}`}
      role="img"
      aria-label={`${ordinal(edition.n)} Resolution Session, ${edition.year}`}
    >
      <span className="edition__ord">{ordinal(edition.n)} edition</span>
      <strong className="edition__year">{edition.year}</strong>
      <span className="edition__lbl">Resolution Session</span>
    </div>
  )
}

import { EVENT } from '../config/event'
import { daysToGo, isEarlyBird, money } from '../lib'

export default function AnnouncementBar() {
  const days = daysToGo()
  const early = isEarlyBird()
  return (
    <div className="announce" role="note">
      {early ? (
        <>
          <span className="announce__pill">Early Bird {money(EVENT.earlyBirdPrice)}</span>
          <span>till {EVENT.earlyBirdLastDay}</span>
          <span className="announce__dot" aria-hidden="true">·</span>
          <span>then {money(EVENT.regularPrice)}</span>
        </>
      ) : (
        <>
          <span className="announce__pill">Seats {money(EVENT.regularPrice)}</span>
          <span>limited to {EVENT.capacity}</span>
        </>
      )}
      {EVENT.seatsLeft !== null && (
        <>
          <span className="announce__dot" aria-hidden="true">·</span>
          <span>{EVENT.seatsLeft} seats left</span>
        </>
      )}
      <span className="announce__dot" aria-hidden="true">·</span>
      <span>{days > 0 ? `Starts in ${days} ${days === 1 ? 'day' : 'days'}` : 'Happening now'}</span>
    </div>
  )
}

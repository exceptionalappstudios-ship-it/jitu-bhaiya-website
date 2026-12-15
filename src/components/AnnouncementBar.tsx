import { EVENT } from '../config/event'
import { daysToGo, money } from '../lib'

export default function AnnouncementBar() {
  const days = daysToGo()
  return (
    <div className="announce" role="note">
      <span className="announce__pill">Early Bird {money(EVENT.earlyBirdPrice)}</span>
      {EVENT.earlyBirdSeats !== null && <span>first {EVENT.earlyBirdSeats} seats</span>}
      <span className="announce__dot" aria-hidden="true">·</span>
      <span>then {money(EVENT.regularPrice)}</span>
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

import { EVENT } from '../config/event'
import { daysToGo, money } from '../lib'

export default function AnnouncementBar() {
  const days = daysToGo()
  return (
    <div className="announce" role="note">
      <span className="announce__pill">Early Bird {money(EVENT.earlyBirdPrice)}</span>
      <span>Later {money(EVENT.regularPrice)}</span>
      <span className="announce__dot" aria-hidden="true">•</span>
      <span>Only {EVENT.capacity} seats</span>
      {EVENT.seatsLeft !== null && (
        <>
          <span className="announce__dot" aria-hidden="true">•</span>
          <span>{EVENT.seatsLeft} left</span>
        </>
      )}
      <span className="announce__dot" aria-hidden="true">•</span>
      <span>{days > 0 ? `Starts in ${days} ${days === 1 ? 'day' : 'days'}` : 'Happening now'}</span>
    </div>
  )
}

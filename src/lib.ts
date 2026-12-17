import { EVENT } from './config/event'

export const money = (n: number) => `${EVENT.currency}${n.toLocaleString('en-IN')}`

export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
export const easeInOutCubic = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
export const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3)

/** Whole days until the session starts (0 once it has begun). */
export function daysToGo(now = Date.now()): number {
  const ms = new Date(EVENT.startsAt).getTime() - now
  return Math.max(0, Math.ceil(ms / 86_400_000))
}

/** Resolve a file in /public relative to wherever the site is hosted (works at a sub-path too). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`

/** WhatsApp chat link with a message ready to send. */
export const whatsappHref = (text: string) => `https://wa.me/${EVENT.contact.whatsapp}?text=${encodeURIComponent(text)}`

/** Where the final Register button goes: the owner's form once we have it, WhatsApp until then. */
export const registerHref = () => EVENT.registerFormUrl ?? whatsappHref(EVENT.registerMessage)
export const registersOnWhatsApp = () => EVENT.registerFormUrl === null

/** Early Bird is time-based: true until EVENT.earlyBirdEndsAt, then the regular price applies by itself. */
export const isEarlyBird = (now = Date.now()) =>
  EVENT.earlyBirdEndsAt === null || now < new Date(EVENT.earlyBirdEndsAt).getTime()
/** The price a visitor pays right now. */
export const currentPrice = (now = Date.now()) => (isEarlyBird(now) ? EVENT.earlyBirdPrice : EVENT.regularPrice)
/** The one label every booking button uses. */
export const bookLabel = (now = Date.now()) =>
  isEarlyBird(now) ? `Book Early Bird seat · ${money(EVENT.earlyBirdPrice)}` : `Book your seat · ${money(EVENT.regularPrice)}`

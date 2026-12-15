import manifest from '../../photo-manifest.json'
import { EDITIONS } from './editions'

/** One card flying through the hero tunnel: a session photo or a year's creative. */
export interface TunnelCard {
  key: string
  year: number
  /** 4:5 photo crop (served at 400 and 720 px) or a square creative. */
  src: string
  srcSet?: string
  alt: string
  label: string
  square: boolean
}

interface ManifestEntry {
  file: string
  year: number | null
  caption: string
  alt: string
  approvedForPublic: boolean
  card?: boolean
}

const photos: TunnelCard[] = (manifest as ManifestEntry[])
  .filter((m) => m.approvedForPublic && m.card && m.year)
  .map((m) => {
    const stem = m.file.replace(/\.[a-z]+$/i, '')
    return {
      key: stem,
      year: m.year as number,
      src: `photos/cards/${stem}-400.webp`,
      srcSet: `photos/cards/${stem}-400.webp 400w, photos/cards/${stem}-720.webp 720w`,
      alt: m.alt,
      label: m.caption,
      square: false,
    }
  })

const creatives: TunnelCard[] = EDITIONS.filter((e) => e.image).map((e) => ({
  key: `card-${e.year}`,
  year: e.year,
  src: e.image as string,
  alt: e.alt ?? `${e.title} ${e.year}`,
  label: e.title,
  square: true,
}))

/**
 * Oldest year first so the flight reads as time passing. Within a year the
 * creative leads, then the photos. Deterministic order (no Math.random) so
 * server and client agree and the sequence is stable between visits.
 */
export const TUNNEL: TunnelCard[] = [...creatives, ...photos].sort(
  (a, b) => a.year - b.year || Number(b.square) - Number(a.square) || a.key.localeCompare(b.key),
)

/** A lighter set for phones: the creative plus three photos per year. */
export const TUNNEL_MOBILE: TunnelCard[] = TUNNEL.filter((c, i, all) => {
  const sameYearBefore = all.slice(0, i).filter((o) => o.year === c.year).length
  return sameYearBefore < 4
})

export const TUNNEL_YEARS = Array.from(new Set(TUNNEL.map((c) => c.year)))

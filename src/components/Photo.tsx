import manifest from '../../photo-manifest.json'
import { asset } from '../lib'

interface Entry {
  file: string
  caption: string
  alt: string
  focalPoint: number[]
  width: number
  height: number
}

const WIDTHS = [480, 768, 1200, 1440]
const BY_STEM = new Map((manifest as Entry[]).map((m) => [m.file.replace(/\.[a-z]+$/i, ''), m]))

/** Caption written for a photo in photo-manifest.json. */
export const captionOf = (stem: string) => BY_STEM.get(stem)?.caption ?? ''

/**
 * A session photo from /public/photos, served as WebP with a JPEG fallback at the
 * widths scripts/photos.py produced. The crop keeps the photo's focal point in view.
 */
export default function Photo({
  stem,
  sizes,
  className,
  eager,
  alt,
}: {
  stem: string
  sizes: string
  className?: string
  eager?: boolean
  alt?: string
}) {
  const m = BY_STEM.get(stem)
  if (!m) return null
  const widths = WIDTHS.filter((w, i) => i === 0 || w <= m.width)
  const set = (ext: string) => widths.map((w) => `${asset(`photos/${stem}-${w}.${ext}`)} ${w}w`).join(', ')
  const fallback = widths[Math.min(1, widths.length - 1)]
  const [fx, fy] = m.focalPoint
  return (
    <picture className={className}>
      <source type="image/webp" srcSet={set('webp')} sizes={sizes} />
      <img
        src={asset(`photos/${stem}-${fallback}.jpg`)}
        srcSet={set('jpg')}
        sizes={sizes}
        alt={alt ?? m.alt}
        width={m.width}
        height={m.height}
        loading={eager ? 'eager' : 'lazy'}
        decoding="async"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
      />
    </picture>
  )
}

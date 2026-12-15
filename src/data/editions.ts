export type Tone = 'emerald' | 'gold' | 'green' | 'ivory'

export interface Edition {
  /** Edition number (1 = first session). */
  n: number
  year: number
  title?: string
  /** Real creative, if we have one. Otherwise a branded placeholder tile is drawn. */
  image?: string
  alt?: string
  tone: Tone
}

const TONES: Tone[] = ['emerald', 'gold', 'green', 'ivory']

/** Editions 1 to 11 (2016 to 2026). The 12th (2027) is the centrepiece. */
const REAL: Record<number, Pick<Edition, 'title' | 'image' | 'alt'>> = {
  2024: {
    title: 'Dream the Impossible',
    image: 'editions/2024.webp',
    alt: 'Dream the Impossible 2024 session creative',
  },
  2025: {
    title: "Let's Manifest the Magic",
    image: 'editions/2025.webp',
    alt: "Let's Manifest the Magic 2025 session creative",
  },
  2026: {
    title: 'Manifest the Impossible',
    image: 'editions/2026.webp',
    alt: 'Manifest the Impossible 2026 session creative',
  },
}

export const EDITIONS: Edition[] = Array.from({ length: 11 }, (_, i) => {
  const year = 2016 + i
  return { n: i + 1, year, tone: TONES[i % TONES.length], ...REAL[year] }
})

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

/**
 * Past editions with a creative or photos we hold. Edition n = year - 2015.
 * 2016 to 2023 have no assets yet, so they are not drawn anywhere; the copy
 * still refers to "12 years" (which is a fact from the poster).
 */
export interface Edition {
  n: number
  year: number
  title: string
  /** Square creative in /public/editions, if we hold one. */
  image?: string
  alt?: string
}

export const EDITIONS: Edition[] = [
  { n: 9, year: 2024, title: 'Dream the Impossible', image: 'editions/2024.webp', alt: 'Dream the Impossible 2024 session card' },
  { n: 10, year: 2025, title: "Let's Manifest the Magic", image: 'editions/2025.webp', alt: "Let's Manifest the Magic 2025 session card" },
  { n: 11, year: 2026, title: 'Manifest the Impossible', image: 'editions/2026.webp', alt: 'Manifest the Impossible 2026 session card (The Turning Point)' },
]

export function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

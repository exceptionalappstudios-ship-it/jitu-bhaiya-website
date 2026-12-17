import { Play } from 'lucide-react'
import Photo from '../components/Photo'
import Rise from '../components/Rise'
import SectionHead from '../components/SectionHead'

/**
 * Participant stories arrive as 9:16 videos from the owner. Until they do, the frames
 * below say so plainly: no quotes or names are invented.
 */
const FRAMES = ['Story one', 'Story two', 'Story three']

export default function Voices() {
  return (
    <section id="voices" className="section" aria-labelledby="voices-title">
      <div className="wrap">
        <SectionHead kicker="Voices" title="In their words." id="voices-title">
          Participants from past sessions are recording their stories. The videos will appear here as they arrive.
        </SectionHead>
        <div className="voices">
          <Rise as="figure" className="frame">
            <Photo stem="2026-participants-smiling-17" sizes="(max-width: 900px) 92vw, 540px" />
            <figcaption>Laughter at the session, 2026</figcaption>
          </Rise>
          <ul className="stories">
            {FRAMES.map((label, i) => (
              <Rise as="li" key={label} className="story" delay={i * 0.08}>
                <span className="story__play">
                  <Play size={22} strokeWidth={2.6} aria-hidden="true" />
                </span>
                <span className="story__label">{label}</span>
                <span className="story__soon">Video coming soon</span>
              </Rise>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

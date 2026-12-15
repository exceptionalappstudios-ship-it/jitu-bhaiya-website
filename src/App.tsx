import AnnouncementBar from './components/AnnouncementBar'
import Nav from './components/Nav'
import Hero from './components/Hero'
import FactsStrip from './components/FactsStrip'
import Stub from './components/Stub'
import StickyCta from './components/StickyCta'

export default function App() {
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <AnnouncementBar />
      <Nav />
      <main id="main">
        <Hero />
        <FactsStrip />
        {/* Next build steps (see plan): journey, big reveal, MAGIC 365, roadmap, pricing... */}
        <Stub id="app" title="The Big Reveal + MAGIC 365" note="Next build step: this year's app reveal and its benefits." />
        <Stub id="register" title="Register: Early Bird" note="Next build step: pricing card, seat bar and registration form." />
      </main>
      <StickyCta />
    </>
  )
}

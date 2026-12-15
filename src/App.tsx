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
        {/* Sections S4 to S15 follow in the next phases (see docs/PLAN.md). */}
        <Stub id="session" title="The Session" note="Phase 4: what you take home, the evening, and Jitu bhaiya." />
        <Stub id="journey" title="The Journey" note="Phase 4: every year, we go beyond." />
        <Stub id="app" title="The Big Reveal + MAGIC 365" note="Phase 5: this year's companion app and its benefits." />
        <Stub id="register" title="Register: Early Bird" note="Phase 6: pricing card and registration." />
        <Stub id="faq" title="FAQ" note="Phase 4: answers from the owner." />
      </main>
      <StickyCta />
    </>
  )
}

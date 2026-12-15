import AnnouncementBar from './components/AnnouncementBar'
import Nav from './components/Nav'
import Hero from './components/Hero'
import FactsStrip from './components/FactsStrip'
import StickyCta from './components/StickyCta'
import TakeHome from './sections/TakeHome'
import Session from './sections/Session'
import Mentor from './sections/Mentor'
import Journey from './sections/Journey'
import Moments from './sections/Moments'
import AppReveal from './sections/AppReveal'
import Roadmap from './sections/Roadmap'
import Pricing from './sections/Pricing'
import Voices from './sections/Voices'
import Faq from './sections/Faq'
import FinalCta from './sections/FinalCta'
import Footer from './sections/Footer'
import { useSectionLinks } from './useSectionLinks'

export default function App() {
  useSectionLinks()
  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <AnnouncementBar />
      <Nav />
      <main id="main">
        <Hero />
        <FactsStrip />
        <TakeHome />
        <Session />
        <Mentor />
        <Journey />
        <AppReveal />
        <Roadmap />
        <Moments />
        <Voices />
        <Pricing />
        <Faq />
        <FinalCta />
      </main>
      <Footer />
      <StickyCta />
    </>
  )
}

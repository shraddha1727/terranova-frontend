import Nav from '../components/landing/Nav'
import Hero from '../components/landing/Hero'
import StatsStrip from '../components/landing/StatsStrip'
import { Features, HowItWorks } from '../components/landing/Features'
import StationsSection from '../components/landing/StationsSection'
import { AppSection, CtaBand, Faq, Footer, Operators } from '../components/landing/Marketing'
import { Pricing, TrustStrip } from '../components/landing/Extras'
import { useReveal } from '../components/landing/useReveal'

export default function Landing() {
  useReveal()
  return (
    <div className="min-h-screen overflow-x-clip">
      <Nav />
      <main>
        <Hero />
        <StatsStrip />
        <div className="mt-12">
          <TrustStrip />
        </div>
        <Features />
        <HowItWorks />
        <StationsSection />
        <Operators />
        <Pricing />
        <AppSection />
        <Faq />
        <CtaBand />
      </main>
      <Footer />
    </div>
  )
}

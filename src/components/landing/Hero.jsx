import { ArrowRight, CheckCircle2, Download, MapPin, Zap } from 'lucide-react'
import { Link } from 'react-router-dom'
import PhoneMockup from './PhoneMockup'
import { ChargingGraphic } from './Extras'

export default function Hero() {
  return (
    <section id="top" className="relative -mt-16 overflow-hidden pt-16 lg:-mt-[72px] lg:pt-[72px]">
      {/* background */}
      <div className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -right-40 -top-40 h-[620px] w-[620px] rounded-full bg-lime-soft/40 blur-3xl" />
        <div className="absolute -left-40 top-60 h-[480px] w-[480px] rounded-full bg-brand-200/40 blur-3xl" />
        <svg className="absolute inset-0 h-full w-full opacity-[0.35]" aria-hidden="true">
          <defs>
            <pattern id="hero-grid" width="44" height="44" patternUnits="userSpaceOnUse">
              <path d="M44 0H0v44" fill="none" stroke="#1E5B4F" strokeOpacity=".08" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#hero-grid)" />
        </svg>
      </div>

      <div className="container-x grid items-center gap-14 pb-20 pt-12 sm:pt-16 lg:grid-cols-[1.1fr_1fr] lg:gap-8 lg:pb-28 lg:pt-20">
        <div className="animate-slide-up">
          <span className="eyebrow">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-bright opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-bright" />
            </span>
            Smart EV charging, now live in 4 cities
          </span>

          <h1 className="mt-6 text-[42px] font-bold leading-[1.02] text-brand-900 sm:text-6xl lg:text-[76px]">
            Charge Smart.
            <br />
            <span className="relative inline-block text-brand-600">
              Travel Further.
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                <path d="M2 9C80 2 220 2 298 8" stroke="#7ED957" strokeWidth="5" strokeLinecap="round" fill="none" />
              </svg>
            </span>
          </h1>

          <p className="mt-7 max-w-xl text-lg leading-relaxed text-ink/70">
            Find a charger near you, see live availability, reserve your slot and pay in seconds. TERRANOVA turns range anxiety into a
            planned, predictable stop — no queues, no guesswork.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <Link to="/app/stations" className="btn-primary px-6 py-3.5 text-base">
              <Zap className="h-5 w-5 fill-lime-soft text-lime-soft" /> Book a charge
            </Link>
            <Link to="/app/stations" className="btn-outline px-6 py-3.5 text-base">
              <MapPin className="h-5 w-5 text-brand-600" /> Find a station <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <p className="mt-4 text-sm text-ink/55">
            Prefer mobile?{' '}
            <a href="#app" className="inline-flex items-center gap-1 font-semibold text-brand-600 hover:text-brand-800">
              <Download className="h-3.5 w-3.5" /> Download the app
            </a>
          </p>

          <ul className="mt-9 flex flex-wrap gap-x-6 gap-y-3 text-sm text-ink/65">
            {['Real-time availability', 'Guaranteed slots', 'UPI, card & wallet'].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-brand-500" /> {t}
              </li>
            ))}
          </ul>
        </div>

        {/* visual */}
        <div className="relative mx-auto w-full max-w-[460px] lg:max-w-none">
          <div className="absolute left-1/2 top-1/2 h-[380px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full border border-brand-600/10 sm:h-[460px] sm:w-[460px]" />
          <div className="absolute left-1/2 top-1/2 h-[290px] w-[290px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-gradient-to-br from-brand-600 to-brand-900 opacity-95 sm:h-[360px] sm:w-[360px]" />
          <div className="relative animate-float">
            <PhoneMockup variant="map" />
          </div>

          <div className="absolute left-0 top-16 hidden animate-slide-up rounded-2xl border border-line bg-white/95 p-3.5 shadow-lift backdrop-blur sm:block lg:-left-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-lime-soft text-brand-800">
                <Zap className="h-5 w-5 fill-current" />
              </span>
              <div>
                <p className="text-xs text-ink/55">Slot confirmed</p>
                <p className="font-display text-sm font-bold">Today · 2:00 PM</p>
              </div>
            </div>
          </div>

          <div className="absolute -bottom-16 right-0 hidden animate-slide-up sm:block lg:-right-8">
            <ChargingGraphic />
          </div>
        </div>
      </div>
    </section>
  )
}

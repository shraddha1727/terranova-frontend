import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  Apple,
  ArrowRight,
  BarChart3,
  Bell,
  Building2,
  ChevronDown,
  FileSpreadsheet,
  Gauge,
  Mail,
  MapPin,
  MessageSquareWarning,
  Phone,
  Play,
  Users,
} from 'lucide-react'
import PhoneMockup from './PhoneMockup'
import Logo from '../Logo'

/* ---------------------------------------------------------------- Operators */

const OPS = [
  { icon: Gauge, title: 'Live operations', text: 'Every station, point and session on one dashboard with KPIs that update in real time.' },
  { icon: Building2, title: 'Station management', text: 'Add stations on a map, configure connectors and pricing, flip points into maintenance.' },
  { icon: BarChart3, title: 'Revenue & utilization', text: 'Daily revenue trends and per-station utilization so you know where to add capacity.' },
  { icon: MessageSquareWarning, title: 'Customer care', text: 'Complaints and ratings flow straight to your team with status tracking and responses.' },
  { icon: Users, title: 'User administration', text: 'Search drivers, review their history and deactivate abusive accounts in a click.' },
  { icon: FileSpreadsheet, title: 'Exports', text: 'One-click CSV exports of revenue and utilization for finance and investor updates.' },
]

export function Operators() {
  return (
    <section id="operators" className="scroll-mt-20 py-24 lg:py-32">
      <div className="container-x">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          <div className="reveal">
            <span className="eyebrow">For operators</span>
            <h2 className="mt-5 text-4xl font-bold text-brand-900 sm:text-5xl">Run your charging network like a product.</h2>
            <p className="mt-5 text-lg text-ink/65">
              The TERRANOVA admin console gives charge-point operators, malls and fleet depots full control of their stations — from
              pricing to payouts.
            </p>
            <div className="mt-10 grid gap-6 sm:grid-cols-2">
              {OPS.map(({ icon: Icon, title, text }) => (
                <div key={title} className="flex gap-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-ink">{title}</p>
                    <p className="mt-1 text-sm leading-relaxed text-ink/60">{text}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link to="/login?mode=admin" className="btn-primary mt-10 px-6 py-3.5 text-base">
              Open the admin console <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <DashboardPreview />
        </div>
      </div>
    </section>
  )
}

function DashboardPreview() {
  const bars = [38, 52, 44, 66, 58, 74, 62, 81, 70, 88, 76, 94]
  return (
    <div className="reveal relative" style={{ '--reveal-delay': '120ms' }}>
      <div className="absolute -inset-6 -z-10 rounded-[40px] bg-gradient-to-br from-lime-soft/50 via-brand-100/50 to-transparent blur-2xl" />
      <div className="overflow-hidden rounded-3xl border border-line bg-white shadow-lift">
        <div className="flex items-center gap-2 border-b border-line bg-paper px-4 py-3">
          <span className="h-2.5 w-2.5 rounded-full bg-red-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
          <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
          <span className="ml-3 rounded-md bg-white px-3 py-0.5 text-[11px] text-ink/40">terranova.app/admin</span>
        </div>
        <div className="grid grid-cols-[56px_1fr]">
          <div className="flex flex-col items-center gap-3 bg-brand-900 py-4">
            <span className="h-7 w-7 rounded-lg bg-lime-soft" />
            {Array.from({ length: 6 }).map((_, i) => (
              <span key={i} className={`h-6 w-6 rounded-md ${i === 0 ? 'bg-white/25' : 'bg-white/10'}`} />
            ))}
          </div>
          <div className="p-4 sm:p-5">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['Revenue', '₹52.3k'],
                ['Bookings', '450'],
                ['Stations', '7/8'],
                ['Points free', '22'],
              ].map(([k, v]) => (
                <div key={k} className="rounded-xl border border-line p-3">
                  <p className="text-[10px] uppercase tracking-wide text-ink/45">{k}</p>
                  <p className="mt-1 font-display text-lg font-bold">{v}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 rounded-xl border border-line p-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold">Revenue · last 12 days</p>
                <Bell className="h-3.5 w-3.5 text-ink/30" />
              </div>
              <div className="mt-3 flex h-28 items-end gap-1.5">
                {bars.map((h, i) => (
                  <span key={i} className={`flex-1 rounded-t-[4px] ${i === bars.length - 1 ? 'bg-lime-bright' : 'bg-brand-600'}`} style={{ height: `${h}%` }} />
                ))}
              </div>
            </div>
            <div className="mt-3 space-y-2">
              {[
                ['Aryan · Andheri P2', 'Confirmed', 'bg-blue-50 text-blue-700'],
                ['Priya · Koregaon P1', 'Completed', 'bg-emerald-50 text-emerald-700'],
              ].map(([a, b, c]) => (
                <div key={a} className="flex items-center justify-between rounded-lg bg-paper px-3 py-2 text-xs">
                  <span className="font-medium">{a}</span>
                  <span className={`rounded-full px-2 py-0.5 font-semibold ${c}`}>{b}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- App */

function StoreBadge({ icon: Icon, small, big }) {
  return (
    <span
      role="img"
      aria-label={`${small} ${big} (coming soon)`}
      title="Coming soon"
      className="inline-flex cursor-default items-center gap-3 rounded-2xl bg-ink px-5 py-3 text-white ring-1 ring-white/10 transition hover:bg-black"
    >
      <Icon className="h-7 w-7" />
      <span className="text-left leading-tight">
        <span className="block text-[10px] uppercase tracking-wider text-white/60">{small}</span>
        <span className="block font-display text-lg font-semibold">{big}</span>
      </span>
    </span>
  )
}

export function AppSection() {
  return (
    <section id="app" className="scroll-mt-20 overflow-hidden py-12 lg:py-16">
      <div className="container-x">
        <div className="reveal relative overflow-hidden rounded-[36px] bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 px-6 py-16 text-white sm:px-12 lg:px-16 lg:py-20">
          <div className="pointer-events-none absolute -right-24 -top-24 h-96 w-96 rounded-full bg-lime-soft/20 blur-3xl" />
          <svg className="pointer-events-none absolute inset-0 h-full w-full opacity-20" aria-hidden="true">
            <defs>
              <pattern id="app-dots" width="22" height="22" patternUnits="userSpaceOnUse">
                <circle cx="2" cy="2" r="1.2" fill="#B6F09C" />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#app-dots)" />
          </svg>

          <div className="relative grid items-center gap-14 lg:grid-cols-2">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full border border-lime-soft/30 bg-lime-soft/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-lime-soft">
                The TERRANOVA app
              </span>
              <h2 className="mt-5 text-4xl font-bold sm:text-5xl">Your charging co-pilot, in your pocket.</h2>
              <p className="mt-5 max-w-lg text-lg text-white/70">
                Browse the live map, lock a slot, pay with UPI and track your session — all from one beautifully simple app for Android
                and iOS.
              </p>
              <ul className="mt-8 grid gap-3 text-white/85 sm:grid-cols-2">
                {['Nearest stations first', 'Slot timeline per charger', 'Instant mock-pay checkout', 'Ratings & complaints'].map((t) => (
                  <li key={t} className="flex items-center gap-2.5 text-sm">
                    <span className="h-1.5 w-1.5 rounded-full bg-lime-bright" /> {t}
                  </li>
                ))}
              </ul>
              <div className="mt-10 flex flex-wrap gap-3">
                <StoreBadge icon={Apple} small="Download on the" big="App Store" />
                <StoreBadge icon={Play} small="Get it on" big="Google Play" />
              </div>
              <p className="mt-3 text-xs text-white/50">Store listings coming soon · MVP available via Expo.</p>
            </div>

            <div className="relative flex justify-center gap-6">
              <PhoneMockup variant="booking" className="relative z-10" />
              <PhoneMockup variant="map" className="absolute left-[58%] top-14 hidden scale-90 opacity-90 xl:block" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- FAQ */

const FAQS = [
  {
    q: 'How do I book a charging slot?',
    a: 'Open the TERRANOVA app, pick a station on the map, choose a charging point, a start time and a duration between 30 minutes and 4 hours (in 15-minute steps). Confirm and pay — your slot is reserved instantly.',
  },
  {
    q: 'How is the price calculated?',
    a: 'Each station sets a transparent per-hour rate. Your booking amount is simply the hourly price × your booked duration, shown before you pay. No hidden fees.',
  },
  {
    q: 'Which payment methods are supported?',
    a: 'UPI, debit/credit cards and wallets. Every payment gets a unique transaction reference and appears in your booking history.',
  },
  {
    q: 'Can I cancel a booking?',
    a: 'Yes. You can cancel any pending or confirmed booking up to 30 minutes before its start time. If you already paid, the amount is refunded automatically.',
  },
  {
    q: 'What happens if I don’t pay right away?',
    a: 'Unpaid reservations are held for 15 minutes so others aren’t blocked from the charger. After that the slot is released automatically.',
  },
  {
    q: 'Which connectors does TERRANOVA support?',
    a: 'Our network supports CCS2, CHAdeMO, Type 2, GB/T, Bharat AC-001 and Bharat DC-001 — filter by connector in the app to find a compatible charger.',
  },
  {
    q: 'I run charging stations. Can I join?',
    a: 'Absolutely. Operators get access to the TERRANOVA admin console for station management, live bookings, revenue reports and customer support. Get in touch below.',
  },
]

export function Faq() {
  const [open, setOpen] = useState(0)
  return (
    <section id="faq" className="scroll-mt-20 py-24 lg:py-32">
      <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.4fr]">
        <div className="reveal">
          <span className="eyebrow">FAQ</span>
          <h2 className="mt-5 text-4xl font-bold text-brand-900 sm:text-5xl">Questions, answered.</h2>
          <p className="mt-5 text-lg text-ink/65">Can&apos;t find what you&apos;re looking for? Our support team replies within one business day.</p>
          <p className="mt-6 flex items-center gap-2 text-sm font-semibold text-brand-700">
            <Mail className="h-4 w-4" /> support@terranova.com
          </p>
        </div>
        <div className="reveal divide-y divide-line overflow-hidden rounded-3xl border border-line bg-white">
          {FAQS.map((f, i) => {
            const isOpen = open === i
            return (
              <div key={f.q}>
                <button
                  className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left"
                  onClick={() => setOpen(isOpen ? -1 : i)}
                  aria-expanded={isOpen}
                >
                  <span className="font-semibold text-ink">{f.q}</span>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full transition ${
                      isOpen ? 'rotate-180 bg-brand-600 text-white' : 'bg-paper text-ink/60'
                    }`}
                  >
                    <ChevronDown className="h-4 w-4" />
                  </span>
                </button>
                <div className={`grid transition-all duration-300 ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
                  <div className="overflow-hidden">
                    <p className="px-6 pb-6 leading-relaxed text-ink/65">{f.a}</p>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- CTA + Footer */

export function CtaBand() {
  return (
    <section className="pb-24">
      <div className="container-x">
        <div className="reveal relative overflow-hidden rounded-[32px] bg-lime-soft px-6 py-14 sm:px-12 lg:flex lg:items-center lg:justify-between lg:gap-10">
          <svg className="pointer-events-none absolute -right-10 -top-10 h-72 w-72 text-brand-600/10" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M22.4 2 8 23h9.6l-3 15 15-21.6h-10z" fill="currentColor" />
          </svg>
          <div className="relative max-w-2xl">
            <h2 className="text-3xl font-bold text-brand-900 sm:text-4xl">Your next charge is already waiting.</h2>
            <p className="mt-3 text-lg text-brand-800/75">Join thousands of EV drivers who plan their stops instead of hunting for plugs.</p>
          </div>
          <div className="relative mt-8 flex flex-col gap-3 sm:flex-row lg:mt-0">
            <Link to="/register" className="btn bg-brand-800 px-6 py-3.5 text-base text-white hover:bg-brand-900">
              Create free account
            </Link>
            <a href="#stations" className="btn border border-brand-800/20 bg-white/50 px-6 py-3.5 text-base text-brand-900 hover:bg-white">
              <MapPin className="h-4 w-4" /> Find a station
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}

const YEAR = new Date().getFullYear()

export function Footer() {
  const cols = [
    { title: 'Product', links: [['Features', '#features'], ['How it works', '#how-it-works'], ['Stations', '#stations'], ['Mobile app', '#app'], ['Book a charge', '/app/stations']] },
    { title: 'Account', links: [['Log in', '/login'], ['Sign up', '/register'], ['My bookings', '/app/bookings']] },
    { title: 'Operators', links: [['Admin console', '/login?mode=admin'], ['Station management', '#operators'], ['Reports', '#operators']] },
    { title: 'Support', links: [['FAQ', '#faq'], ['Contact', '#faq']] },
  ]
  return (
    <footer className="bg-brand-950 text-white">
      <div className="container-x grid gap-12 py-16 sm:grid-cols-2 md:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
        <div>
          <Logo light />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
            Smart EV charging & station management. Charge Smart. Travel Further.
          </p>
          <div className="mt-6 space-y-2 text-sm text-white/60">
            <p className="flex items-center gap-2">
              <Mail className="h-4 w-4 text-lime-soft" /> hello@terranova.com
            </p>
            <p className="flex items-center gap-2">
              <Phone className="h-4 w-4 text-lime-soft" /> +91 98765 43210
            </p>
          </div>
        </div>
        {cols.map((c) => (
          <div key={c.title}>
            <p className="text-sm font-semibold text-white">{c.title}</p>
            <ul className="mt-4 space-y-2.5">
              {c.links.map(([label, href]) => (
                <li key={label}>
                  {href.startsWith('/') ? (
                    <Link to={href} className="text-sm text-white/55 transition hover:text-lime-soft">
                      {label}
                    </Link>
                  ) : (
                    <a href={href} className="text-sm text-white/55 transition hover:text-lime-soft">
                      {label}
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="container-x flex flex-col items-center justify-between gap-2 py-6 text-xs text-white/40 sm:flex-row">
          <p>© {YEAR} TERRANOVA. All rights reserved.</p>
          <p>Map data © OpenStreetMap contributors</p>
        </div>
      </div>
    </footer>
  )
}

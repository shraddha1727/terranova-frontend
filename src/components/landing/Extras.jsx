import { Link } from 'react-router-dom'
import { BadgeCheck, Check, FileText, IndianRupee, PlugZap, QrCode, ShieldCheck, Smartphone, Wallet, Zap } from 'lucide-react'

/* ---------------------------------------------------------------- animated charging graphic */

/** Car ← cable ← charger, with energy flowing and a filling battery. Pure SVG + CSS (motion-safe). */
export function ChargingGraphic({ className = '' }) {
  return (
    <div className={`rounded-2xl border border-line bg-white/95 p-4 shadow-lift backdrop-blur ${className}`}>
      <div className="flex items-center justify-between">
        <p className="text-xs font-semibold text-ink/60">Live session · P2 CCS2</p>
        <span className="flex items-center gap-1.5 rounded-full bg-lime-soft/60 px-2 py-0.5 text-[10px] font-bold text-brand-800">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-600 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-600" />
          </span>
          60 kW
        </span>
      </div>
      <svg viewBox="0 0 260 90" className="mt-2 w-[230px]" aria-hidden="true">
        {/* charger */}
        <rect x="6" y="14" width="34" height="62" rx="7" fill="#1E5B4F" />
        <rect x="12" y="22" width="22" height="14" rx="3" fill="#B6F09C" opacity=".9" />
        <path d="M24 44 19 53h4l-2 7 6-9h-4z" fill="#B6F09C" />
        {/* cable */}
        <path id="cable" d="M40 60 C80 92 120 30 168 58" fill="none" stroke="#123A33" strokeWidth="4" strokeLinecap="round" />
        <path d="M40 60 C80 92 120 30 168 58" fill="none" stroke="#7ED957" strokeWidth="3" strokeLinecap="round" className="energy-flow" />
        {/* car */}
        <path d="M160 62 l10-20 c3-6 8-9 15-9 h34 c7 0 12 3 16 9 l10 14 h6 c4 0 6 3 6 6 v8 h-97 z" fill="#2A7262" />
        <path d="M178 46 c2-4 5-6 9-6 h28 c4 0 7 2 9 5 l6 9 h-58 z" fill="#d5e9e2" />
        <circle cx="182" cy="72" r="9" fill="#0f1a17" />
        <circle cx="182" cy="72" r="4" fill="#e3e7e1" />
        <circle cx="236" cy="72" r="9" fill="#0f1a17" />
        <circle cx="236" cy="72" r="4" fill="#e3e7e1" />
      </svg>
      <div className="mt-2 flex items-center gap-2">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-paper ring-1 ring-inset ring-line">
          <div className="charge-fill h-full w-full rounded-full bg-gradient-to-r from-brand-500 to-lime-bright" />
        </div>
        <span className="text-xs font-bold tabular-nums text-brand-800">78%</span>
      </div>
    </div>
  )
}

/* ---------------------------------------------------------------- trust marquee */

const TRUST = [
  [ShieldCheck, 'Razorpay-secured payments'],
  [Smartphone, 'UPI · Cards · Netbanking'],
  [Wallet, 'Instant wallet refunds'],
  [FileText, 'GST invoices on every charge'],
  [QrCode, 'QR check-in at the charger'],
  [PlugZap, 'CCS2 · CHAdeMO · Type 2 · Bharat DC'],
  [BadgeCheck, 'Guaranteed, conflict-free slots'],
  [Zap, 'Live charging progress'],
]

export function TrustStrip() {
  const row = [...TRUST, ...TRUST]
  return (
    <section aria-label="Why drivers trust TERRANOVA" className="overflow-hidden border-y border-line bg-white py-5">
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 z-10 w-16 bg-gradient-to-r from-white to-transparent" />
        <div className="pointer-events-none absolute inset-y-0 right-0 z-10 w-16 bg-gradient-to-l from-white to-transparent" />
        <ul className="animate-marquee flex w-max gap-10 px-4">
          {row.map(([Icon, label], i) => (
            <li key={i} aria-hidden={i >= TRUST.length} className="flex items-center gap-2.5 whitespace-nowrap text-sm font-medium text-ink/60">
              <Icon className="h-4 w-4 text-brand-500" /> {label}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}

/* ---------------------------------------------------------------- pricing */

const PLANS = [
  {
    name: 'Pay per slot',
    price: 'From ₹100',
    unit: '/ hour',
    blurb: 'Book exactly the time you need. Station price shown before you pay.',
    features: ['30 min – 4 h slots', 'Free cancellation up to 30 min before', 'GST invoice included'],
    cta: ['Find a station', '/app/stations'],
  },
  {
    name: 'Terranova Wallet',
    price: '₹0',
    unit: 'fees',
    blurb: 'Top up once, pay in one tap. Refunds land back instantly.',
    features: ['Top up from ₹100', 'One-tap checkout', 'Instant refunds on cancellation'],
    cta: ['Create free account', '/register'],
    featured: true,
  },
  {
    name: 'Operators & fleets',
    price: 'Custom',
    unit: '',
    blurb: 'Run your own chargers on the TERRANOVA network with the admin console.',
    features: ['Live sessions & QR check-in', 'Revenue & utilization reports', 'Customer support desk'],
    cta: ['Open admin console', '/login?mode=admin'],
  },
]

export function Pricing() {
  return (
    <section id="pricing" className="scroll-mt-20 py-24 lg:py-32">
      <div className="container-x">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="eyebrow">Transparent pricing</span>
          <h2 className="mt-5 text-4xl font-bold text-brand-900 sm:text-5xl">No memberships. No surprises.</h2>
          <p className="mt-5 text-lg text-ink/65">You pay the station&apos;s hourly rate for the slot you book — that&apos;s it.</p>
        </div>
        <div className="mt-14 grid grid-cols-1 gap-5 lg:grid-cols-3">
          {PLANS.map((p, i) => (
            <article
              key={p.name}
              style={{ '--reveal-delay': `${i * 90}ms` }}
              className={`reveal relative flex flex-col rounded-3xl border p-7 transition duration-300 hover:-translate-y-1 ${
                p.featured ? 'border-brand-700 bg-brand-800 text-white shadow-lift' : 'border-line bg-white hover:shadow-lift'
              }`}
            >
              {p.featured && (
                <span className="absolute -top-3 left-7 rounded-full bg-lime-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-brand-900">Most popular</span>
              )}
              <h3 className={`text-lg font-bold ${p.featured ? 'text-lime-soft' : 'text-ink'}`}>{p.name}</h3>
              <p className="mt-4 flex items-baseline gap-1.5">
                <span className="font-display text-4xl font-bold">{p.price}</span>
                <span className={p.featured ? 'text-white/60' : 'text-ink/50'}>{p.unit}</span>
              </p>
              <p className={`mt-3 text-sm leading-relaxed ${p.featured ? 'text-white/70' : 'text-ink/65'}`}>{p.blurb}</p>
              <ul className="mt-6 space-y-2.5 text-sm">
                {p.features.map((f) => (
                  <li key={f} className="flex items-center gap-2.5">
                    <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${p.featured ? 'bg-lime-soft text-brand-900' : 'bg-brand-50 text-brand-600'}`}>
                      <Check className="h-3 w-3" />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link to={p.cta[1]} className={`mt-8 ${p.featured ? 'btn-lime' : 'btn-outline'} py-3`}>
                {p.cta[0]}
              </Link>
            </article>
          ))}
        </div>
        <p className="reveal mt-6 flex items-center justify-center gap-1.5 text-center text-xs text-ink/50">
          <IndianRupee className="h-3.5 w-3.5" /> Prices are set per station and include GST.
        </p>
      </div>
    </section>
  )
}

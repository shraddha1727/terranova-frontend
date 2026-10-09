import { CalendarClock, CreditCard, History, LifeBuoy, Map, Radio, Search, CalendarCheck, Wallet, PlugZap } from 'lucide-react'

const FEATURES = [
  {
    icon: Map,
    title: 'Map-based discovery',
    text: 'Every TERRANOVA station on an open, fast map. Filter by connector, power and price — and get directions in one tap.',
  },
  {
    icon: Radio,
    title: 'Real-time availability',
    text: 'Live status for every charging point, so you know a charger is free before you leave — not after you arrive.',
  },
  {
    icon: CalendarClock,
    title: 'Slot booking',
    text: 'Reserve 30 minutes to 4 hours on the exact point you want. Conflict-free scheduling means your slot is truly yours.',
  },
  {
    icon: CreditCard,
    title: 'Secure payments',
    text: 'Pay with UPI, card or wallet. Transparent per-hour pricing, instant receipts and automatic refunds on cancellation.',
  },
  {
    icon: History,
    title: 'Booking history',
    text: 'Upcoming and past sessions, spend and receipts in one timeline — perfect for fleets and expense reports.',
  },
  {
    icon: LifeBuoy,
    title: 'Feedback & support',
    text: 'Rate stations, raise complaints and track their resolution. Operators respond directly inside the app.',
  },
]

export function Features() {
  return (
    <section id="features" className="scroll-mt-20 py-24 lg:py-32">
      <div className="container-x">
        <div className="reveal mx-auto max-w-2xl text-center">
          <span className="eyebrow">Features</span>
          <h2 className="mt-5 text-4xl font-bold text-brand-900 sm:text-5xl">Everything between you and a full battery.</h2>
          <p className="mt-5 text-lg text-ink/65">One app for discovering, reserving and paying for EV charging — designed for drivers who&apos;d rather be driving.</p>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }, i) => (
            <article
              key={title}
              style={{ '--reveal-delay': `${(i % 3) * 90}ms` }}
              className="reveal group relative overflow-hidden rounded-3xl border border-line bg-white p-7 transition duration-300 hover:-translate-y-1 hover:border-brand-200 hover:shadow-lift"
            >
              <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-lime-soft/0 blur-2xl transition duration-500 group-hover:bg-lime-soft/60" />
              <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-lime-soft transition group-hover:scale-105">
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="relative mt-6 text-xl font-bold text-ink">{title}</h3>
              <p className="relative mt-2.5 leading-relaxed text-ink/65">{text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  )
}

const STEPS = [
  { icon: Search, title: 'Find', text: 'Open the map and spot nearby stations with live free-point counts.' },
  { icon: CalendarCheck, title: 'Book', text: 'Pick a charging point, a start time and how long you need it.' },
  { icon: Wallet, title: 'Pay', text: 'Confirm with UPI, card or wallet. Your slot is locked instantly.' },
  { icon: PlugZap, title: 'Charge', text: 'Arrive, plug in and go. Rate the station when you’re done.' },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" className="scroll-mt-20 bg-brand-900 py-24 text-white lg:py-32">
      <div className="container-x">
        <div className="reveal flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-lime-soft/30 bg-lime-soft/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-lime-soft">
              How it works
            </span>
            <h2 className="mt-5 text-4xl font-bold sm:text-5xl">From empty to on-the-road in four steps.</h2>
          </div>
          <p className="max-w-md text-lg text-white/60">No memberships, no RFID cards, no waiting in line for a charger that might be broken.</p>
        </div>

        <ol className="relative mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          <div className="absolute left-0 right-0 top-[52px] hidden h-px bg-gradient-to-r from-transparent via-lime-soft/40 to-transparent lg:block" />
          {STEPS.map(({ icon: Icon, title, text }, i) => (
            <li key={title} style={{ '--reveal-delay': `${i * 110}ms` }} className="reveal relative rounded-3xl border border-white/10 bg-white/[0.04] p-7 backdrop-blur transition hover:bg-white/[0.07]">
              <div className="flex items-center justify-between">
                <span className="relative flex h-12 w-12 items-center justify-center rounded-2xl bg-lime-soft text-brand-900">
                  <Icon className="h-6 w-6" />
                </span>
                <span className="font-display text-5xl font-bold text-white/10">0{i + 1}</span>
              </div>
              <h3 className="mt-6 text-2xl font-bold">{title}</h3>
              <p className="mt-2 leading-relaxed text-white/60">{text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

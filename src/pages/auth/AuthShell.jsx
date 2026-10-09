import { Link } from 'react-router-dom'
import { ArrowLeft, BatteryCharging, CalendarCheck, MapPin, ShieldCheck } from 'lucide-react'
import Logo from '../../components/Logo'

const POINTS = {
  user: [
    { icon: MapPin, text: 'Live map of every TERRANOVA charger' },
    { icon: CalendarCheck, text: 'Reserve a guaranteed slot in seconds' },
    { icon: BatteryCharging, text: 'Pay with UPI, card or wallet' },
  ],
  admin: [
    { icon: ShieldCheck, text: 'Stations, points and pricing' },
    { icon: CalendarCheck, text: 'Bookings, payments and refunds' },
    { icon: BatteryCharging, text: 'Revenue and utilization reports' },
  ],
}

/** Two-column auth layout: brand panel (desktop) + form column. */
export default function AuthShell({ mode = 'user', title, children }) {
  return (
    <div className="grid grid-cols-1 min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <div className="relative hidden overflow-hidden bg-brand-900 p-12 text-white lg:flex lg:flex-col">
        <div className="absolute -right-32 -top-32 h-[480px] w-[480px] rounded-full bg-lime-soft/15 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 h-[420px] w-[420px] rounded-full bg-brand-500/30 blur-3xl" />
        <Link to="/" className="relative">
          <Logo light />
        </Link>
        <div className="relative mt-auto max-w-md">
          <h1 className="text-4xl font-bold leading-tight">{title}</h1>
          <ul className="mt-8 space-y-4">
            {POINTS[mode === 'admin' ? 'admin' : 'user'].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-white/75">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-white/10 text-lime-soft">
                  <Icon className="h-[18px] w-[18px]" />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <p className="relative mt-16 text-xs text-white/40">Charge Smart. Travel Further.</p>
      </div>

      <div className="flex flex-col px-5 py-6 sm:px-12">
        <div className="flex items-center justify-between">
          <Link to="/" className="lg:hidden">
            <Logo />
          </Link>
          <Link to="/" className="ml-auto inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
            <ArrowLeft className="h-4 w-4" /> Back to site
          </Link>
        </div>
        <div className="mx-auto my-auto w-full max-w-md py-10">{children}</div>
      </div>
    </div>
  )
}

export function FormAlert({ children, tone = 'error' }) {
  if (!children) return null
  const cls = tone === 'info' ? 'border-brand-200 bg-brand-50 text-brand-800' : 'border-red-200 bg-red-50 text-red-800'
  return (
    <div role="alert" className={`mt-6 rounded-xl border p-3.5 text-sm ${cls}`}>
      {children}
    </div>
  )
}

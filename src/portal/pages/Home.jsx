import { Link } from 'react-router-dom'
import { ArrowRight, BatteryCharging, CalendarCheck, CreditCard, LocateFixed, MapPin, Wallet, Zap } from 'lucide-react'
import { publicApi, userApi } from '../../lib/api'
import { useAuth } from '../../lib/contexts'
import { useAsync } from '../../lib/useAsync'
import { useGeolocation } from '../../lib/useGeolocation'
import { useNow } from '../../lib/useNow'
import { formatINR, formatNumber } from '../../lib/format'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { BookingCard, Countdown, StationCard } from '../components'
import { ACTIVE_STATUSES, isPayable, payDeadline } from '../bookingRules'

function greeting(h) {
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export default function Home() {
  const { user } = useAuth()
  const now = useNow(1000)
  const geo = useGeolocation()
  const bookings = useAsync(() => userApi.myBookings('all'))
  const payments = useAsync(() => userApi.myPayments())
  const coordsKey = geo.coords ? `${geo.coords.lat},${geo.coords.lng}` : ''
  const stations = useAsync(() => publicApi.stations(geo.coords ? { lat: geo.coords.lat, lng: geo.coords.lng } : {}), coordsKey)

  const all = Array.isArray(bookings.data) ? bookings.data : []
  const activeSession = all.find((b) => b.status === 'CHARGING') || all.find((b) => b.status === 'CHECKED_IN') || null
  const upcoming = all
    .filter((b) => ACTIVE_STATUSES.includes(b.status) && new Date(b.endTime).getTime() > now)
    .sort((a, b) => new Date(a.startTime) - new Date(b.startTime))
  const next = upcoming.find((b) => b.status === 'CONFIRMED' || isPayable(b, now)) || null
  const pays = Array.isArray(payments.data) ? payments.data : []
  const spent = pays.filter((p) => p.status === 'SUCCESS').reduce((a, p) => a + (Number(p.amount) || 0), 0)
  const featured = (Array.isArray(stations.data) ? stations.data : []).filter((s) => s.status === 'ACTIVE').slice(0, 4)

  return (
    <div className="space-y-8">
      {activeSession && (
        <Link
          to={`/app/bookings/${activeSession.id}/session`}
          className="group flex flex-wrap items-center gap-4 rounded-2xl border border-lime-bright/60 bg-lime-soft/40 p-4 transition hover:bg-lime-soft/60"
        >
          <span className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-700 text-lime-soft">
            {activeSession.status === 'CHARGING' && <span className="absolute inset-0 animate-pulse-ring rounded-xl bg-lime-bright/50" />}
            <BatteryCharging className="relative h-5 w-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-semibold text-brand-900">
              {activeSession.status === 'CHARGING'
                ? `Charging now at ${activeSession.stationName}${activeSession.session?.currentSocPercent != null ? ` · ${Math.round(activeSession.session.currentSocPercent)}%` : ''}`
                : `You're checked in at ${activeSession.stationName}`}
            </span>
            <span className="block text-sm text-brand-800/70">
              {activeSession.status === 'CHARGING' ? 'Tap to watch your live session.' : 'Plug in and start your charging session.'}
            </span>
          </span>
          <span className="btn-primary btn-sm">
            {activeSession.status === 'CHARGING' ? 'View live' : 'Start charging'} <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
          </span>
        </Link>
      )}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-6 text-white sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-lime-soft/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="text-sm text-lime-soft">{greeting(new Date(now).getHours())},</p>
            <h1 className="mt-1 text-3xl font-bold sm:text-4xl">{user?.name?.split(' ')[0] || 'Driver'}</h1>
            <p className="mt-2 max-w-md text-white/70">
              {user?.vehicleType ? `Ready to top up your ${user.vehicleType}?` : 'Ready for your next charge?'} Find a free charger and lock your slot in seconds.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link to="/app/stations" className="btn-lime px-5 py-3">
              <Zap className="h-4 w-4 fill-current" /> Book a charge
            </Link>
            <Link to="/app/bookings" className="btn border border-white/20 px-5 py-3 text-white hover:bg-white/10">
              My bookings
            </Link>
          </div>
        </div>
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section>
          <h2 className="mb-3 font-display text-lg font-bold">Your next charge</h2>
          {bookings.loading && !bookings.data ? (
            <Skeleton className="h-36 w-full" />
          ) : bookings.error && !bookings.data ? (
            <div className="card">
              <ErrorState message={bookings.error} onRetry={bookings.reload} />
            </div>
          ) : next ? (
            <BookingCard
              booking={next}
              to={`/app/bookings/${next.id}`}
              footer={
                next.status === 'PENDING_PAYMENT' ? (
                  <>
                    <span className="mr-auto text-xs font-medium text-amber-700">
                      Slot held for <Countdown ms={payDeadline(next) - now} />
                    </span>
                    <Link to={`/app/pay/${next.id}`} className="btn-primary btn-sm">
                      <CreditCard className="h-3.5 w-3.5" /> Pay now
                    </Link>
                  </>
                ) : (
                  <Link to={`/app/bookings/${next.id}`} className="btn-outline btn-sm">
                    View details <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )
              }
            />
          ) : (
            <div className="card">
              <EmptyState
                icon={CalendarCheck}
                title="No upcoming charges"
                message="Reserve a charger before you leave and skip the queue."
                action={
                  <Link to="/app/stations" className="btn-primary">
                    Find a station
                  </Link>
                }
              />
            </div>
          )}
        </section>

        <section>
          <h2 className="mb-3 font-display text-lg font-bold">At a glance</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <Stat icon={CalendarCheck} label="Bookings" value={bookings.data ? formatNumber(all.length) : '—'} loading={bookings.loading && !bookings.data} />
            <Stat icon={Zap} label="Upcoming" value={bookings.data ? formatNumber(upcoming.length) : '—'} loading={bookings.loading && !bookings.data} />
            <Stat className="col-span-2 sm:col-span-1" icon={Wallet} label="Total spent" value={payments.data ? formatINR(spent) : '—'} loading={payments.loading && !payments.data} />
          </div>
        </section>
      </div>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-lg font-bold">{geo.coords ? 'Stations near you' : 'Featured stations'}</h2>
            {!geo.coords && <p className="text-sm text-ink/55">Share your location to see the closest chargers first.</p>}
          </div>
          <div className="flex gap-2">
            {!geo.coords && (
              <button className="btn-outline btn-sm" onClick={geo.locate} disabled={geo.status === 'locating'}>
                <LocateFixed className="h-3.5 w-3.5" /> {geo.status === 'locating' ? 'Locating…' : 'Use my location'}
              </button>
            )}
            <Link to="/app/stations" className="btn-ghost btn-sm">
              View map <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
        {geo.status === 'denied' && <p className="mb-3 text-xs text-amber-700">Location permission was denied — showing featured stations instead.</p>}
        {stations.loading && !stations.data ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-28" />
            ))}
          </div>
        ) : stations.error && !stations.data ? (
          <div className="card">
            <ErrorState message={stations.error} onRetry={stations.reload} />
          </div>
        ) : featured.length === 0 ? (
          <div className="card">
            <EmptyState icon={MapPin} title="No stations available right now" />
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {featured.map((s) => (
              <StationCard key={s.id} station={s} to={`/app/stations/${s.id}`} />
            ))}
          </div>
        )}
      </section>
    </div>
  )
}

function Stat({ icon: Icon, label, value, loading, className = '' }) {
  return (
    <div className={`card min-w-0 p-4 ${className}`}>
      <Icon className="h-5 w-5 text-brand-600" />
      {loading ? <Skeleton className="mt-3 h-6 w-16" /> : <p className="mt-2 truncate font-display text-xl font-bold">{value}</p>}
      <p className="text-xs text-ink/55">{label}</p>
    </div>
  )
}

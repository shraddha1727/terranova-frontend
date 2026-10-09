import { Link } from 'react-router-dom'
import { CalendarClock, CheckCircle2, ChevronRight, Clock, IndianRupee, MapPin, Navigation, PlugZap, Star } from 'lucide-react'
import { CONNECTOR_LABELS } from '../lib/constants'
import { formatDate, formatDuration, formatINR, formatTime } from '../lib/format'
import { StatusBadge } from '../components/ui/Feedback'

export function AvailabilityPill({ station: s }) {
  if (s.status && s.status !== 'ACTIVE')
    return (
      <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">
        {s.status === 'MAINTENANCE' ? 'Maintenance' : 'Closed'}
      </span>
    )
  const free = s.availablePoints ?? 0
  const total = s.totalPoints ?? 0
  const tone = free === 0 ? 'bg-red-50 text-red-700' : free / Math.max(total, 1) < 0.4 ? 'bg-amber-50 text-amber-800' : 'bg-lime-soft/60 text-brand-800'
  return (
    <span className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${tone}`} title={`${free} of ${total} points free`}>
      <PlugZap className="h-3 w-3" /> {free}/{total} free
    </span>
  )
}

export function StationCard({ station: s, to, onClick, active, compact }) {
  const Comp = to ? Link : 'button'
  return (
    <Comp
      to={to}
      onClick={onClick}
      className={`block w-full rounded-2xl border bg-white p-4 text-left transition hover:border-brand-300 hover:shadow-soft ${
        active ? 'border-brand-500 ring-2 ring-brand-500/30' : 'border-line'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold text-ink">{s.name}</p>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink/55">
            <MapPin className="h-3 w-3 shrink-0" /> {[s.address, s.city].filter(Boolean).join(', ')}
          </p>
        </div>
        <AvailabilityPill station={s} />
      </div>
      {!compact && (
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink/60">
          <span className="flex items-center gap-1 font-semibold text-ink/80">
            <IndianRupee className="h-3 w-3" />
            {formatINR(s.pricePerHour).replace('₹', '')}/hr
          </span>
          {s.openingHours && (
            <span className="flex items-center gap-1">
              <Clock className="h-3 w-3" /> {s.openingHours}
            </span>
          )}
          {s.ratingCount > 0 && (
            <span className="flex items-center gap-1">
              <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {Number(s.averageRating).toFixed(1)} ({s.ratingCount})
            </span>
          )}
          {s.distanceKm != null && (
            <span className="flex items-center gap-1 font-semibold text-brand-700">
              <Navigation className="h-3 w-3" /> {Number(s.distanceKm).toFixed(1)} km
            </span>
          )}
        </div>
      )}
    </Comp>
  )
}

/** Date tile + details; used in lists and on Home. */
export function BookingCard({ booking: b, footer, to }) {
  const d = new Date(b.startTime)
  const body = (
    <div className="flex gap-4">
      <div className="flex w-14 shrink-0 flex-col items-center justify-center rounded-2xl bg-brand-600 py-2 text-white">
        <span className="text-[10px] font-semibold uppercase tracking-wider text-lime-soft">
          {Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('en-IN', { month: 'short' })}
        </span>
        <span className="font-display text-2xl font-bold leading-none">{Number.isNaN(d.getTime()) ? '–' : d.getDate()}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="truncate font-semibold text-ink">{b.stationName}</p>
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge status={b.status} />
            {b.paymentStatus && b.paymentStatus !== 'PENDING' && <StatusBadge status={b.paymentStatus} />}
          </div>
        </div>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink/60">
          <span className="flex items-center gap-1">
            <CalendarClock className="h-3.5 w-3.5" />
            {formatDate(b.startTime)} · {formatTime(b.startTime)} – {formatTime(b.endTime)}
          </span>
        </p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-ink/50">
          <span>
            {b.pointNumber} · {CONNECTOR_LABELS[b.connectorType] || b.connectorType}
          </span>
          <span>{formatDuration(b.durationMinutes)}</span>
          <span className="font-semibold text-ink/80">{formatINR(b.amount)}</span>
        </p>
      </div>
      {to && <ChevronRight className="hidden h-5 w-5 shrink-0 self-center text-ink/30 sm:block" />}
    </div>
  )
  return (
    <div className="card overflow-hidden">
      {to ? (
        <Link to={to} className="block p-4 transition hover:bg-brand-50/40">
          {body}
        </Link>
      ) : (
        <div className="p-4">{body}</div>
      )}
      {footer && <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line bg-paper/50 px-4 py-3">{footer}</div>}
    </div>
  )
}

export function Countdown({ ms }) {
  const total = Math.max(0, Math.floor(ms / 1000))
  const m = String(Math.floor(total / 60)).padStart(2, '0')
  const s = String(total % 60).padStart(2, '0')
  return (
    <span className="font-mono tabular-nums">
      {m}:{s}
    </span>
  )
}

/** Shared 4-step indicator for the booking flow. */
export function BookingProgress({ step }) {
  const steps = ['Station', 'Slot', 'Payment', 'Confirmed']
  return (
    <ol className="flex items-center gap-1.5 sm:gap-3" aria-label="Booking progress">
      {steps.map((s, i) => {
        const n = i + 1
        const done = n < step
        const current = n === step
        return (
          <li key={s} className="flex flex-1 items-center gap-1.5 sm:gap-3" aria-current={current ? 'step' : undefined}>
            <span
              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold transition ${
                done ? 'bg-brand-600 text-lime-soft' : current ? 'bg-lime-soft text-brand-900 ring-4 ring-lime-soft/40' : 'bg-white text-ink/40 ring-1 ring-line'
              }`}
            >
              {done ? <CheckCircle2 className="h-4 w-4" /> : n}
            </span>
            <span className={`hidden text-sm font-semibold sm:inline ${current ? 'text-ink' : done ? 'text-brand-700' : 'text-ink/40'}`}>{s}</span>
            {n < steps.length && <span className={`h-0.5 flex-1 rounded-full ${done ? 'bg-brand-500' : 'bg-line'}`} />}
          </li>
        )
      })}
    </ol>
  )
}

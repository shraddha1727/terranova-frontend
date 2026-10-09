import { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { AlertTriangle, ArrowLeft, CalendarDays, Clock, PlugZap, RefreshCw, Timer } from 'lucide-react'
import { errorMessage, publicApi, userApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useNow } from '../../lib/useNow'
import { useToast } from '../../lib/contexts'
import { CONNECTOR_LABELS } from '../../lib/constants'
import { formatDuration, formatINR, isoDate } from '../../lib/format'
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Feedback'
import { BookingProgress } from '../components'

const SLOT = 30
const MIN_DUR = 30
const MAX_DUR = 240
const STEP = 15
const QUICK = [30, 60, 90, 120, 180, 240]
const LEAD_MS = 5 * 60 * 1000

const pad = (n) => String(n).padStart(2, '0')
const hhmm = (mins) => `${pad(Math.floor(mins / 60))}:${pad(mins % 60)}`
const label12 = (mins) => {
  const h = Math.floor(mins / 60) % 24
  const m = mins % 60
  return `${((h + 11) % 12) + 1}:${pad(m)} ${h < 12 ? 'AM' : 'PM'}`
}
const at = (day, mins) => new Date(day.getFullYear(), day.getMonth(), day.getDate(), 0, mins)

/** "06:00-23:00" → [360, 1380]; anything else (24x7, malformed, overnight) → whole day. */
function parseHours(h) {
  const m = /^(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})$/.exec(String(h || '').trim())
  if (!m) return [0, 1440]
  const open = +m[1] * 60 + +m[2]
  let close = +m[3] * 60 + +m[4]
  if (close === 0 || (m[3] === '23' && m[4] === '59')) close = 1440
  if (close <= open) return [0, 1440]
  return [open, close]
}

function buildDays() {
  const t = new Date()
  return Array.from({ length: 7 }, (_, i) => new Date(t.getFullYear(), t.getMonth(), t.getDate() + i))
}

export default function Book() {
  const { stationId } = useParams()
  const [search] = useSearchParams()
  const navigate = useNavigate()
  const toast = useToast()
  const now = useNow(30000)
  const [days] = useState(buildDays)

  const station = useAsync(() => publicApi.station(stationId), stationId)
  const points = useAsync(() => publicApi.points(stationId), stationId)

  const [pickedPoint, setPickedPoint] = useState(search.get('point'))
  const [dayIdx, setDayIdx] = useState(0)
  const [start, setStart] = useState(null) // minutes from midnight
  const [duration, setDuration] = useState(60)
  const [availNonce, setAvailNonce] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [conflict, setConflict] = useState('')

  const s = station.data
  const pts = Array.isArray(points.data) ? points.data : []
  const usable = pts.filter((p) => p.status !== 'OUT_OF_SERVICE')
  const point =
    usable.find((p) => p.id === pickedPoint) || usable.find((p) => p.status === 'AVAILABLE') || usable[0] || null
  const day = days[dayIdx]
  const date = isoDate(day)

  const avail = useAsync(
    () => (point ? publicApi.availability(point.id, date) : Promise.resolve({ booked: [] })),
    `${point?.id}-${date}-${availNonce}`,
  )
  const booked = useMemo(
    () =>
      (avail.data?.booked || [])
        .map((b) => ({ s: new Date(b.startTime).getTime(), e: new Date(b.endTime).getTime() }))
        .filter((b) => !Number.isNaN(b.s) && !Number.isNaN(b.e)),
    [avail.data],
  )

  const [open, close] = parseHours(s?.openingHours)
  const overlaps = (a, b) => booked.some((x) => a < x.e && x.s < b)

  const slots = useMemo(() => {
    const out = []
    for (let m = Math.ceil(open / SLOT) * SLOT; m + MIN_DUR <= close; m += SLOT) {
      const a = at(day, m).getTime()
      const past = a < now + LEAD_MS
      const taken = overlaps(a, a + MIN_DUR * 60000)
      out.push({ m, past, taken, disabled: past || taken })
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, close, day, now, booked])

  /** Longest duration (multiple of 15) that fits from `start` without clashing or passing closing time. */
  const maxFor = (m) => {
    if (m == null) return MAX_DUR
    const a = at(day, m).getTime()
    let limit = Math.min(MAX_DUR, close - m)
    for (const b of booked) if (b.s >= a) limit = Math.min(limit, Math.floor((b.s - a) / 60000))
    return Math.max(0, Math.floor(limit / STEP) * STEP)
  }
  const maxDur = maxFor(start)
  const selectedSlot = slots.find((x) => x.m === start)
  const slotValid = start != null && selectedSlot && !selectedSlot.disabled
  const durValid = duration >= MIN_DUR && duration <= maxDur
  const amount = s ? Math.round(((Number(s.pricePerHour) || 0) * duration) / 60 * 100) / 100 : 0
  const canSubmit = Boolean(s?.status === 'ACTIVE' && point && slotValid && durValid && !submitting)

  const pickSlot = (m) => {
    setConflict('')
    setStart(m)
    const mx = maxFor(m)
    if (duration > mx) setDuration(Math.max(MIN_DUR, mx))
  }
  const changePoint = (id) => {
    setPickedPoint(id)
    setStart(null)
    setConflict('')
  }
  const changeDay = (i) => {
    setDayIdx(i)
    setStart(null)
    setConflict('')
  }

  const submit = async () => {
    if (!canSubmit) return
    setSubmitting(true)
    setConflict('')
    try {
      const b = await userApi.createBooking({ pointId: point.id, startTime: `${date}T${hhmm(start)}:00`, durationMinutes: duration })
      toast.success('Slot reserved! Complete payment within 15 minutes to confirm it.')
      navigate(`/app/pay/${b.id}`)
    } catch (err) {
      if (err?.response?.status === 409) {
        setConflict(`${errorMessage(err, 'Slot already booked')}. Someone just booked an overlapping time — availability has been refreshed, please pick another slot.`)
        setStart(null)
        setAvailNonce((n) => n + 1)
      } else {
        toast.error(errorMessage(err), 'Booking failed')
      }
    } finally {
      setSubmitting(false)
    }
  }

  if ((station.loading && !s) || (points.loading && !points.data))
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  if (!s)
    return (
      <div className="card">
        <ErrorState message={station.error} onRetry={station.reload} />
      </div>
    )

  const groups = [
    ['Morning', slots.filter((x) => x.m < 720)],
    ['Afternoon', slots.filter((x) => x.m >= 720 && x.m < 1020)],
    ['Evening', slots.filter((x) => x.m >= 1020)],
  ].filter(([, list]) => list.length)
  const anyFree = slots.some((x) => !x.disabled)

  return (
    <div>
      <Link to={`/app/stations/${s.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> {s.name}
      </Link>
      <div className="mb-5">
        <BookingProgress step={2} />
      </div>
      <h1 className="text-2xl font-bold sm:text-[28px]">Book a charging slot</h1>
      <p className="mt-1 text-sm text-ink/60">
        {s.name} · {s.city} · open {s.openingHours || 'all day'}
      </p>

      {s.status !== 'ACTIVE' && (
        <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-sm text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> This station is currently {s.status?.toLowerCase()} and not accepting bookings.
        </div>
      )}

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          {/* 1. point */}
          <Step n="1" title="Choose a charging point" icon={PlugZap}>
            {pts.length === 0 ? (
              <EmptyState icon={PlugZap} title="No charging points at this station" />
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {pts.map((p) => {
                  const disabled = p.status === 'OUT_OF_SERVICE'
                  const active = point?.id === p.id
                  return (
                    <button
                      key={p.id}
                      type="button"
                      disabled={disabled}
                      onClick={() => changePoint(p.id)}
                      aria-pressed={active}
                      className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition disabled:cursor-not-allowed disabled:opacity-45 ${
                        active ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-500/25' : 'border-line bg-white hover:border-brand-300'
                      }`}
                    >
                      <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-display text-sm font-bold ${active ? 'bg-brand-600 text-lime-soft' : 'bg-paper text-ink/70'}`}>
                        {p.pointNumber}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold">{CONNECTOR_LABELS[p.connectorType] || p.connectorType}</span>
                        <span className="block text-xs text-ink/50">
                          {Number(p.powerKw)} kW ·{' '}
                          {p.status === 'AVAILABLE' ? 'Available now' : p.status === 'OCCUPIED' ? 'In use now' : 'Out of service'}
                        </span>
                      </span>
                    </button>
                  )
                })}
              </div>
            )}
          </Step>

          {/* 2. date */}
          <Step n="2" title="Pick a date" icon={CalendarDays}>
            <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
              {days.map((d, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => changeDay(i)}
                  aria-pressed={dayIdx === i}
                  className={`flex w-16 shrink-0 flex-col items-center rounded-2xl border py-2.5 transition ${
                    dayIdx === i ? 'border-brand-600 bg-brand-600 text-white' : 'border-line bg-white hover:border-brand-300'
                  }`}
                >
                  <span className={`text-[11px] font-semibold uppercase ${dayIdx === i ? 'text-lime-soft' : 'text-ink/50'}`}>
                    {i === 0 ? 'Today' : d.toLocaleDateString('en-IN', { weekday: 'short' })}
                  </span>
                  <span className="font-display text-xl font-bold">{d.getDate()}</span>
                  <span className={`text-[11px] ${dayIdx === i ? 'text-white/70' : 'text-ink/45'}`}>{d.toLocaleDateString('en-IN', { month: 'short' })}</span>
                </button>
              ))}
            </div>
          </Step>

          {/* 3. slot */}
          <Step
            n="3"
            title="Choose a start time"
            icon={Clock}
            aside={
              <button type="button" className="btn-ghost btn-sm" onClick={() => setAvailNonce((n) => n + 1)} disabled={avail.loading}>
                <RefreshCw className={`h-3.5 w-3.5 ${avail.loading ? 'animate-spin' : ''}`} /> Refresh
              </button>
            }
          >
            {conflict && (
              <div role="alert" className="mb-3 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /> {conflict}
              </div>
            )}
            {!point ? (
              <p className="text-sm text-ink/55">Select a charging point first.</p>
            ) : avail.loading && !avail.data ? (
              <Skeleton className="h-40 w-full" />
            ) : avail.error && !avail.data ? (
              <ErrorState message={avail.error} onRetry={avail.reload} />
            ) : !anyFree ? (
              <EmptyState icon={Clock} title="No free slots on this day" message="Try another date or charging point." />
            ) : (
              <div className={`space-y-4 ${avail.loading ? 'opacity-60' : ''}`}>
                <DayTimeline day={day} open={open} close={close} booked={booked} now={now} start={start} duration={duration} />
                {groups.map(([g, list]) => (
                  <div key={g}>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink/45">{g}</p>
                    <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 xl:grid-cols-6">
                      {list.map((x) => (
                        <button
                          key={x.m}
                          type="button"
                          disabled={x.disabled}
                          onClick={() => pickSlot(x.m)}
                          aria-pressed={start === x.m}
                          title={x.taken ? 'Already booked' : x.past ? 'In the past' : undefined}
                          className={`rounded-xl py-2 text-sm font-semibold transition duration-150 disabled:cursor-not-allowed ${
                            start === x.m
                              ? 'scale-[1.03] bg-brand-600 text-white shadow-md shadow-brand-600/25'
                              : start != null && x.m > start && x.m < start + duration && !x.disabled
                                ? 'bg-brand-100 text-brand-800 ring-1 ring-brand-300'
                                : x.taken
                                ? 'bg-red-50 text-red-300 line-through'
                                : x.past
                                  ? 'bg-paper text-ink/25'
                                  : 'border border-line bg-white text-ink/80 hover:border-brand-400 hover:text-brand-700'
                          }`}
                        >
                          {label12(x.m)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
                <p className="flex flex-wrap gap-4 text-xs text-ink/50">
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded border border-line bg-white" /> Free
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-red-100" /> Booked
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="h-3 w-3 rounded bg-paper ring-1 ring-line" /> Past
                  </span>
                </p>
              </div>
            )}
          </Step>

          {/* 4. duration */}
          <Step n="4" title="How long do you need?" icon={Timer}>
            <div className="flex flex-wrap gap-2">
              {QUICK.map((d) => (
                <button
                  key={d}
                  type="button"
                  disabled={start != null && d > maxDur}
                  onClick={() => setDuration(d)}
                  aria-pressed={duration === d}
                  className={`rounded-xl px-4 py-2 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-35 ${
                    duration === d ? 'bg-brand-600 text-white' : 'border border-line bg-white hover:border-brand-400'
                  }`}
                >
                  {formatDuration(d)}
                </button>
              ))}
            </div>
            <div className="mt-4 flex items-center gap-4">
              <input
                type="range"
                min={MIN_DUR}
                max={MAX_DUR}
                step={STEP}
                value={duration}
                onChange={(e) => setDuration(Number(e.target.value))}
                className="flex-1 accent-[#1E5B4F]"
                aria-label="Duration in minutes"
              />
              <span className="w-20 text-right font-display text-lg font-bold">{formatDuration(duration)}</span>
            </div>
            {start != null && !durValid && (
              <p className="mt-2 text-sm text-red-600">
                {maxDur < MIN_DUR
                  ? 'This start time leaves less than 30 minutes before the next booking or closing time.'
                  : `From ${label12(start)} you can book up to ${formatDuration(maxDur)} (next booking or closing time).`}
              </p>
            )}
          </Step>
        </div>

        {/* summary */}
        <aside className="h-fit lg:sticky lg:top-24">
          <div className="card overflow-hidden">
            <div className="bg-brand-800 px-5 py-4 text-white">
              <p className="text-xs uppercase tracking-wider text-lime-soft">Booking summary</p>
              <p className="mt-1 font-display text-lg font-bold">{s.name}</p>
            </div>
            <dl className="space-y-3 px-5 py-4 text-sm">
              <Row k="Charging point" v={point ? `${point.pointNumber} · ${CONNECTOR_LABELS[point.connectorType] || point.connectorType} · ${Number(point.powerKw)} kW` : '—'} />
              <Row k="Date" v={day.toLocaleDateString('en-IN', { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} />
              <Row k="Time" v={start != null ? `${label12(start)} – ${label12(start + duration)}` : 'Pick a start time'} muted={start == null} />
              <Row k="Duration" v={formatDuration(duration)} />
              <Row k="Rate" v={`${formatINR(s.pricePerHour)} / hour`} />
            </dl>
            <div className="flex items-end justify-between border-t border-dashed border-line px-5 py-4">
              <span className="text-sm text-ink/60">Total payable</span>
              <span className="font-display text-3xl font-bold text-brand-800">{formatINR(amount)}</span>
            </div>
            <div className="px-5 pb-5">
              <button type="button" className="btn-primary w-full py-3.5 text-base" disabled={!canSubmit} onClick={submit}>
                {submitting ? 'Reserving…' : 'Confirm & continue to payment'}
              </button>
              <p className="mt-3 text-center text-xs text-ink/50">Your slot is held for 15 minutes while you pay. Free cancellation up to 30 minutes before start.</p>
            </div>
          </div>
        </aside>
      </div>
    </div>
  )
}

/** Horizontal bar of the opening hours: booked (red), past (hatched) and the selected window (lime). */
function DayTimeline({ day, open, close, booked, now, start, duration }) {
  const span = close - open
  const dayStart = at(day, 0).getTime()
  const pct = (mins) => `${Math.max(0, Math.min(100, ((mins - open) / span) * 100))}%`
  const toMins = (ms) => (ms - dayStart) / 60000
  const pastEnd = Math.min(close, Math.max(open, toMins(now)))
  const ticks = []
  for (let h = Math.ceil(open / 180) * 180; h <= close; h += 180) ticks.push(h)
  return (
    <div aria-hidden="true">
      <div className="relative h-3 overflow-hidden rounded-full bg-brand-50 ring-1 ring-inset ring-brand-100">
        {pastEnd > open && (
          <span
            className="absolute inset-y-0 left-0 bg-[repeating-linear-gradient(45deg,rgba(15,26,23,.10)_0_4px,transparent_4px_8px)]"
            style={{ width: pct(pastEnd) }}
          />
        )}
        {booked.map((b, i) => {
          const a = Math.max(open, toMins(b.s))
          const e = Math.min(close, toMins(b.e))
          if (e <= a) return null
          return <span key={i} className="absolute inset-y-0 bg-red-400/80" style={{ left: pct(a), width: `calc(${pct(e)} - ${pct(a)})` }} />
        })}
        {start != null && (
          <span
            className="absolute inset-y-0 rounded-full bg-lime-bright shadow-[0_0_0_2px_#fff]"
            style={{ left: pct(start), width: `calc(${pct(Math.min(close, start + duration))} - ${pct(start)})` }}
          />
        )}
      </div>
      <div className="relative mt-1 h-4 text-[10px] text-ink/40">
        {ticks.map((t) => (
          <span key={t} className={`absolute whitespace-nowrap ${t - open < 60 ? '' : close - t < 60 ? '-translate-x-full' : '-translate-x-1/2'}`} style={{ left: pct(t) }}>
            {label12(t % 1440).replace(':00', '')}
          </span>
        ))}
      </div>
    </div>
  )
}

function Step({ n, title, icon: Icon, aside, children }) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2.5 font-display font-bold">
          <span className="flex h-7 w-7 items-center justify-center rounded-full bg-lime-soft text-xs text-brand-900">{n}</span>
          <Icon className="h-4 w-4 text-brand-600" /> {title}
        </h2>
        {aside}
      </div>
      {children}
    </section>
  )
}

function Row({ k, v, muted }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink/55">{k}</dt>
      <dd className={`text-right font-medium ${muted ? 'text-ink/40' : 'text-ink'}`}>{v}</dd>
    </div>
  )
}

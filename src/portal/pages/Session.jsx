import { useEffect, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BatteryCharging, CheckCircle2, Clock, Download, Gauge, Loader2, Power, ScanLine, Square, Timer, Zap } from 'lucide-react'
import { downloadInvoice, errorMessage, userApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { CONNECTOR_LABELS } from '../../lib/constants'
import { formatDuration, formatINR, formatTime } from '../../lib/format'
import { ErrorState, Skeleton, StatusBadge } from '../../components/ui/Feedback'
import { ConfirmDialog } from '../../components/ui/Modal'

const POLL_MS = 3000

export default function Session() {
  const { id } = useParams()
  const toast = useToast()
  const booking = useAsync(() => userApi.booking(id), id)
  const [session, setSession] = useState(null)
  const [pollError, setPollError] = useState('')
  const [stopping, setStopping] = useState(false)
  const [confirmStop, setConfirmStop] = useState(false)
  const b = booking.data
  const live = b?.status === 'CHARGING'
  const reloadRef = useRef(booking.reload)
  useEffect(() => {
    reloadRef.current = booking.reload
  })

  // poll the live session every 3 s while charging
  useEffect(() => {
    if (!live) return
    let alive = true
    const tick = async () => {
      try {
        const s = await userApi.session(id)
        if (!alive) return
        setSession(s)
        setPollError('')
        if (s && s.active === false) reloadRef.current() // auto-stopped (target reached / slot ended)
      } catch (err) {
        if (alive) setPollError(errorMessage(err))
      }
    }
    tick()
    const t = setInterval(tick, POLL_MS)
    return () => {
      alive = false
      clearInterval(t)
    }
  }, [live, id])

  const s = live ? session || b?.session : b?.session

  const stop = async () => {
    setStopping(true)
    try {
      const updated = await userApi.stopSession(id)
      booking.setData(updated)
      setSession(updated?.session || null)
      setConfirmStop(false)
      toast.success('Charging stopped. Have a great drive!')
    } catch (err) {
      toast.error(errorMessage(err), 'Could not stop charging')
    } finally {
      setStopping(false)
    }
  }

  if (booking.loading && !b)
    return (
      <div className="mx-auto max-w-4xl space-y-4">
        <Skeleton className="h-8 w-56" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  if (!b)
    return (
      <div className="card mx-auto max-w-xl">
        <ErrorState message={booking.error} onRetry={booking.reload} />
      </div>
    )

  return (
    <div className="mx-auto max-w-4xl">
      <Link to={`/app/bookings/${b.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Booking details
      </Link>
      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-[28px]">Charging session</h1>
          <p className="mt-1 text-sm text-ink/60">
            {b.stationName} · {b.pointNumber} · {CONNECTOR_LABELS[b.connectorType] || b.connectorType} · slot ends {formatTime(b.endTime)}
          </p>
        </div>
        <StatusBadge status={b.status} />
      </div>

      {b.status === 'CHECKED_IN' ? (
        <StartPanel b={b} onStarted={(u) => booking.setData(u)} />
      ) : live || (b.status === 'COMPLETED' && s) ? (
        <LiveView b={b} s={s} live={live} pollError={pollError} onStop={() => setConfirmStop(true)} stopping={stopping} />
      ) : (
        <div className="card p-8 text-center">
          <ScanLine className="mx-auto h-10 w-10 text-brand-600" />
          <h2 className="mt-3 text-lg font-bold">
            {b.status === 'CONFIRMED' ? 'Check in to start charging' : b.status === 'COMPLETED' ? 'This booking has finished' : 'No charging session for this booking'}
          </h2>
          <p className="mt-1 text-sm text-ink/60">
            {b.status === 'CONFIRMED' ? 'Scan your check-in QR at the station (within 15 minutes of your slot), then come back here.' : 'Sessions can only run on checked-in bookings.'}
          </p>
          <Link to={`/app/bookings/${b.id}`} className="btn-primary mt-5">
            Go to booking
          </Link>
        </div>
      )}

      <ConfirmDialog
        open={confirmStop}
        onClose={() => setConfirmStop(false)}
        onConfirm={stop}
        loading={stopping}
        danger
        title="Stop charging?"
        confirmLabel="Stop charging"
        message="The session will end now and the charger will be released. You won't be able to restart this booking."
      />
    </div>
  )
}

function StartPanel({ b, onStarted }) {
  const toast = useToast()
  const [custom, setCustom] = useState(false)
  const [soc, setSoc] = useState(30)
  const [capacity, setCapacity] = useState('40')
  const [busy, setBusy] = useState(false)

  const start = async () => {
    setBusy(true)
    try {
      const body = {}
      if (custom) body.startSocPercent = soc
      const cap = Number(capacity)
      if (cap > 0) body.batteryCapacityKwh = cap
      const updated = await userApi.startSession(b.id, body)
      onStarted(updated)
      toast.success('Charging started!')
    } catch (err) {
      toast.error(errorMessage(err), 'Could not start charging')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_1.1fr]">
      <div className="card flex flex-col items-center justify-center p-8 text-center">
        <ChargeRing percent={custom ? soc : 0} idle />
        <p className="mt-4 text-sm text-ink/60">Plug the connector into your vehicle, then start the session.</p>
      </div>
      <div className="card space-y-5 p-6">
        <h2 className="flex items-center gap-2 font-display text-lg font-bold">
          <Power className="h-5 w-5 text-brand-600" /> Ready to charge
        </h2>
        <label className="flex cursor-pointer items-start gap-3">
          <input type="checkbox" checked={custom} onChange={(e) => setCustom(e.target.checked)} className="mt-1 h-4 w-4 accent-[#1E5B4F]" />
          <span>
            <span className="block text-sm font-semibold">Enter my current battery level</span>
            <span className="block text-xs text-ink/55">Otherwise the charger reads it from your car.</span>
          </span>
        </label>
        {custom && (
          <div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink/60">Starting battery</span>
              <span className="font-display text-xl font-bold">{soc}%</span>
            </div>
            <input
              type="range"
              min={1}
              max={95}
              value={soc}
              onChange={(e) => setSoc(Number(e.target.value))}
              className="mt-2 w-full accent-[#1E5B4F]"
              aria-label="Starting battery percent"
            />
          </div>
        )}
        <div>
          <label className="label" htmlFor="capacity">
            Battery capacity (kWh)
          </label>
          <input id="capacity" className="input" type="number" min="5" max="200" value={capacity} onChange={(e) => setCapacity(e.target.value)} />
          <p className="mt-1 text-xs text-ink/45">Tata Nexon EV ≈ 40 kWh · MG ZS EV ≈ 50 kWh</p>
        </div>
        <button className="btn-primary w-full py-3.5 text-base" onClick={start} disabled={busy}>
          {busy ? <Loader2 className="h-5 w-5 animate-spin" /> : <Zap className="h-5 w-5 fill-lime-soft text-lime-soft" />}
          {busy ? 'Starting…' : 'Start charging'}
        </button>
      </div>
    </div>
  )
}

function LiveView({ b, s, live, pollError, onStop, stopping }) {
  const toast = useToast()
  const [invoiceBusy, setInvoiceBusy] = useState(false)
  const soc = Number(s?.currentSocPercent ?? s?.startSocPercent ?? 0)
  const done = !live

  const getInvoice = async () => {
    setInvoiceBusy(true)
    try {
      const name = await downloadInvoice(b.id)
      toast.success(`Invoice ${name} downloaded.`)
    } catch (err) {
      toast.error(errorMessage(err), 'Invoice')
    } finally {
      setInvoiceBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_1.1fr]">
      <div className={`relative overflow-hidden rounded-3xl p-8 text-center ${done ? 'card' : 'bg-gradient-to-br from-brand-700 via-brand-800 to-brand-950 text-white shadow-lift'}`}>
        {!done && <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-lime-soft/20 blur-3xl" />}
        <div className="relative flex flex-col items-center">
          <ChargeRing percent={soc} active={!done} dark={!done} />
          {done ? (
            <p className="mt-4 flex items-center gap-2 font-semibold text-emerald-700">
              <CheckCircle2 className="h-5 w-5" /> Session complete
            </p>
          ) : (
            <p className="mt-4 flex items-center gap-2 text-sm text-white/75" aria-live="polite">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-lime-bright opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-lime-bright" />
              </span>
              Charging · target {Math.round(s?.targetSocPercent ?? 100)}%
            </p>
          )}
          {pollError && !done && <p className="mt-2 text-xs text-amber-200">Connection hiccup — retrying… ({pollError})</p>}
        </div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Metric icon={Zap} label="Energy delivered" value={`${Number(s?.energyKwh ?? 0).toFixed(1)} kWh`} />
          <Metric icon={Gauge} label="Power" value={`${Number(s?.powerKw ?? 0).toFixed(0)} kW`} />
          <Metric icon={Clock} label="Elapsed" value={formatDuration(Math.round(s?.elapsedMinutes ?? 0))} />
          <Metric icon={Timer} label={done ? 'Battery' : 'Time to target'} value={done ? `${Math.round(s?.startSocPercent ?? 0)}% → ${Math.round(soc)}%` : `~${formatDuration(Math.max(0, Math.round(s?.estimatedMinutesLeft ?? 0)))}`} />
        </div>
        <div className="card p-5 text-sm">
          <div className="flex justify-between">
            <span className="text-ink/55">Started</span>
            <span className="font-medium">{s?.startedAt ? formatTime(s.startedAt) : '—'}</span>
          </div>
          <div className="mt-2 flex justify-between">
            <span className="text-ink/55">Battery capacity</span>
            <span className="font-medium">{s?.batteryCapacityKwh ? `${Number(s.batteryCapacityKwh)} kWh` : '—'}</span>
          </div>
          {done && (
            <div className="mt-2 flex justify-between">
              <span className="text-ink/55">Ended</span>
              <span className="font-medium">{s?.endedAt ? formatTime(s.endedAt) : '—'}</span>
            </div>
          )}
          <div className="mt-3 flex justify-between border-t border-line pt-3">
            <span className="text-ink/55">Booking amount</span>
            <span className="font-semibold">{formatINR(b.amount)}</span>
          </div>
        </div>
        {done ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <button className="btn-primary flex-1" onClick={getInvoice} disabled={invoiceBusy}>
              {invoiceBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download invoice
            </button>
            <Link to={`/app/support?tab=rate&station=${b.stationId}`} className="btn-outline flex-1">
              Rate this station
            </Link>
          </div>
        ) : (
          <button className="btn-danger w-full py-3" onClick={onStop} disabled={stopping}>
            <Square className="h-4 w-4 fill-current" /> Stop charging
          </button>
        )}
      </div>
    </div>
  )
}

function Metric({ icon: Icon, label, value }) {
  return (
    <div className="card p-4">
      <Icon className="h-4 w-4 text-brand-600" />
      <p className="mt-2 font-display text-xl font-bold tabular-nums">{value}</p>
      <p className="text-xs text-ink/55">{label}</p>
    </div>
  )
}

/** Animated state-of-charge ring with a battery glyph. */
function ChargeRing({ percent = 0, active = false, dark = false, idle = false, size = 208 }) {
  const p = Math.max(0, Math.min(100, Number(percent) || 0))
  const r = 88
  const c = 2 * Math.PI * r
  return (
    <div className="relative" style={{ width: size, height: size }} role="img" aria-label={`Battery ${Math.round(p)} percent`}>
      <svg viewBox="0 0 200 200" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id="soc-grad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#B6F09C" />
            <stop offset="1" stopColor="#7ED957" />
          </linearGradient>
        </defs>
        <circle cx="100" cy="100" r={r} fill="none" stroke={dark ? 'rgba(255,255,255,.12)' : '#E3E7E1'} strokeWidth="14" />
        <circle
          cx="100"
          cy="100"
          r={r}
          fill="none"
          stroke={dark ? 'url(#soc-grad)' : '#2A7262'}
          strokeWidth="14"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - p / 100)}
          style={{ transition: 'stroke-dashoffset 1.2s ease-out' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <BatteryCharging className={`h-7 w-7 ${dark ? 'text-lime-soft' : 'text-brand-600'} ${active ? 'animate-pulse' : ''}`} />
        <span className={`font-display text-5xl font-bold tabular-nums leading-none ${dark ? 'text-white' : 'text-ink'}`}>{idle && !p ? '--' : Math.round(p)}</span>
        <span className={`text-xs ${dark ? 'text-white/60' : 'text-ink/50'}`}>% charged</span>
      </div>
    </div>
  )
}

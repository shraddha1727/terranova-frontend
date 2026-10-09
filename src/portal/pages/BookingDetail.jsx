import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { QRCodeSVG } from 'qrcode.react'
import {
  ArrowLeft,
  BatteryCharging,
  CreditCard,
  Download,
  Loader2,
  MapPin,
  MessageSquareWarning,
  QrCode,
  ReceiptText,
  ScanLine,
  Star,
  Timer,
  XCircle,
  Zap,
} from 'lucide-react'
import { downloadInvoice, errorMessage, userApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useNow } from '../../lib/useNow'
import { useToast } from '../../lib/contexts'
import { CONNECTOR_LABELS, PAYMENT_METHOD_LABELS } from '../../lib/constants'
import { formatDate, formatDateTime, formatDuration, formatINR, formatTime } from '../../lib/format'
import { ErrorState, Skeleton, StatusBadge } from '../../components/ui/Feedback'
import { Countdown } from '../components'
import { CANCEL_CUTOFF_MS, canCancel, checkInWindow, hasInvoice, isPayable, payDeadline } from '../bookingRules'
import CancelBookingDialog from './CancelBookingDialog'

export default function BookingDetail() {
  const { id } = useParams()
  const now = useNow(1000)
  const toast = useToast()
  const booking = useAsync(() => userApi.booking(id), id)
  const payments = useAsync(() => userApi.myPayments(), id)
  const [cancelling, setCancelling] = useState(false)
  const [invoiceBusy, setInvoiceBusy] = useState(false)

  const b = booking.data
  if (booking.loading && !b)
    return (
      <div className="mx-auto max-w-3xl space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-80 w-full" />
      </div>
    )
  if (!b)
    return (
      <div className="card mx-auto max-w-xl">
        <ErrorState message={booking.error} onRetry={booking.reload} />
      </div>
    )

  const pays = (Array.isArray(payments.data) ? payments.data : []).filter((p) => p.bookingId === b.id)
  const payable = isPayable(b, now)
  const cancellable = canCancel(b, now)
  const lateForCancel = ['PENDING_PAYMENT', 'CONFIRMED'].includes(b.status) && !cancellable
  const finished = b.status === 'COMPLETED' || new Date(b.endTime).getTime() < now

  const getInvoice = async () => {
    setInvoiceBusy(true)
    try {
      const name = await downloadInvoice(b.id)
      toast.success(`Invoice ${name} downloaded.`)
    } catch (err) {
      toast.error(errorMessage(err, 'Invoice is not available yet.'), 'Invoice')
    } finally {
      setInvoiceBusy(false)
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <Link to="/app/bookings" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> My bookings
      </Link>

      <div className="card overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line p-5 sm:p-6">
          <div className="min-w-0">
            <p className="text-xs uppercase tracking-wide text-ink/45">Booking #{b.id.slice(-8).toUpperCase()}</p>
            <h1 className="mt-1 text-2xl font-bold">{b.stationName}</h1>
            <p className="mt-1 text-sm text-ink/60">Booked {formatDateTime(b.createdAt)}</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            <StatusBadge status={b.status} />
            <StatusBadge status={b.paymentStatus} />
          </div>
        </div>

        {payable && (
          <Banner tone="amber">
            <span className="flex items-center gap-2">
              <Timer className="h-4 w-4" /> Awaiting payment — slot held for <Countdown ms={payDeadline(b) - now} />
            </span>
            <Link to={`/app/pay/${b.id}`} className="btn-primary btn-sm">
              <CreditCard className="h-3.5 w-3.5" /> Pay {formatINR(b.amount)}
            </Link>
          </Banner>
        )}
        {b.status === 'PENDING_PAYMENT' && !payable && (
          <Banner tone="red">The 15-minute payment window has passed; this reservation will be released automatically.</Banner>
        )}
        {b.status === 'CHECKED_IN' && (
          <Banner tone="teal">
            <span className="flex items-center gap-2">
              <ScanLine className="h-4 w-4" /> Checked in{b.checkedInAt ? ` at ${formatTime(b.checkedInAt)}` : ''} — plug in and start charging.
            </span>
            <Link to={`/app/bookings/${b.id}/session`} className="btn-primary btn-sm">
              <Zap className="h-3.5 w-3.5" /> Start charging
            </Link>
          </Banner>
        )}
        {b.status === 'CHARGING' && (
          <Banner tone="lime">
            <span className="flex items-center gap-2">
              <BatteryCharging className="h-4 w-4" /> Charging in progress
              {b.session?.currentSocPercent != null ? ` · ${Math.round(b.session.currentSocPercent)}%` : ''}
            </span>
            <Link to={`/app/bookings/${b.id}/session`} className="btn-primary btn-sm">
              View live session
            </Link>
          </Banner>
        )}
        {b.paymentStatus === 'REFUNDED' && <Banner tone="violet">{formatINR(b.amount)} was refunded{b.paymentMethod === 'WALLET' ? ' to your Terranova Wallet' : ' to your original payment method'}.</Banner>}

        {b.status === 'CONFIRMED' && b.checkInCode && <CheckInCard b={b} now={now} onCheckedIn={(u) => booking.setData(u)} />}

        <dl className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <Item k="Date" v={formatDate(b.startTime)} />
          <Item k="Time" v={`${formatTime(b.startTime)} – ${formatTime(b.endTime)}`} />
          <Item k="Duration" v={formatDuration(b.durationMinutes)} />
          <Item k="Charging point" v={`${b.pointNumber} · ${CONNECTOR_LABELS[b.connectorType] || b.connectorType}`} />
          <Item k="Amount" v={formatINR(b.amount)} />
          <Item k="Paid via" v={b.paymentMethod ? PAYMENT_METHOD_LABELS[b.paymentMethod] || b.paymentMethod : b.paymentStatus === 'PENDING' ? 'Not paid yet' : '—'} />
          {b.session && <Item k="Energy delivered" v={`${Number(b.session.energyKwh || 0).toFixed(1)} kWh`} />}
          {b.session && <Item k="Battery" v={`${Math.round(b.session.startSocPercent)}% → ${Math.round(b.session.currentSocPercent)}%`} />}
        </dl>

        {pays.length > 0 && (
          <div className="border-t border-line p-5 sm:p-6">
            <p className="label">Transactions</p>
            <ul className="space-y-2">
              {pays.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-paper px-3 py-2.5 text-sm">
                  <span className="font-mono text-xs">{p.transactionRef}</span>
                  <span className="text-ink/60">
                    {PAYMENT_METHOD_LABELS[p.method] || p.method} · {formatDateTime(p.paymentDate)}
                  </span>
                  <StatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="flex flex-wrap gap-2 border-t border-line bg-paper/50 p-5 sm:p-6">
          {hasInvoice(b) && (
            <button className="btn-outline" onClick={getInvoice} disabled={invoiceBusy}>
              {invoiceBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download invoice
            </button>
          )}
          {['CONFIRMED', 'CHECKED_IN', 'CHARGING', 'COMPLETED'].includes(b.status) && (
            <Link to={`/app/bookings/${b.id}/confirmed`} className="btn-outline">
              <ReceiptText className="h-4 w-4" /> Receipt
            </Link>
          )}
          {b.session && b.status === 'COMPLETED' && (
            <Link to={`/app/bookings/${b.id}/session`} className="btn-outline">
              <BatteryCharging className="h-4 w-4" /> Session summary
            </Link>
          )}
          <Link to={`/app/stations/${b.stationId}`} className="btn-outline">
            <MapPin className="h-4 w-4" /> Station
          </Link>
          {finished && b.status !== 'CANCELLED' && (
            <Link to={`/app/support?tab=rate&station=${b.stationId}`} className="btn-outline">
              <Star className="h-4 w-4" /> Rate station
            </Link>
          )}
          <Link to={`/app/support?tab=complaint&station=${b.stationId}`} className="btn-outline">
            <MessageSquareWarning className="h-4 w-4" /> Report an issue
          </Link>
          {cancellable && (
            <button className="btn-danger sm:ml-auto" onClick={() => setCancelling(true)}>
              <XCircle className="h-4 w-4" /> Cancel booking
            </button>
          )}
        </div>
        {lateForCancel && (
          <p className="border-t border-line px-5 py-3 text-xs text-ink/50 sm:px-6">Bookings can be cancelled up to {CANCEL_CUTOFF_MS / 60000} minutes before the start time.</p>
        )}
      </div>

      <CancelBookingDialog
        booking={cancelling ? b : null}
        onClose={() => setCancelling(false)}
        onDone={(updated) => {
          setCancelling(false)
          booking.setData(updated)
          payments.reload()
          toast.success(
            updated?.paymentStatus === 'REFUNDED'
              ? `Booking cancelled. ${formatINR(updated.amount)} has been refunded${updated.paymentMethod === 'WALLET' ? ' to your wallet' : ''}.`
              : 'Booking cancelled.',
          )
        }}
        onError={(err) => {
          toast.error(errorMessage(err), 'Could not cancel')
          booking.reload()
        }}
      />
    </div>
  )
}

function CheckInCard({ b, now, onCheckedIn }) {
  const toast = useToast()
  const [busy, setBusy] = useState(false)
  const { opensAt, closesAt, state } = checkInWindow(b, now)

  const selfCheckIn = async () => {
    setBusy(true)
    try {
      const updated = await userApi.checkIn(b.id, b.checkInCode)
      onCheckedIn(updated)
      toast.success('Checked in! You can start charging now.')
    } catch (err) {
      toast.error(errorMessage(err), 'Check-in failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="grid grid-cols-1 gap-5 border-b border-line bg-gradient-to-br from-brand-50/80 to-white p-5 sm:grid-cols-[auto_1fr] sm:p-6">
      <div className="mx-auto rounded-2xl bg-white p-3 shadow-soft ring-1 ring-line">
        <QRCodeSVG value={b.checkInCode} size={168} fgColor="#123A33" level="M" marginSize={1} title={`Check-in code ${b.checkInCode}`} />
      </div>
      <div className="flex flex-col justify-center">
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-brand-700">
          <QrCode className="h-4 w-4" /> Check-in pass
        </p>
        <p className="mt-2 font-mono text-3xl font-bold tracking-[0.25em] text-ink">{b.checkInCode}</p>
        <p className="mt-2 text-sm text-ink/65">Show this QR to the station attendant or scan it at the charger when you arrive.</p>
        <p className="mt-2 text-xs text-ink/50">
          Check-in window: {formatTime(opensAt)} – {formatTime(closesAt)}, {formatDate(opensAt)}
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <button className="btn-primary" onClick={selfCheckIn} disabled={busy || state !== 'open'}>
            {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />} Check in myself
          </button>
          <span className={`text-xs font-medium ${state === 'open' ? 'text-emerald-700' : 'text-ink/50'}`}>
            {state === 'open' ? 'Window is open' : state === 'early' ? (
              <>
                Opens in <Countdown ms={opensAt - now} />
              </>
            ) : (
              'Window has closed'
            )}
          </span>
        </div>
        <p className="mt-2 text-[11px] text-ink/40">Demo convenience: simulates scanning the charger&apos;s QR yourself.</p>
      </div>
    </div>
  )
}

const BANNER = {
  amber: 'bg-amber-50 text-amber-900',
  red: 'bg-red-50 text-red-800',
  teal: 'bg-teal-50 text-teal-900',
  lime: 'bg-lime-soft/40 text-brand-900',
  violet: 'bg-violet-50 text-violet-800',
}

function Banner({ tone, children }) {
  return <div className={`flex flex-wrap items-center justify-between gap-3 px-5 py-3 text-sm sm:px-6 ${BANNER[tone]}`}>{children}</div>
}

function Item({ k, v }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-ink/45">{k}</dt>
      <dd className="mt-0.5 font-semibold">{v}</dd>
    </div>
  )
}

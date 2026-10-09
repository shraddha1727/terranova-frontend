import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { CalendarCheck, CheckCircle2, Download, ExternalLink, Loader2, Printer, QrCode } from 'lucide-react'
import { downloadInvoice, errorMessage, userApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useAuth, useToast } from '../../lib/contexts'
import { CONNECTOR_LABELS, PAYMENT_METHOD_LABELS } from '../../lib/constants'
import { BookingProgress } from '../components'
import { hasInvoice } from '../bookingRules'
import { formatDate, formatDateTime, formatDuration, formatINR, formatTime } from '../../lib/format'
import { ErrorState, Skeleton, StatusBadge } from '../../components/ui/Feedback'
import { LogoMark } from '../../components/Logo'

export default function Confirmed() {
  const { id } = useParams()
  const { state } = useLocation()
  const { user } = useAuth()
  const toast = useToast()
  const [invoiceBusy, setInvoiceBusy] = useState(false)
  const booking = useAsync(() => userApi.booking(id), id)
  const payments = useAsync(() => (state?.payment ? Promise.resolve([state.payment]) : userApi.myPayments()), id)

  const b = booking.data
  const p =
    (Array.isArray(payments.data) ? payments.data : [])
      .filter((x) => x.bookingId === id)
      .sort((a, c) => (a.status === 'SUCCESS' ? -1 : c.status === 'SUCCESS' ? 1 : new Date(c.paymentDate) - new Date(a.paymentDate)))[0] || null

  if (booking.loading && !b)
    return (
      <div className="mx-auto max-w-2xl space-y-4">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-96 w-full" />
      </div>
    )
  if (!b)
    return (
      <div className="card mx-auto max-w-xl">
        <ErrorState message={booking.error} onRetry={booking.reload} />
      </div>
    )

  const confirmed = ['CONFIRMED', 'CHECKED_IN', 'CHARGING', 'COMPLETED'].includes(b.status)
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
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 print:hidden">
        <BookingProgress step={5} />
      </div>
      <div className="text-center print:hidden">
        <div className="relative mx-auto flex h-20 w-20 items-center justify-center">
          <span className="absolute inset-0 animate-pulse-ring rounded-full bg-lime-bright/40" />
          <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-lime-soft text-brand-800">
            <CheckCircle2 className="h-10 w-10" />
          </span>
        </div>
        <h1 className="mt-5 text-3xl font-bold text-brand-900">{confirmed ? 'You’re all set!' : 'Booking status'}</h1>
        <p className="mt-2 text-ink/60">
          {confirmed ? `Your charger at ${b.stationName} is reserved. See you on ${formatDate(b.startTime)}.` : `This booking is ${b.status.toLowerCase().replace('_', ' ')}.`}
        </p>
      </div>

      {/* receipt */}
      <article className="relative mt-8 overflow-hidden rounded-3xl border border-line bg-white shadow-lift">
        <div className="flex items-center justify-between bg-brand-800 px-6 py-5 text-white">
          <div className="flex items-center gap-3">
            <LogoMark className="h-10 w-10" />
            <div>
              <p className="font-display font-bold tracking-[0.14em]">TERRANOVA</p>
              <p className="text-xs text-white/60">Charging receipt</p>
            </div>
          </div>
          <StatusBadge status={b.status} />
        </div>

        <div className="grid grid-cols-1 gap-5 px-6 py-6 sm:grid-cols-2">
          <Item k="Station" v={b.stationName} />
          <Item k="Charging point" v={`${b.pointNumber} · ${CONNECTOR_LABELS[b.connectorType] || b.connectorType}`} />
          <Item k="Date" v={formatDate(b.startTime)} />
          <Item k="Time" v={`${formatTime(b.startTime)} – ${formatTime(b.endTime)} (${formatDuration(b.durationMinutes)})`} />
          <Item k="Driver" v={user?.name || b.userName} />
          <Item k="Booking ID" v={<span className="font-mono text-sm">{b.id.toUpperCase()}</span>} />
        </div>

        <div className="relative px-6">
          <div className="border-t-2 border-dashed border-line" />
          <span className="absolute -left-3 -top-3 h-6 w-6 rounded-full bg-paper" />
          <span className="absolute -right-3 -top-3 h-6 w-6 rounded-full bg-paper" />
        </div>

        <div className="space-y-2.5 px-6 py-6 text-sm">
          <div className="flex justify-between">
            <span className="text-ink/55">Transaction ref</span>
            <span className="font-mono font-semibold">{p?.transactionRef || (payments.loading ? '…' : '—')}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink/55">Payment method</span>
            <span className="font-medium">{p ? PAYMENT_METHOD_LABELS[p.method] || p.method : '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink/55">Paid on</span>
            <span className="font-medium">{p ? formatDateTime(p.paymentDate) : '—'}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-ink/55">Payment status</span>
            <StatusBadge status={p?.status || b.paymentStatus} />
          </div>
          <div className="flex items-end justify-between border-t border-line pt-4">
            <span className="font-semibold">Amount paid</span>
            <span className="font-display text-3xl font-bold text-brand-800">{formatINR(b.amount)}</span>
          </div>
        </div>
        <p className="bg-paper px-6 py-3 text-center text-xs text-ink/50">Free cancellation up to 30 minutes before your slot. Refunds return to the original payment method.</p>
      </article>

      <div className="mt-6 flex flex-col flex-wrap gap-2 sm:flex-row sm:justify-center print:hidden">
        {b.status === 'CONFIRMED' && (
          <Link to={`/app/bookings/${b.id}`} className="btn-primary">
            <QrCode className="h-4 w-4" /> Check-in QR
          </Link>
        )}
        <Link to="/app/bookings" className={b.status === 'CONFIRMED' ? 'btn-outline' : 'btn-primary'}>
          <CalendarCheck className="h-4 w-4" /> My bookings
        </Link>
        {hasInvoice(b) && (
          <button type="button" className="btn-outline" onClick={getInvoice} disabled={invoiceBusy}>
            {invoiceBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Invoice (PDF)
          </button>
        )}
        <Link to={`/app/stations/${b.stationId}`} className="btn-outline">
          <ExternalLink className="h-4 w-4" /> Station & directions
        </Link>
        <button type="button" className="btn-outline" onClick={() => window.print()}>
          <Printer className="h-4 w-4" /> Print receipt
        </button>
      </div>
    </div>
  )
}

function Item({ k, v }) {
  return (
    <div>
      <p className="text-xs uppercase tracking-wide text-ink/45">{k}</p>
      <p className="mt-0.5 font-semibold text-ink">{v}</p>
    </div>
  )
}

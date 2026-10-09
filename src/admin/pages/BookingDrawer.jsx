import { useState } from 'react'
import { BatteryCharging, Download, Loader2, QrCode } from 'lucide-react'
import { adminApi, downloadInvoice, errorMessage } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { CONNECTOR_LABELS, PAYMENT_METHOD_LABELS } from '../../lib/constants'
import { formatDateTime, formatDuration, formatINR, formatTime } from '../../lib/format'
import { Drawer } from '../../components/ui/Modal'
import { ErrorState, Skeleton, StatusBadge } from '../../components/ui/Feedback'

/** Admin booking detail: fetches the full booking (incl. check-in code + session) and offers the invoice. */
export default function BookingDrawer({ booking: initial, onClose }) {
  const toast = useToast()
  const full = useAsync(() => adminApi.booking(initial.id), initial.id)
  const [busy, setBusy] = useState(false)
  const b = full.data || initial
  const s = b.session

  const invoice = async () => {
    setBusy(true)
    try {
      const name = await downloadInvoice(b.id)
      toast.success(`Invoice ${name} downloaded.`)
    } catch (err) {
      toast.error(errorMessage(err, 'Invoice not available.'), 'Invoice')
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer open onClose={onClose} title={`Booking #${b.id.slice(-8).toUpperCase()}`} subtitle={b.stationName}>
      {full.loading && !full.data ? (
        <Skeleton className="h-64 w-full" />
      ) : (
        <div className="space-y-4">
          {full.error && !full.data && <ErrorState message={full.error} onRetry={full.reload} />}
          <div className="card p-5">
            <div className="flex flex-wrap gap-1.5">
              <StatusBadge status={b.status} />
              <StatusBadge status={b.paymentStatus} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
              <Item k="Driver" v={b.userName} sub={b.userEmail} />
              <Item k="Point" v={`${b.pointNumber} · ${CONNECTOR_LABELS[b.connectorType] || b.connectorType}`} />
              <Item k="Start" v={formatDateTime(b.startTime)} />
              <Item k="End" v={`${formatTime(b.endTime)} (${formatDuration(b.durationMinutes)})`} />
              <Item k="Amount" v={formatINR(b.amount)} />
              <Item k="Paid via" v={b.paymentMethod ? PAYMENT_METHOD_LABELS[b.paymentMethod] || b.paymentMethod : '—'} />
              <Item k="Created" v={formatDateTime(b.createdAt)} />
              <Item k="Checked in" v={b.checkedInAt ? formatDateTime(b.checkedInAt) : '—'} />
            </dl>
            {b.checkInCode && (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-paper px-3 py-2 text-sm">
                <QrCode className="h-4 w-4 text-brand-600" /> Check-in code <span className="font-mono font-bold tracking-widest">{b.checkInCode}</span>
              </p>
            )}
          </div>
          {s && (
            <div className="card p-5">
              <h3 className="flex items-center gap-2 font-display font-bold">
                <BatteryCharging className="h-4 w-4 text-brand-600" /> Charging session {s.active ? '(live)' : ''}
              </h3>
              <dl className="mt-3 grid grid-cols-2 gap-3 text-sm">
                <Item k="Battery" v={`${Math.round(s.startSocPercent ?? 0)}% → ${Math.round(s.currentSocPercent ?? 0)}%`} />
                <Item k="Energy" v={`${Number(s.energyKwh ?? 0).toFixed(1)} kWh`} />
                <Item k="Power" v={`${Number(s.powerKw ?? 0)} kW`} />
                <Item k="Elapsed" v={formatDuration(Math.round(s.elapsedMinutes ?? 0))} />
              </dl>
            </div>
          )}
          {['SUCCESS', 'REFUNDED'].includes(b.paymentStatus) && (
            <button className="btn-primary w-full" onClick={invoice} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />} Download invoice (PDF)
            </button>
          )}
        </div>
      )}
    </Drawer>
  )
}

function Item({ k, v, sub }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-ink/45">{k}</dt>
      <dd className="mt-0.5 truncate font-semibold">{v}</dd>
      {sub && <dd className="truncate text-xs text-ink/55">{sub}</dd>}
    </div>
  )
}

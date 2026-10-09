import { useState } from 'react'
import { CalendarCheck, Eye, X } from 'lucide-react'
import BookingDrawer from './BookingDrawer'
import { adminApi, errorMessage } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { BOOKING_STATUSES } from '../../lib/constants'
import { formatDate, formatDuration, formatINR, formatTime, titleCase } from '../../lib/format'
import { ConfirmDialog } from '../../components/ui/Modal'
import { EmptyState, ErrorState, PageHeader, Pagination, StatusBadge, TableSkeleton } from '../../components/ui/Feedback'
import { FilterBar, IconBtn, Select, TableWrap } from '../components'

const SIZE = 15

export default function Bookings() {
  const toast = useToast()
  const [filters, setFilters] = useState({ status: '', stationId: '', from: '', to: '' })
  const [page, setPage] = useState(0)
  const [pending, setPending] = useState(null) // {booking, status}
  const [viewing, setViewing] = useState(null)
  const [busy, setBusy] = useState(false)

  const stations = useAsync(() => adminApi.stations())
  const key = JSON.stringify({ ...filters, page })
  const { data, loading, error, reload, setData } = useAsync(() => adminApi.bookings({ ...filters, page, size: SIZE }), key)

  const setFilter = (k) => (v) => {
    setFilters((f) => ({ ...f, [k]: v }))
    setPage(0)
  }
  const hasFilters = Object.values(filters).some(Boolean)
  const rows = data?.content || []

  const applyStatus = async () => {
    const { booking, status } = pending
    setBusy(true)
    try {
      const updated = await adminApi.setBookingStatus(booking.id, status)
      setData((d) => (d ? { ...d, content: d.content.map((b) => (b.id === booking.id ? { ...b, ...(updated || { status }) } : b)) } : d))
      toast.success(`Booking marked ${titleCase(status).toLowerCase()}.`)
      setPending(null)
    } catch (err) {
      toast.error(errorMessage(err), 'Status not updated')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Bookings" subtitle={data ? `${data.totalElements ?? 0} bookings match your filters` : 'All charging reservations'} />

      <div className="card overflow-hidden">
        <FilterBar>
          <Select value={filters.status} onChange={setFilter('status')} options={BOOKING_STATUSES} allLabel="All statuses" />
          <Select
            value={filters.stationId}
            onChange={setFilter('stationId')}
            allLabel="All stations"
            className="max-w-[240px]"
            options={(Array.isArray(stations.data) ? stations.data : []).map((s) => ({ value: s.id, label: s.name }))}
          />
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
            From
            <input type="date" className="input w-auto" value={filters.from} max={filters.to || undefined} onChange={(e) => setFilter('from')(e.target.value)} />
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink/50">
            To
            <input type="date" className="input w-auto" value={filters.to} min={filters.from || undefined} onChange={(e) => setFilter('to')(e.target.value)} />
          </label>
          {hasFilters && (
            <button
              className="btn-ghost"
              onClick={() => {
                setFilters({ status: '', stationId: '', from: '', to: '' })
                setPage(0)
              }}
            >
              <X className="h-4 w-4" /> Clear
            </button>
          )}
        </FilterBar>

        {loading && !data ? (
          <TableSkeleton rows={8} cols={6} />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : rows.length === 0 ? (
          <EmptyState icon={CalendarCheck} title="No bookings found" message={hasFilters ? 'Try widening your filters.' : 'Bookings will appear here as drivers reserve slots.'} />
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            <TableWrap>
              <table className="table-base">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Station / point</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Amount</th>
                    <th>Payment</th>
                    <th>Status</th>
                    <th>Update</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((b) => (
                    <tr key={b.id}>
                      <td className="min-w-[170px]">
                        <p className="font-medium">{b.userName}</p>
                        <p className="text-xs text-ink/50">{b.userEmail}</p>
                      </td>
                      <td className="min-w-[180px]">
                        <p className="font-medium">{b.stationName}</p>
                        <p className="text-xs text-ink/50">
                          {b.pointNumber} · {b.connectorType}
                        </p>
                      </td>
                      <td className="whitespace-nowrap">{formatDate(b.startTime)}</td>
                      <td className="whitespace-nowrap">
                        {formatTime(b.startTime)} – {formatTime(b.endTime)}
                        <p className="text-xs text-ink/50">{formatDuration(b.durationMinutes)}</p>
                      </td>
                      <td className="whitespace-nowrap font-semibold">{formatINR(b.amount)}</td>
                      <td>
                        <StatusBadge status={b.paymentStatus} />
                      </td>
                      <td>
                        <StatusBadge status={b.status} />
                      </td>
                      <td>
                        <select
                          aria-label="Update booking status"
                          className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs"
                          value={b.status}
                          onChange={(e) => e.target.value !== b.status && setPending({ booking: b, status: e.target.value })}
                        >
                          {BOOKING_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {titleCase(s)}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <IconBtn title="View details" onClick={() => setViewing(b)}>
                          <Eye className="h-4 w-4" />
                        </IconBtn>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Pagination page={data.page ?? page} size={data.size ?? SIZE} totalPages={data.totalPages ?? 1} totalElements={data.totalElements ?? rows.length} onChange={setPage} />
          </div>
        )}
      </div>

      {viewing && <BookingDrawer booking={viewing} onClose={() => setViewing(null)} />}

      <ConfirmDialog
        open={Boolean(pending)}
        onClose={() => setPending(null)}
        onConfirm={applyStatus}
        loading={busy}
        danger={pending?.status === 'CANCELLED'}
        title="Update booking status?"
        confirmLabel={`Mark ${titleCase(pending?.status || '').toLowerCase()}`}
        message={
          pending && (
            <>
              Change <strong>{pending.booking.userName}</strong>&apos;s booking at <strong>{pending.booking.stationName}</strong> from{' '}
              <strong>{titleCase(pending.booking.status)}</strong> to <strong>{titleCase(pending.status)}</strong>?
            </>
          )
        }
      />
    </div>
  )
}

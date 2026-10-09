import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { BatteryCharging, CalendarCheck, CreditCard, QrCode, XCircle } from 'lucide-react'
import { errorMessage, userApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useNow } from '../../lib/useNow'
import { useToast } from '../../lib/contexts'
import { formatINR } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'
import { BookingCard, Countdown } from '../components'
import { canCancel, isPayable, payDeadline } from '../bookingRules'
import CancelBookingDialog from './CancelBookingDialog'

const TABS = [
  ['upcoming', 'Upcoming'],
  ['past', 'Past'],
  ['all', 'All'],
]

export default function Bookings() {
  const [params, setParams] = useSearchParams()
  const tab = TABS.some(([t]) => t === params.get('tab')) ? params.get('tab') : 'upcoming'
  const now = useNow(1000)
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => userApi.myBookings(tab), tab)
  const [cancelling, setCancelling] = useState(null)

  const list = (Array.isArray(data) ? data : []).slice().sort((a, b) =>
    tab === 'upcoming' ? new Date(a.startTime) - new Date(b.startTime) : new Date(b.startTime) - new Date(a.startTime),
  )

  return (
    <div>
      <PageHeader
        title="My bookings"
        subtitle="Manage upcoming sessions and review your charging history."
        actions={
          <Link to="/app/stations" className="btn-primary">
            New booking
          </Link>
        }
      />

      <div role="tablist" className="mb-5 inline-flex rounded-2xl border border-line bg-white p-1">
        {TABS.map(([t, label]) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setParams({ tab: t }, { replace: true })}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${tab === t ? 'bg-brand-600 text-white shadow-sm' : 'text-ink/60 hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {loading && !data ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32" />
          ))}
        </div>
      ) : error && !data ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : list.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={CalendarCheck}
            title={tab === 'upcoming' ? 'No upcoming bookings' : tab === 'past' ? 'No past bookings yet' : 'No bookings yet'}
            message="Find a nearby station and reserve your first slot."
            action={
              <Link to="/app/stations" className="btn-primary">
                Find a station
              </Link>
            }
          />
        </div>
      ) : (
        <div className={`grid grid-cols-1 gap-3 xl:grid-cols-2 ${loading ? 'opacity-60' : ''}`}>
          {list.map((b) => {
            const payable = isPayable(b, now)
            const cancellable = canCancel(b, now)
            const live = b.status === 'CHARGING' || b.status === 'CHECKED_IN'
            const footer =
              payable || cancellable || live || b.status === 'CONFIRMED' ? (
                <>
                  {live && (
                    <Link to={`/app/bookings/${b.id}/session`} className="btn-primary btn-sm mr-auto">
                      <BatteryCharging className="h-3.5 w-3.5" /> {b.status === 'CHARGING' ? 'Live session' : 'Start charging'}
                    </Link>
                  )}
                  {b.status === 'CONFIRMED' && (
                    <Link to={`/app/bookings/${b.id}`} className="btn-ghost btn-sm mr-auto">
                      <QrCode className="h-3.5 w-3.5" /> Check-in QR
                    </Link>
                  )}
                  {payable && (
                    <span className="mr-auto text-xs font-medium text-amber-700">
                      Pay within <Countdown ms={payDeadline(b) - now} />
                    </span>
                  )}
                  {cancellable && (
                    <button className="btn-ghost btn-sm text-red-600 hover:bg-red-50" onClick={() => setCancelling(b)}>
                      <XCircle className="h-3.5 w-3.5" /> Cancel
                    </button>
                  )}
                  {payable && (
                    <Link to={`/app/pay/${b.id}`} className="btn-primary btn-sm">
                      <CreditCard className="h-3.5 w-3.5" /> Pay now
                    </Link>
                  )}
                </>
              ) : null
            return <BookingCard key={b.id} booking={b} to={`/app/bookings/${b.id}`} footer={footer} />
          })}
        </div>
      )}

      <CancelBookingDialog
        booking={cancelling}
        onClose={() => setCancelling(null)}
        onDone={(updated) => {
          setCancelling(null)
          reload()
          toast.success(
            updated?.paymentStatus === 'REFUNDED'
              ? `Booking cancelled. A refund of ${formatINR(updated.amount)} has been issued${updated.paymentMethod === 'WALLET' ? ' to your Terranova Wallet' : ' to your original payment method'}.`
              : 'Booking cancelled.',
          )
        }}
        onError={(err) => toast.error(errorMessage(err), 'Could not cancel')}
      />
    </div>
  )
}

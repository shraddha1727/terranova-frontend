import { useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import { errorMessage, notificationApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useNow } from '../../lib/useNow'
import { useToast } from '../../lib/contexts'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'
import { NotificationItem } from '../notifications'
import { notifyChanged, useOpenNotification } from '../notificationUtils'

export default function Notifications() {
  const toast = useToast()
  const now = useNow(60000)
  const { data, loading, error, reload, setData } = useAsync(() => notificationApi.list())
  const [filter, setFilter] = useState('all')
  const list = Array.isArray(data) ? data : []
  const unread = list.filter((n) => !n.read).length
  const shown = filter === 'unread' ? list.filter((n) => !n.read) : list
  const open = useOpenNotification((n) => setData((l) => (l || []).map((x) => (x.id === n.id ? { ...x, read: true } : x))))

  const markAll = async () => {
    try {
      await notificationApi.markAllRead()
      setData((l) => (l || []).map((n) => ({ ...n, read: true })))
      notifyChanged()
    } catch (err) {
      toast.error(errorMessage(err))
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Notifications"
        subtitle={data ? `${unread} unread` : 'Booking, payment and charging updates'}
        actions={
          <button className="btn-outline" onClick={markAll} disabled={!unread}>
            <CheckCheck className="h-4 w-4" /> Mark all read
          </button>
        }
      />
      <div role="tablist" className="mb-4 inline-flex rounded-2xl border border-line bg-white p-1">
        {[
          ['all', 'All'],
          ['unread', `Unread${unread ? ` (${unread})` : ''}`],
        ].map(([k, label]) => (
          <button
            key={k}
            role="tab"
            aria-selected={filter === k}
            onClick={() => setFilter(k)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${filter === k ? 'bg-brand-600 text-white' : 'text-ink/60 hover:text-ink'}`}
          >
            {label}
          </button>
        ))}
      </div>
      <div className="card p-1.5">
        {loading && !data ? (
          <div className="space-y-2 p-2">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-16" />
            ))}
          </div>
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : shown.length === 0 ? (
          <EmptyState icon={Bell} title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'} message="Updates about your bookings, payments and charging sessions appear here." />
        ) : (
          shown.map((n) => <NotificationItem key={n.id} n={n} onOpen={open} now={now} />)
        )}
      </div>
    </div>
  )
}

import { useEffect } from 'react'
import { BatteryCharging, RefreshCw } from 'lucide-react'
import { adminApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'
import { SessionCard } from '../components'

const POLL_MS = 5000

export default function Sessions() {
  const { data, loading, error, reload } = useAsync(() => adminApi.activeSessions())
  useEffect(() => {
    const t = setInterval(reload, POLL_MS)
    return () => clearInterval(t)
  }, [reload])

  const list = Array.isArray(data) ? data : []
  const totalKw = list.reduce((a, b) => a + (Number(b.session?.powerKw) || 0), 0)
  const totalKwh = list.reduce((a, b) => a + (Number(b.session?.energyKwh) || 0), 0)

  return (
    <div>
      <PageHeader
        title="Live sessions"
        subtitle="Vehicles charging across the network right now · refreshes every 5 s"
        actions={
          <button className="btn-outline" onClick={reload}>
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />
      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Stat label="Charging now" value={data ? list.length : '—'} />
        <Stat label="Combined power" value={data ? `${totalKw.toFixed(0)} kW` : '—'} />
        <Stat label="Energy delivered (live)" value={data ? `${totalKwh.toFixed(1)} kWh` : '—'} />
      </div>
      {loading && !data ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : error && !data ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : list.length === 0 ? (
        <div className="card">
          <EmptyState icon={BatteryCharging} title="No vehicles charging right now" message="Sessions appear here as soon as a checked-in driver starts charging." />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {list.map((b) => (
            <SessionCard key={b.id} b={b} />
          ))}
        </div>
      )}
    </div>
  )
}

function Stat({ label, value }) {
  return (
    <div className="card p-5">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{label}</p>
      <p className="mt-2 font-display text-[28px] font-bold leading-none tabular-nums">{value}</p>
    </div>
  )
}

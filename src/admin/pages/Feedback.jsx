import { useMemo, useState } from 'react'
import { MapPin, MessageCircle, Star } from 'lucide-react'
import { adminApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { formatDate, formatNumber } from '../../lib/format'
import { Avatar, EmptyState, ErrorState, PageHeader, Skeleton, Stars } from '../../components/ui/Feedback'
import { FilterBar, Select } from '../components'

export default function Feedback() {
  const { data, loading, error, reload } = useAsync(() => adminApi.feedback())
  const [rating, setRating] = useState('')
  const [station, setStation] = useState('')
  const list = useMemo(() => (Array.isArray(data) ? data : []), [data])

  const stations = useMemo(() => Array.from(new Set(list.map((f) => f.stationName).filter(Boolean))).sort(), [list])
  const filtered = list.filter((f) => (!rating || String(f.rating) === rating) && (!station || f.stationName === station))

  const avg = list.length ? list.reduce((a, f) => a + (Number(f.rating) || 0), 0) / list.length : 0
  const dist = [5, 4, 3, 2, 1].map((r) => ({ r, n: list.filter((f) => Number(f.rating) === r).length }))
  const max = Math.max(1, ...dist.map((d) => d.n))

  return (
    <div>
      <PageHeader title="Feedback" subtitle="What drivers say about your stations." />

      {loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-36" />
          ))}
        </div>
      ) : error && !data ? (
        <div className="card">
          <ErrorState message={error} onRetry={reload} />
        </div>
      ) : (
        <div className="grid gap-5 xl:grid-cols-[320px_1fr]">
          <aside className="card h-fit p-5">
            <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">Average rating</p>
            <div className="mt-2 flex items-end gap-2">
              <span className="font-display text-5xl font-bold">{avg.toFixed(1)}</span>
              <span className="pb-1.5 text-sm text-ink/50">/ 5</span>
            </div>
            <Stars value={avg} size="h-5 w-5" />
            <p className="mt-1 text-xs text-ink/50">{formatNumber(list.length)} reviews</p>
            <ul className="mt-5 space-y-2">
              {dist.map(({ r, n }) => (
                <li key={r}>
                  <button
                    onClick={() => setRating(rating === String(r) ? '' : String(r))}
                    className={`flex w-full items-center gap-2 rounded-lg px-1.5 py-1 text-sm transition hover:bg-paper ${rating === String(r) ? 'bg-brand-50' : ''}`}
                  >
                    <span className="flex w-8 items-center gap-0.5 text-ink/70">
                      {r} <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    </span>
                    <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                      <span className="block h-full rounded-full bg-amber-400" style={{ width: `${(n / max) * 100}%` }} />
                    </span>
                    <span className="w-8 text-right text-xs text-ink/50">{n}</span>
                  </button>
                </li>
              ))}
            </ul>
          </aside>

          <div className="card overflow-hidden">
            <FilterBar>
              <Select value={rating} onChange={setRating} allLabel="All ratings" options={['5', '4', '3', '2', '1'].map((r) => ({ value: r, label: `${r} star${r === '1' ? '' : 's'}` }))} />
              <Select value={station} onChange={setStation} allLabel="All stations" options={stations.map((s) => ({ value: s, label: s }))} className="max-w-[260px]" />
            </FilterBar>
            {filtered.length === 0 ? (
              <EmptyState icon={MessageCircle} title="No feedback yet" message={list.length ? 'No reviews match your filters.' : 'Ratings from drivers will appear here.'} />
            ) : (
              <ul className="divide-y divide-line">
                {filtered.map((f) => (
                  <li key={f.id} className="flex gap-4 p-5">
                    <Avatar name={f.userName} className="h-10 w-10 text-sm" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold">{f.userName}</p>
                        <span className="text-xs text-ink/45">{formatDate(f.createdAt)}</span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-3">
                        <Stars value={f.rating} />
                        {f.stationName && (
                          <span className="inline-flex items-center gap-1 text-xs text-ink/55">
                            <MapPin className="h-3 w-3" /> {f.stationName}
                          </span>
                        )}
                      </div>
                      {f.comments && <p className="mt-2 text-sm leading-relaxed text-ink/75">“{f.comments}”</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

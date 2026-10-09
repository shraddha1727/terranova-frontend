import { useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { Eye, MapPin, Pencil, Plus, PlugZap, Star, Trash2, Zap } from 'lucide-react'
import { adminApi, errorMessage } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { STATION_STATUSES } from '../../lib/constants'
import { formatINR, titleCase } from '../../lib/format'
import { ConfirmDialog } from '../../components/ui/Modal'
import { EmptyState, ErrorState, PageHeader, StatusBadge, TableSkeleton } from '../../components/ui/Feedback'
import { FilterBar, IconBtn, SearchInput, Select, TableWrap } from '../components'
import StationFormModal from './StationFormModal'
import StationDrawer from './StationDrawer'

export default function Stations() {
  const toast = useToast()
  const navigate = useNavigate()
  const { stationId } = useParams()
  const { data, loading, error, reload, setData } = useAsync(() => adminApi.stations())
  const [q, setQ] = useState('')
  const [status, setStatus] = useState('')
  const [editing, setEditing] = useState(null) // null | {} (new) | station
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const stations = useMemo(() => (Array.isArray(data) ? data : []), [data])
  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase()
    return stations.filter(
      (st) =>
        (!status || st.status === status) &&
        (!s || [st.name, st.address, st.city].some((f) => String(f || '').toLowerCase().includes(s))),
    )
  }, [stations, q, status])

  const replace = (updated) => setData((list) => (list || []).map((s) => (s.id === updated.id ? { ...s, ...updated } : s)))

  const changeStatus = async (st, next) => {
    if (next === st.status) return
    try {
      const updated = await adminApi.setStationStatus(st.id, next)
      replace(updated || { ...st, status: next })
      toast.success(`${st.name} is now ${titleCase(next).toLowerCase()}.`)
    } catch (err) {
      toast.error(errorMessage(err), 'Status not changed')
    }
  }

  const doDelete = async () => {
    setBusy(true)
    try {
      await adminApi.deleteStation(deleting.id)
      setData((list) => (list || []).filter((s) => s.id !== deleting.id))
      toast.success(`${deleting.name} was deleted.`)
      setDeleting(null)
    } catch (err) {
      if (err?.response?.status === 409) {
        toast.warning(
          `${errorMessage(err, 'This station has bookings.')} Set it to Inactive instead to hide it from drivers.`,
          'Station has booking history',
        )
        setDeleting(null)
      } else {
        toast.error(errorMessage(err), 'Delete failed')
      }
    } finally {
      setBusy(false)
    }
  }

  const onSaved = (saved, isNew) => {
    if (isNew) setData((list) => [saved, ...(list || [])])
    else replace(saved)
    setEditing(null)
    toast.success(isNew ? `${saved.name} created.` : `${saved.name} updated.`)
  }

  const drawerStation = stationId ? stations.find((s) => s.id === stationId) : null

  return (
    <div>
      <PageHeader
        title="Stations"
        subtitle={`${stations.length} stations across the network`}
        actions={
          <button className="btn-primary" onClick={() => setEditing({})}>
            <Plus className="h-4 w-4" /> New station
          </button>
        }
      />

      <div className="card overflow-hidden">
        <FilterBar>
          <SearchInput value={q} onChange={setQ} placeholder="Search name, address or city" className="sm:w-80" />
          <Select value={status} onChange={setStatus} options={STATION_STATUSES} allLabel="All statuses" />
        </FilterBar>

        {loading && !data ? (
          <TableSkeleton rows={6} cols={6} />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Zap}
            title={stations.length ? 'No stations match your filters' : 'No stations yet'}
            message={stations.length ? 'Try a different search or status.' : 'Add your first charging station to get started.'}
            action={
              !stations.length && (
                <button className="btn-primary" onClick={() => setEditing({})}>
                  <Plus className="h-4 w-4" /> New station
                </button>
              )
            }
          />
        ) : (
          <TableWrap>
            <table className="table-base">
              <thead>
                <tr>
                  <th>Station</th>
                  <th>City</th>
                  <th>Points</th>
                  <th>Pricing</th>
                  <th>Rating</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.id}>
                    <td className="min-w-[220px]">
                      <button onClick={() => navigate(`/admin/stations/${s.id}`)} className="text-left">
                        <p className="font-semibold text-ink hover:text-brand-600">{s.name}</p>
                        <p className="mt-0.5 flex items-center gap-1 text-xs text-ink/50">
                          <MapPin className="h-3 w-3" /> {s.address}
                        </p>
                      </button>
                    </td>
                    <td className="whitespace-nowrap">{s.city}</td>
                    <td className="whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <PlugZap className="h-4 w-4 text-brand-500" />
                        {s.availablePoints ?? 0}
                        <span className="text-ink/40">/ {s.totalPoints ?? 0}</span>
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <p className="font-medium">{formatINR(s.pricePerHour)}/hr</p>
                      <p className="text-xs text-ink/50">{formatINR(s.pricePerKwh)}/kWh</p>
                    </td>
                    <td className="whitespace-nowrap">
                      {s.ratingCount ? (
                        <span className="inline-flex items-center gap-1">
                          <Star className="h-4 w-4 fill-amber-400 text-amber-400" />
                          {Number(s.averageRating).toFixed(1)}
                          <span className="text-xs text-ink/40">({s.ratingCount})</span>
                        </span>
                      ) : (
                        <span className="text-ink/40">—</span>
                      )}
                    </td>
                    <td>
                      <div className="flex flex-col items-start gap-1.5">
                        <StatusBadge status={s.status} />
                        <select
                          aria-label="Change status"
                          className="rounded-lg border border-line bg-white px-2 py-1 text-xs text-ink/70"
                          value={s.status}
                          onChange={(e) => changeStatus(s, e.target.value)}
                        >
                          {STATION_STATUSES.map((o) => (
                            <option key={o} value={o}>
                              {titleCase(o)}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td>
                      <div className="flex justify-end gap-1">
                        <IconBtn title="Manage points" onClick={() => navigate(`/admin/stations/${s.id}`)}>
                          <Eye className="h-4 w-4" />
                        </IconBtn>
                        <IconBtn title="Edit" onClick={() => setEditing(s)}>
                          <Pencil className="h-4 w-4" />
                        </IconBtn>
                        <IconBtn title="Delete" danger onClick={() => setDeleting(s)}>
                          <Trash2 className="h-4 w-4" />
                        </IconBtn>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </div>

      {editing && <StationFormModal station={editing} onClose={() => setEditing(null)} onSaved={onSaved} />}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        loading={busy}
        title="Delete station?"
        confirmLabel="Delete station"
        message={
          <>
            <strong>{deleting?.name}</strong> and its charging points will be permanently removed. Stations with booking history can&apos;t be
            deleted — set them to Inactive instead.
          </>
        }
      />

      {stationId && (
        <StationDrawer
          stationId={stationId}
          station={drawerStation}
          onClose={() => navigate('/admin/stations')}
          onEdit={(s) => setEditing(s)}
          onPointsChanged={reload}
        />
      )}
    </div>
  )
}

import { useState } from 'react'
import { Clock, IndianRupee, MapPin, Pencil, Plus, PlugZap, Star, Trash2 } from 'lucide-react'
import { adminApi, errorMessage, publicApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { CONNECTOR_LABELS, CONNECTOR_TYPES, POINT_STATUSES } from '../../lib/constants'
import { formatINR, titleCase } from '../../lib/format'
import { ConfirmDialog, Drawer, Modal } from '../../components/ui/Modal'
import { EmptyState, ErrorState, Skeleton, StatusBadge } from '../../components/ui/Feedback'
import { Field, IconBtn } from '../components'

export default function StationDrawer({ stationId, station: fromList, onClose, onEdit, onPointsChanged }) {
  const toast = useToast()
  const stationQ = useAsync(() => (fromList ? Promise.resolve(fromList) : publicApi.station(stationId)), `${stationId}-${fromList ? 1 : 0}`)
  const points = useAsync(() => adminApi.points(stationId), stationId)
  const [pointForm, setPointForm] = useState(null) // null | {} | point
  const [deleting, setDeleting] = useState(null)
  const [busy, setBusy] = useState(false)

  const s = fromList || stationQ.data
  const list = Array.isArray(points.data) ? points.data : []

  const afterChange = () => {
    points.reload()
    onPointsChanged?.()
  }

  const changeStatus = async (p, status) => {
    try {
      const updated = await adminApi.setPointStatus(p.id, status)
      points.setData((arr) => (arr || []).map((x) => (x.id === p.id ? { ...x, ...(updated || { status }) } : x)))
      onPointsChanged?.()
      toast.success(`Point ${p.pointNumber} set to ${titleCase(status).toLowerCase()}.`)
    } catch (err) {
      toast.error(errorMessage(err), 'Status not changed')
    }
  }

  const doDelete = async () => {
    setBusy(true)
    try {
      await adminApi.deletePoint(deleting.id)
      toast.success(`Point ${deleting.pointNumber} deleted.`)
      setDeleting(null)
      afterChange()
    } catch (err) {
      toast.error(errorMessage(err), 'Delete failed')
      if (err?.response?.status === 409) setDeleting(null)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Drawer open onClose={onClose} title={s?.name || 'Station'} subtitle={s ? `${s.address}, ${s.city}` : 'Loading…'} width="max-w-2xl">
      {!s && stationQ.loading ? (
        <div className="space-y-3">
          <Skeleton className="h-28 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      ) : !s ? (
        <div className="card">
          <ErrorState message={stationQ.error || 'Station not found.'} onRetry={stationQ.reload} />
        </div>
      ) : (
        <div className="space-y-5">
          <div className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <StatusBadge status={s.status} />
              <button className="btn-outline btn-sm" onClick={() => onEdit(s)}>
                <Pencil className="h-3.5 w-3.5" /> Edit station
              </button>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
              <Info icon={IndianRupee} label="Per hour" value={formatINR(s.pricePerHour)} />
              <Info icon={IndianRupee} label="Per kWh" value={formatINR(s.pricePerKwh)} />
              <Info icon={Clock} label="Hours" value={s.openingHours || '—'} />
              <Info
                icon={Star}
                label="Rating"
                value={s.ratingCount ? `${Number(s.averageRating).toFixed(1)} (${s.ratingCount})` : 'No ratings'}
              />
            </dl>
            <p className="mt-4 flex items-center gap-1.5 text-xs text-ink/50">
              <MapPin className="h-3.5 w-3.5" /> {Number(s.latitude).toFixed(5)}, {Number(s.longitude).toFixed(5)}
            </p>
            {s.amenities?.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-1.5">
                {s.amenities.map((a) => (
                  <span key={a} className="rounded-lg bg-brand-50 px-2 py-1 text-xs font-medium text-brand-700">
                    {a}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div>
                <h3 className="font-display font-bold">Charging points</h3>
                <p className="text-xs text-ink/50">
                  {list.filter((p) => p.status === 'AVAILABLE').length} of {list.length} available
                </p>
              </div>
              <button className="btn-primary btn-sm" onClick={() => setPointForm({})}>
                <Plus className="h-3.5 w-3.5" /> Add point
              </button>
            </div>

            {points.loading && !points.data ? (
              <div className="space-y-2 p-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-14 w-full" />
                ))}
              </div>
            ) : points.error && !points.data ? (
              <ErrorState message={points.error} onRetry={points.reload} />
            ) : list.length === 0 ? (
              <EmptyState icon={PlugZap} title="No charging points" message="Add the first charging point for this station." />
            ) : (
              <ul className="divide-y divide-line">
                {list.map((p) => (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 font-display text-sm font-bold text-lime-soft">
                      {p.pointNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{CONNECTOR_LABELS[p.connectorType] || p.connectorType}</p>
                      <p className="text-xs text-ink/50">{p.powerKw} kW</p>
                    </div>
                    <select
                      aria-label={`Status of ${p.pointNumber}`}
                      className="rounded-lg border border-line bg-white px-2 py-1.5 text-xs"
                      value={p.status}
                      onChange={(e) => changeStatus(p, e.target.value)}
                    >
                      {POINT_STATUSES.map((o) => (
                        <option key={o} value={o}>
                          {titleCase(o)}
                        </option>
                      ))}
                    </select>
                    <StatusBadge status={p.status} />
                    <div className="flex">
                      <IconBtn title="Edit point" onClick={() => setPointForm(p)}>
                        <Pencil className="h-4 w-4" />
                      </IconBtn>
                      <IconBtn title="Delete point" danger onClick={() => setDeleting(p)}>
                        <Trash2 className="h-4 w-4" />
                      </IconBtn>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      )}

      {pointForm && (
        <PointFormModal
          stationId={stationId}
          point={pointForm}
          existing={list}
          onClose={() => setPointForm(null)}
          onSaved={(isNew) => {
            setPointForm(null)
            toast.success(isNew ? 'Charging point added.' : 'Charging point updated.')
            afterChange()
          }}
        />
      )}

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={doDelete}
        loading={busy}
        title="Delete charging point?"
        confirmLabel="Delete point"
        message={`Point ${deleting?.pointNumber} will be removed from this station. This cannot be undone.`}
      />
    </Drawer>
  )
}

function Info({ icon: Icon, label, value }) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-xs text-ink/50">
        <Icon className="h-3 w-3" /> {label}
      </dt>
      <dd className="mt-0.5 font-semibold">{value}</dd>
    </div>
  )
}

function PointFormModal({ stationId, point, existing, onClose, onSaved }) {
  const isNew = !point.id
  const [form, setForm] = useState({
    pointNumber: point.pointNumber || `P${existing.length + 1}`,
    connectorType: point.connectorType || 'CCS2',
    powerKw: point.powerKw ?? 60,
    status: point.status || 'AVAILABLE',
  })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const toast = useToast()

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    const v = {}
    if (!form.pointNumber.trim()) v.pointNumber = 'Point number is required'
    if (!(Number(form.powerKw) > 0)) v.powerKw = 'Power must be greater than 0'
    setErrors(v)
    if (Object.keys(v).length) return
    setSaving(true)
    const body = { pointNumber: form.pointNumber.trim(), connectorType: form.connectorType, powerKw: Number(form.powerKw), status: form.status }
    try {
      if (isNew) await adminApi.createPoint(stationId, body)
      else await adminApi.updatePoint(point.id, body)
      onSaved(isNew)
    } catch (err) {
      const details = err?.response?.data?.details
      if (details) setErrors(details)
      toast.error(errorMessage(err), 'Could not save point')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={saving ? undefined : onClose}
      size="sm"
      title={isNew ? 'Add charging point' : `Edit point ${point.pointNumber}`}
      footer={
        <>
          <button className="btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="point-form" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Add point' : 'Save'}
          </button>
        </>
      }
    >
      <form id="point-form" onSubmit={submit} className="grid grid-cols-2 gap-4" noValidate>
        <Field label="Point number" error={errors.pointNumber}>
          <input className="input" value={form.pointNumber} onChange={set('pointNumber')} />
        </Field>
        <Field label="Power (kW)" error={errors.powerKw}>
          <input className="input" type="number" min="1" value={form.powerKw} onChange={set('powerKw')} />
        </Field>
        <Field label="Connector">
          <select className="input" value={form.connectorType} onChange={set('connectorType')}>
            {CONNECTOR_TYPES.map((c) => (
              <option key={c} value={c}>
                {CONNECTOR_LABELS[c]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Status">
          <select className="input" value={form.status} onChange={set('status')}>
            {POINT_STATUSES.map((c) => (
              <option key={c} value={c}>
                {titleCase(c)}
              </option>
            ))}
          </select>
        </Field>
      </form>
    </Modal>
  )
}

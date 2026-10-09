import { useState } from 'react'
import { MapPin, MessageSquareReply, MessageSquareWarning } from 'lucide-react'
import { adminApi, errorMessage } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { COMPLAINT_STATUSES } from '../../lib/constants'
import { formatDateTime, titleCase } from '../../lib/format'
import { Modal } from '../../components/ui/Modal'
import { Avatar, EmptyState, ErrorState, PageHeader, StatusBadge, TableSkeleton } from '../../components/ui/Feedback'
import { Field, FilterBar, Select } from '../components'

export default function Complaints() {
  const [status, setStatus] = useState('')
  const [responding, setResponding] = useState(null)
  const toast = useToast()
  const { data, loading, error, reload, setData } = useAsync(() => adminApi.complaints({ status }), status)
  const list = Array.isArray(data) ? data : []

  const counts = COMPLAINT_STATUSES.reduce((acc, s) => ({ ...acc, [s]: list.filter((c) => c.status === s).length }), {})

  return (
    <div>
      <PageHeader title="Complaints" subtitle="Driver issues and their resolution status." />

      <div className="card overflow-hidden">
        <FilterBar>
          <div className="flex flex-wrap gap-1.5">
            {['', ...COMPLAINT_STATUSES].map((s) => (
              <button
                key={s || 'all'}
                onClick={() => setStatus(s)}
                className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                  status === s ? 'bg-brand-600 text-white' : 'border border-line bg-white text-ink/70 hover:border-brand-300'
                }`}
              >
                {s ? titleCase(s) : 'All'}
                {!status && s && data ? <span className="ml-1.5 text-xs opacity-60">{counts[s]}</span> : null}
              </button>
            ))}
          </div>
        </FilterBar>

        {loading && !data ? (
          <TableSkeleton rows={5} cols={3} />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : list.length === 0 ? (
          <EmptyState icon={MessageSquareWarning} title="No complaints" message={status ? `No ${titleCase(status).toLowerCase()} complaints.` : 'Nothing to resolve — great work!'} />
        ) : (
          <ul className={`divide-y divide-line ${loading ? 'opacity-60' : ''}`}>
            {list.map((c) => (
              <li key={c.id} className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start">
                <Avatar name={c.userName} className="hidden h-10 w-10 text-sm sm:inline-flex" />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-ink">{c.subject}</h3>
                    <StatusBadge status={c.status} />
                  </div>
                  <p className="mt-1 text-xs text-ink/50">
                    {c.userName} · {formatDateTime(c.createdAt)}
                    {c.stationName && (
                      <span className="ml-2 inline-flex items-center gap-1">
                        <MapPin className="h-3 w-3" /> {c.stationName}
                      </span>
                    )}
                  </p>
                  <p className="mt-2.5 whitespace-pre-line text-sm leading-relaxed text-ink/75">{c.description}</p>
                  {c.adminResponse && (
                    <div className="mt-3 rounded-xl border-l-4 border-brand-500 bg-brand-50/70 px-4 py-3 text-sm">
                      <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Admin response</p>
                      <p className="mt-1 whitespace-pre-line text-ink/80">{c.adminResponse}</p>
                      {c.updatedAt && <p className="mt-1 text-xs text-ink/45">Updated {formatDateTime(c.updatedAt)}</p>}
                    </div>
                  )}
                </div>
                <button className="btn-outline btn-sm shrink-0 self-start" onClick={() => setResponding(c)}>
                  <MessageSquareReply className="h-4 w-4" /> Respond
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {responding && (
        <RespondModal
          complaint={responding}
          onClose={() => setResponding(null)}
          onSaved={(updated) => {
            setData((arr) => {
              const next = (arr || []).map((x) => (x.id === updated.id ? { ...x, ...updated } : x))
              return status ? next.filter((x) => x.status === status) : next
            })
            setResponding(null)
            toast.success('Complaint updated.')
          }}
          onError={(err) => toast.error(errorMessage(err), 'Could not update complaint')}
        />
      )}
    </div>
  )
}

function RespondModal({ complaint, onClose, onSaved, onError }) {
  const [status, setStatus] = useState(complaint.status === 'OPEN' ? 'IN_PROGRESS' : complaint.status)
  const [response, setResponse] = useState(complaint.adminResponse || '')
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      const body = { status, adminResponse: response.trim() }
      const updated = await adminApi.updateComplaint(complaint.id, body)
      onSaved(updated || { ...complaint, ...body })
    } catch (err) {
      onError(err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open
      onClose={saving ? undefined : onClose}
      title="Respond to complaint"
      subtitle={complaint.subject}
      footer={
        <>
          <button className="btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="respond-form" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save response'}
          </button>
        </>
      }
    >
      <div className="mb-5 rounded-xl bg-paper p-4 text-sm">
        <p className="text-xs text-ink/50">
          {complaint.userName}
          {complaint.stationName ? ` · ${complaint.stationName}` : ''}
        </p>
        <p className="mt-1.5 whitespace-pre-line text-ink/75">{complaint.description}</p>
      </div>
      <form id="respond-form" onSubmit={submit} className="space-y-4">
        <Field label="Status">
          <Select value={status} onChange={setStatus} options={COMPLAINT_STATUSES} className="w-full" />
        </Field>
        <Field label="Response to driver">
          <textarea
            className="input min-h-[120px] resize-y"
            value={response}
            onChange={(e) => setResponse(e.target.value)}
            placeholder="Thanks for flagging this — our technician has replaced the faulty connector at P2…"
          />
        </Field>
      </form>
    </Modal>
  )
}

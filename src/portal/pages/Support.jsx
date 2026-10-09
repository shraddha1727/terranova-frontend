import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { MessageSquareWarning, Send, Star } from 'lucide-react'
import { errorMessage, publicApi, userApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { formatDateTime } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from '../../components/ui/Feedback'
import { Field } from '../../admin/components'

const TABS = [
  ['rate', 'Rate a station', Star],
  ['complaint', 'Raise a complaint', MessageSquareWarning],
]

export default function Support() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'complaint' ? 'complaint' : 'rate'
  const presetStation = params.get('station') || ''
  const stations = useAsync(() => publicApi.stations())
  const complaints = useAsync(() => userApi.myComplaints())
  const stationList = Array.isArray(stations.data) ? stations.data : []

  return (
    <div>
      <PageHeader title="Help & support" subtitle="Tell us how your charge went, or let us know if something went wrong." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.1fr]">
        <section className="card h-fit overflow-hidden">
          <div role="tablist" className="grid grid-cols-2 border-b border-line">
            {TABS.map(([t, label, Icon]) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setParams({ tab: t, ...(presetStation ? { station: presetStation } : {}) }, { replace: true })}
                className={`flex items-center justify-center gap-2 py-3.5 text-sm font-semibold transition ${
                  tab === t ? 'border-b-2 border-brand-600 text-brand-700' : 'text-ink/55 hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4" /> {label}
              </button>
            ))}
          </div>
          <div className="p-5">
            {tab === 'rate' ? (
              <RateForm key={`r-${presetStation}`} stations={stationList} preset={presetStation} />
            ) : (
              <ComplaintForm key={`c-${presetStation}`} stations={stationList} preset={presetStation} onCreated={complaints.reload} />
            )}
          </div>
        </section>

        <section className="card overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display font-bold">My complaints</h2>
            <p className="text-xs text-ink/50">Track status and replies from the TERRANOVA team.</p>
          </div>
          {complaints.loading && !complaints.data ? (
            <div className="space-y-2 p-4">
              <Skeleton className="h-20" />
              <Skeleton className="h-20" />
            </div>
          ) : complaints.error && !complaints.data ? (
            <ErrorState message={complaints.error} onRetry={complaints.reload} />
          ) : !complaints.data?.length ? (
            <EmptyState icon={MessageSquareWarning} title="No complaints raised" message="We hope it stays that way!" />
          ) : (
            <ul className="divide-y divide-line">
              {complaints.data
                .slice()
                .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
                .map((c) => (
                  <li key={c.id} className="p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-semibold">{c.subject}</p>
                      <StatusBadge status={c.status} />
                    </div>
                    <p className="mt-0.5 text-xs text-ink/50">
                      {formatDateTime(c.createdAt)}
                      {c.stationName ? ` · ${c.stationName}` : ''}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-sm text-ink/75">{c.description}</p>
                    {c.adminResponse ? (
                      <div className="mt-3 rounded-xl border-l-4 border-brand-500 bg-brand-50/70 px-4 py-3 text-sm">
                        <p className="text-xs font-semibold uppercase tracking-wide text-brand-700">TERRANOVA support replied</p>
                        <p className="mt-1 whitespace-pre-line text-ink/80">{c.adminResponse}</p>
                      </div>
                    ) : (
                      <p className="mt-2 text-xs italic text-ink/45">Awaiting a response from our team.</p>
                    )}
                  </li>
                ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

function StationSelect({ stations, value, onChange, optional }) {
  return (
    <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{optional ? 'Not related to a station' : 'Select a station'}</option>
      {stations.map((s) => (
        <option key={s.id} value={s.id}>
          {s.name} — {s.city}
        </option>
      ))}
    </select>
  )
}

function RateForm({ stations, preset }) {
  const toast = useToast()
  const [stationId, setStationId] = useState(preset)
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comments, setComments] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const v = {}
    if (!stationId) v.stationId = 'Choose the station you charged at'
    if (!rating) v.rating = 'Tap a star to rate'
    setErrors(v)
    if (Object.keys(v).length) return
    setSaving(true)
    try {
      await userApi.addFeedback({ stationId, rating, comments: comments.trim() })
      toast.success('Thanks! Your review has been posted.')
      setRating(0)
      setComments('')
    } catch (err) {
      const d = err?.response?.data?.details
      if (d) setErrors(d)
      toast.error(errorMessage(err), 'Review not posted')
    } finally {
      setSaving(false)
    }
  }

  const labels = ['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent']
  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Station" error={errors.stationId}>
        <StationSelect stations={stations} value={stationId} onChange={setStationId} />
      </Field>
      <Field label="Your rating" error={errors.rating}>
        <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="Rating">
          {[1, 2, 3, 4, 5].map((i) => (
            <button
              key={i}
              type="button"
              role="radio"
              aria-checked={rating === i}
              aria-label={`${i} star${i > 1 ? 's' : ''}`}
              onMouseEnter={() => setHover(i)}
              onClick={() => setRating(i)}
              className="rounded-lg p-1 transition hover:scale-110"
            >
              <Star className={`h-8 w-8 ${(hover || rating) >= i ? 'fill-amber-400 text-amber-400' : 'text-ink/20'}`} />
            </button>
          ))}
          <span className="ml-2 text-sm font-medium text-ink/60">{labels[hover || rating]}</span>
        </div>
      </Field>
      <Field label="Comments" error={errors.comments}>
        <textarea className="input min-h-[110px] resize-y" value={comments} onChange={(e) => setComments(e.target.value)} placeholder="Fast charging, clean restrooms…" maxLength={1000} />
      </Field>
      <button className="btn-primary w-full py-3" disabled={saving}>
        <Send className="h-4 w-4" /> {saving ? 'Posting…' : 'Post review'}
      </button>
    </form>
  )
}

function ComplaintForm({ stations, preset, onCreated }) {
  const toast = useToast()
  const [stationId, setStationId] = useState(preset)
  const [subject, setSubject] = useState('')
  const [description, setDescription] = useState('')
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)

  const submit = async (e) => {
    e.preventDefault()
    const v = {}
    if (!subject.trim()) v.subject = 'Add a short subject'
    if (description.trim().length < 10) v.description = 'Please describe the issue (at least 10 characters)'
    setErrors(v)
    if (Object.keys(v).length) return
    setSaving(true)
    try {
      await userApi.addComplaint({ stationId: stationId || undefined, subject: subject.trim(), description: description.trim() })
      toast.success('Complaint submitted. Our team will get back to you soon.')
      setSubject('')
      setDescription('')
      onCreated?.()
    } catch (err) {
      const d = err?.response?.data?.details
      if (d) setErrors(d)
      toast.error(errorMessage(err), 'Complaint not submitted')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4" noValidate>
      <Field label="Station (optional)" error={errors.stationId}>
        <StationSelect stations={stations} value={stationId} onChange={setStationId} optional />
      </Field>
      <Field label="Subject" error={errors.subject}>
        <input className="input" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="e.g. Connector not locking" maxLength={120} />
      </Field>
      <Field label="Describe the issue" error={errors.description}>
        <textarea
          className="input min-h-[130px] resize-y"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="What happened, which charging point, and when?"
          maxLength={2000}
        />
      </Field>
      <button className="btn-primary w-full py-3" disabled={saving}>
        <Send className="h-4 w-4" /> {saving ? 'Submitting…' : 'Submit complaint'}
      </button>
    </form>
  )
}

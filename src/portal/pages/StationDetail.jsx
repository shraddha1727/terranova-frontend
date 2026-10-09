import { Link, useParams } from 'react-router-dom'
import { MapContainer, Marker, TileLayer } from 'react-leaflet'
import { ArrowLeft, CalendarPlus, Clock, ExternalLink, IndianRupee, MapPin, MessageSquare, PlugZap, Star, Zap } from 'lucide-react'
import { publicApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { CONNECTOR_LABELS } from '../../lib/constants'
import { formatDate, formatINR } from '../../lib/format'
import { Avatar, EmptyState, ErrorState, Skeleton, StatusBadge, Stars } from '../../components/ui/Feedback'
import { OSM_ATTRIBUTION, OSM_TILES, directionsUrl, hasCoords, stationIcon } from '../../components/map/mapUtils'
import { AvailabilityPill } from '../components'

export default function StationDetail() {
  const { id } = useParams()
  const station = useAsync(() => publicApi.station(id), id)
  const points = useAsync(() => publicApi.points(id), id)
  const reviews = useAsync(() => publicApi.feedback(id), id)

  const s = station.data
  const pts = Array.isArray(points.data) ? points.data : []
  const revs = Array.isArray(reviews.data) ? reviews.data : []
  const bookable = s?.status === 'ACTIVE'

  if (station.loading && !s)
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  if (!s)
    return (
      <div className="card">
        <ErrorState
          message={station.error?.includes('not found') || station.error?.includes('Not Found') ? 'This station does not exist.' : station.error}
          onRetry={station.reload}
        />
      </div>
    )

  return (
    <div>
      <Link to="/app/stations" className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> All stations
      </Link>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="relative h-52 sm:h-64">
              {hasCoords(s) ? (
                <MapContainer
                  center={[Number(s.latitude), Number(s.longitude)]}
                  zoom={15}
                  scrollWheelZoom={false}
                  dragging={false}
                  zoomControl={false}
                  style={{ height: '100%', width: '100%' }}
                >
                  <TileLayer url={OSM_TILES} attribution={OSM_ATTRIBUTION} />
                  <Marker position={[Number(s.latitude), Number(s.longitude)]} icon={stationIcon(s.status, true, s.availablePoints)} />
                </MapContainer>
              ) : (
                <div className="flex h-full items-center justify-center bg-brand-50 text-brand-600">
                  <MapPin className="h-10 w-10" />
                </div>
              )}
            </div>
            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl font-bold sm:text-3xl">{s.name}</h1>
                  <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/60">
                    <MapPin className="h-4 w-4" /> {[s.address, s.city].filter(Boolean).join(', ')}
                  </p>
                </div>
                <AvailabilityPill station={s} />
              </div>
              <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-4">
                <Info icon={IndianRupee} label="Per hour" value={formatINR(s.pricePerHour)} />
                <Info icon={Zap} label="Energy rate" value={`${formatINR(s.pricePerKwh)}/kWh`} />
                <Info icon={Clock} label="Open" value={s.openingHours || '—'} />
                <Info icon={Star} label="Rating" value={s.ratingCount ? `${Number(s.averageRating).toFixed(1)} · ${s.ratingCount} reviews` : 'No reviews yet'} />
              </dl>
              {s.amenities?.length > 0 && (
                <div className="mt-5">
                  <p className="label">Amenities</p>
                  <div className="flex flex-wrap gap-2">
                    {s.amenities.map((a) => (
                      <span key={a} className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-medium text-brand-700">
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <div className="mt-6 flex flex-col gap-2 sm:flex-row">
                {bookable ? (
                  <Link to={`/app/book/${s.id}`} className="btn-primary px-6 py-3">
                    <CalendarPlus className="h-4 w-4" /> Book a slot
                  </Link>
                ) : (
                  <span className="btn-outline cursor-not-allowed px-6 py-3 opacity-60">Not accepting bookings ({s.status?.toLowerCase()})</span>
                )}
                {hasCoords(s) && (
                  <a href={directionsUrl(s.latitude, s.longitude)} target="_blank" rel="noreferrer" className="btn-outline px-6 py-3">
                    <ExternalLink className="h-4 w-4" /> Directions
                  </a>
                )}
              </div>
            </div>
          </section>

          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display font-bold">Reviews</h2>
              <Link to={`/app/support?tab=rate&station=${s.id}`} className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
                <MessageSquare className="h-4 w-4" /> Write a review
              </Link>
            </div>
            {reviews.loading && !reviews.data ? (
              <div className="space-y-2 p-4">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
            ) : reviews.error && !reviews.data ? (
              <ErrorState message={reviews.error} onRetry={reviews.reload} />
            ) : revs.length === 0 ? (
              <EmptyState icon={Star} title="No reviews yet" message="Be the first to rate this station after your charge." />
            ) : (
              <ul className="divide-y divide-line">
                {revs.map((f) => (
                  <li key={f.id} className="flex gap-3 p-5">
                    <Avatar name={f.userName} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="font-semibold">{f.userName}</p>
                        <span className="text-xs text-ink/45">{formatDate(f.createdAt)}</span>
                      </div>
                      <Stars value={f.rating} />
                      {f.comments && <p className="mt-1.5 text-sm text-ink/75">{f.comments}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="h-fit lg:sticky lg:top-24">
          <section className="card overflow-hidden">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display font-bold">Charging points</h2>
              <p className="text-xs text-ink/50">
                {pts.filter((p) => p.status === 'AVAILABLE').length} of {pts.length} available now
              </p>
            </div>
            {points.loading && !points.data ? (
              <div className="space-y-2 p-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-14" />
                ))}
              </div>
            ) : points.error && !points.data ? (
              <ErrorState message={points.error} onRetry={points.reload} />
            ) : pts.length === 0 ? (
              <EmptyState icon={PlugZap} title="No charging points listed" />
            ) : (
              <ul className="divide-y divide-line">
                {pts.map((p) => (
                  <li key={p.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-600 font-display text-sm font-bold text-lime-soft">
                      {p.pointNumber}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{CONNECTOR_LABELS[p.connectorType] || p.connectorType}</p>
                      <p className="text-xs text-ink/50">{Number(p.powerKw)} kW</p>
                    </div>
                    <div className="flex flex-col items-end gap-1.5">
                      <StatusBadge status={p.status} />
                      {bookable && p.status !== 'OUT_OF_SERVICE' && (
                        <Link to={`/app/book/${s.id}?point=${p.id}`} className="text-xs font-semibold text-brand-600 hover:text-brand-800">
                          Book this →
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </aside>
      </div>
    </div>
  )
}

function Info({ icon: Icon, label, value }) {
  return (
    <div>
      <dt className="flex items-center gap-1 text-xs text-ink/50">
        <Icon className="h-3 w-3" /> {label}
      </dt>
      <dd className="mt-0.5 text-sm font-semibold">{value}</dd>
    </div>
  )
}

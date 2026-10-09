import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { LocateFixed, MapPin, X } from 'lucide-react'
import { publicApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useGeolocation } from '../../lib/useGeolocation'
import { formatINR } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'
import { SearchInput } from '../../admin/components'
import { INDIA_CENTER, OSM_ATTRIBUTION, OSM_TILES, hasCoords, stationIcon, youAreHereIcon } from '../../components/map/mapUtils'
import { AvailabilityPill, StationCard } from '../components'

function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

function FitBounds({ stations, me }) {
  const map = useMap()
  const sig = stations.map((s) => s.id).join('|') + (me ? `${me.lat},${me.lng}` : '')
  useEffect(() => {
    const pts = stations.filter(hasCoords).map((s) => [Number(s.latitude), Number(s.longitude)])
    if (me) pts.push([me.lat, me.lng])
    if (pts.length === 1) map.setView(pts[0], 12)
    else if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 13 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, sig])
  return null
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target && hasCoords(target)) map.flyTo([Number(target.latitude), Number(target.longitude)], 14, { duration: 0.7 })
  }, [map, target])
  return null
}

export default function Stations() {
  const geo = useGeolocation()
  const [q, setQ] = useState('')
  const [city, setCity] = useState('')
  const [selected, setSelected] = useState(null)
  const markerRefs = useRef({})
  const dq = useDebounced(q.trim())

  // full list once, for the city chips
  const all = useAsync(() => publicApi.stations())
  const params = { q: dq, city, ...(geo.coords ? { lat: geo.coords.lat, lng: geo.coords.lng } : {}) }
  const list = useAsync(() => publicApi.stations(params), JSON.stringify(params))

  const cities = useMemo(
    () => Array.from(new Set((Array.isArray(all.data) ? all.data : []).map((s) => s.city).filter(Boolean))).sort(),
    [all.data],
  )
  const stations = Array.isArray(list.data) ? list.data : []

  const select = (s) => {
    setSelected(s)
    setTimeout(() => markerRefs.current[s.id]?.openPopup(), 750)
  }

  return (
    <div>
      <PageHeader
        title="Find a station"
        subtitle="Live availability across the TERRANOVA network."
        actions={
          geo.coords ? (
            <button className="btn-outline" onClick={geo.clear}>
              <X className="h-4 w-4" /> Clear location
            </button>
          ) : (
            <button className="btn-outline" onClick={geo.locate} disabled={geo.status === 'locating'}>
              <LocateFixed className="h-4 w-4" /> {geo.status === 'locating' ? 'Locating…' : 'Use my location'}
            </button>
          )
        }
      />
      {geo.status === 'denied' && (
        <p className="-mt-3 mb-4 text-sm text-amber-700">Location access is blocked in your browser. Enable it to sort stations by distance.</p>
      )}
      {geo.coords && <p className="-mt-3 mb-4 text-sm text-brand-700">Sorted by distance from your location.</p>}

      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search by name or address" className="sm:w-80" />
        <div className="flex flex-wrap gap-2">
          {['', ...cities].map((c) => (
            <button
              key={c || 'all'}
              onClick={() => setCity(c)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition ${
                city === c ? 'bg-brand-600 text-white' : 'border border-line bg-white text-ink/70 hover:border-brand-300'
              }`}
            >
              {c || 'All cities'}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_400px]">
        <div className="relative h-[340px] overflow-hidden rounded-3xl border border-line bg-brand-50 shadow-soft sm:h-[460px] lg:sticky lg:top-24 lg:h-[calc(100vh-220px)] lg:min-h-[480px]">
          <MapContainer center={INDIA_CENTER} zoom={5} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
            <TileLayer url={OSM_TILES} attribution={OSM_ATTRIBUTION} />
            <FitBounds stations={stations} me={geo.coords} />
            <FlyTo target={selected} />
            {geo.coords && <Marker position={[geo.coords.lat, geo.coords.lng]} icon={youAreHereIcon()} title="You are here" />}
            {stations.filter(hasCoords).map((s) => (
              <Marker
                key={s.id}
                position={[Number(s.latitude), Number(s.longitude)]}
                icon={stationIcon(s.status, selected?.id === s.id, s.availablePoints)}
                ref={(r) => {
                  if (r) markerRefs.current[s.id] = r
                }}
                eventHandlers={{ click: () => setSelected(s) }}
              >
                <Popup>
                  <div className="min-w-[210px]">
                    <p className="font-display text-[15px] font-bold leading-tight text-ink">{s.name}</p>
                    <p className="mt-1 text-xs text-ink/60">{[s.address, s.city].filter(Boolean).join(', ')}</p>
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <AvailabilityPill station={s} />
                      <span className="text-sm font-bold">{formatINR(s.pricePerHour)}/hr</span>
                    </div>
                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <Link to={`/app/stations/${s.id}`} className="btn-outline btn-sm">
                        Details
                      </Link>
                      <Link to={`/app/book/${s.id}`} className={`btn-primary btn-sm !text-white ${s.status !== 'ACTIVE' ? 'pointer-events-none opacity-50' : ''}`}>
                        Book
                      </Link>
                    </div>
                  </div>
                </Popup>
              </Marker>
            ))}
          </MapContainer>
          <div className="pointer-events-none absolute bottom-3 left-3 z-[400] flex flex-wrap gap-2 rounded-xl bg-white/90 px-3 py-2 text-[11px] font-medium text-ink/70 shadow-soft backdrop-blur">
            <Legend color="#1E5B4F" label="Free points" />
            <Legend color="#C8423B" label="Fully booked" />
            <Legend color="#B7791F" label="Maintenance" />
          </div>
        </div>

        <div className="space-y-3">
          <p className="text-sm text-ink/55">
            {list.loading && !list.data ? 'Loading stations…' : `${stations.length} station${stations.length === 1 ? '' : 's'}`}
          </p>
          {list.loading && !list.data ? (
            [0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)
          ) : list.error && !list.data ? (
            <div className="card">
              <ErrorState message={list.error} onRetry={list.reload} />
            </div>
          ) : stations.length === 0 ? (
            <div className="card">
              <EmptyState icon={MapPin} title="No stations found" message="Try another search or city." />
            </div>
          ) : (
            stations.map((s) => (
              <div key={s.id} className={list.loading ? 'opacity-60' : ''}>
                <StationCard station={s} onClick={() => select(s)} active={selected?.id === s.id} />
                {selected?.id === s.id && (
                  <div className="mt-2 grid grid-cols-2 gap-2">
                    <Link to={`/app/stations/${s.id}`} className="btn-outline btn-sm">
                      View details
                    </Link>
                    <Link to={`/app/book/${s.id}`} className={`btn-primary btn-sm ${s.status !== 'ACTIVE' ? 'pointer-events-none opacity-50' : ''}`}>
                      Book a slot
                    </Link>
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}

function Legend({ color, label }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} />
      {label}
    </span>
  )
}

import { useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, Marker, Popup, TileLayer, useMap } from 'react-leaflet'
import { Clock, IndianRupee, MapPin, PlugZap, RefreshCw, Search, Star, WifiOff } from 'lucide-react'
import { publicApi } from '../../lib/api'
import { Link } from 'react-router-dom'
import { formatINR, formatINRShort } from '../../lib/format'
import { INDIA_CENTER, OSM_ATTRIBUTION, OSM_TILES, hasCoords, stationIcon } from '../map/mapUtils'

function FitBounds({ stations }) {
  const map = useMap()
  const sig = stations.map((s) => s.id).join('|')
  useEffect(() => {
    const pts = stations.filter(hasCoords).map((s) => [Number(s.latitude), Number(s.longitude)])
    if (pts.length === 1) map.setView(pts[0], 12)
    else if (pts.length > 1) map.fitBounds(pts, { padding: [40, 40], maxZoom: 12 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [map, sig])
  return null
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target && hasCoords(target)) map.flyTo([Number(target.latitude), Number(target.longitude)], 14, { duration: 0.8 })
  }, [map, target])
  return null
}

export default function StationsSection() {
  const [stations, setStations] = useState([])
  const [status, setStatus] = useState('loading') // loading | ready | error
  const [query, setQuery] = useState('')
  const [city, setCity] = useState('All')
  const [selected, setSelected] = useState(null)
  const markerRefs = useRef({})

  const fetchStations = () =>
    publicApi
      .stations()
      .then((list) => {
        setStations(Array.isArray(list) ? list : [])
        setStatus('ready')
      })
      .catch(() => setStatus('error'))

  const load = () => {
    setStatus('loading')
    fetchStations()
  }

  useEffect(() => {
    fetchStations()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const cities = useMemo(() => ['All', ...Array.from(new Set(stations.map((s) => s.city).filter(Boolean))).sort()], [stations])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    return stations.filter(
      (s) =>
        (city === 'All' || s.city === city) &&
        (!q || [s.name, s.address, s.city].some((f) => String(f || '').toLowerCase().includes(q))),
    )
  }, [stations, query, city])

  const select = (s) => {
    setSelected(s)
    setTimeout(() => markerRefs.current[s.id]?.openPopup(), 850)
  }

  return (
    <section id="stations" className="scroll-mt-20 py-24 lg:py-32">
      <div className="container-x">
        <div className="reveal flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div className="max-w-2xl">
            <span className="eyebrow">Live network</span>
            <h2 className="mt-5 text-4xl font-bold text-brand-900 sm:text-5xl">Find a station near you.</h2>
            <p className="mt-4 text-lg text-ink/65">Availability updates as drivers book and finish sessions. Tap a station to see its free points and pricing.</p>
          </div>
          <div className="relative w-full lg:w-80">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
            <input
              className="input pl-10"
              placeholder="Search by name, area or city"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              aria-label="Search stations"
            />
          </div>
        </div>

        {cities.length > 2 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {cities.map((c) => (
              <button
                key={c}
                onClick={() => setCity(c)}
                className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                  city === c ? 'bg-brand-600 text-white' : 'border border-line bg-white text-ink/70 hover:border-brand-300'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        )}

        <div className="reveal mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
          <div className="relative h-[380px] overflow-hidden rounded-3xl border border-line bg-brand-50 shadow-soft sm:h-[520px]">
            <MapContainer center={INDIA_CENTER} zoom={5} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
              <TileLayer url={OSM_TILES} attribution={OSM_ATTRIBUTION} />
              <FitBounds stations={visible} />
              <FlyTo target={selected} />
              {visible.filter(hasCoords).map((s) => (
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
                    <StationPopup s={s} />
                  </Popup>
                </Marker>
              ))}
            </MapContainer>

            {status === 'error' && (
              <div className="absolute inset-0 z-[500] flex items-center justify-center bg-paper/70 p-6 backdrop-blur-sm">
                <div className="max-w-sm rounded-2xl border border-line bg-white p-6 text-center shadow-lift">
                  <WifiOff className="mx-auto h-8 w-8 text-brand-600" />
                  <p className="mt-3 font-display text-lg font-bold">Live station data is offline</p>
                  <p className="mt-1 text-sm text-ink/60">We couldn&apos;t reach the TERRANOVA network right now. The map will light up as soon as it&apos;s back.</p>
                  <button className="btn-primary mt-4" onClick={load}>
                    <RefreshCw className="h-4 w-4" /> Retry
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex max-h-[520px] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-soft">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <p className="font-display font-bold">Stations</p>
              <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                {status === 'ready' ? `${visible.length} found` : status === 'loading' ? 'Loading…' : 'Offline'}
              </span>
            </div>
            <div className="flex-1 overflow-y-auto p-2">
              {status === 'loading' &&
                Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="m-1 animate-pulse rounded-2xl bg-paper p-4">
                    <div className="h-4 w-2/3 rounded bg-line" />
                    <div className="mt-2 h-3 w-1/2 rounded bg-line" />
                  </div>
                ))}
              {status === 'error' && (
                <p className="px-4 py-10 text-center text-sm text-ink/55">Station list unavailable. Please try again shortly.</p>
              )}
              {status === 'ready' && visible.length === 0 && (
                <p className="px-4 py-10 text-center text-sm text-ink/55">
                  {stations.length ? 'No stations match your search.' : 'No stations are listed yet — check back soon.'}
                </p>
              )}
              {status === 'ready' &&
                visible.map((s) => {
                  const free = s.availablePoints ?? 0
                  const total = s.totalPoints ?? 0
                  const active = selected?.id === s.id
                  return (
                    <button
                      key={s.id}
                      onClick={() => select(s)}
                      className={`m-1 block w-[calc(100%-0.5rem)] rounded-2xl p-4 text-left transition ${
                        active ? 'bg-brand-50 ring-2 ring-brand-500' : 'hover:bg-paper'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-ink">{s.name}</p>
                          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-ink/55">
                            <MapPin className="h-3 w-3 shrink-0" /> {[s.address, s.city].filter(Boolean).join(', ')}
                          </p>
                        </div>
                        <AvailabilityPill free={free} total={total} status={s.status} />
                      </div>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-ink/60">
                        <span className="flex items-center gap-1">
                          <IndianRupee className="h-3 w-3" /> {formatINRShort(s.pricePerHour).replace('₹', '')}/hr
                        </span>
                        {s.openingHours && (
                          <span className="flex items-center gap-1">
                            <Clock className="h-3 w-3" /> {s.openingHours}
                          </span>
                        )}
                        {s.ratingCount > 0 && (
                          <span className="flex items-center gap-1">
                            <Star className="h-3 w-3 fill-amber-400 text-amber-400" /> {Number(s.averageRating).toFixed(1)}
                          </span>
                        )}
                      </div>
                    </button>
                  )
                })}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

function AvailabilityPill({ free, total, status }) {
  if (status && status !== 'ACTIVE')
    return <span className="shrink-0 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-semibold text-gray-600">{status === 'MAINTENANCE' ? 'Maintenance' : 'Closed'}</span>
  const tone = free === 0 ? 'bg-red-50 text-red-700' : free / Math.max(total, 1) < 0.4 ? 'bg-amber-50 text-amber-800' : 'bg-lime-soft/60 text-brand-800'
  return (
    <span className={`flex shrink-0 items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>
      <PlugZap className="h-3 w-3" /> {free}/{total}
    </span>
  )
}

function StationPopup({ s }) {
  return (
    <div className="min-w-[200px]">
      <p className="font-display text-[15px] font-bold leading-tight text-ink">{s.name}</p>
      <p className="mt-1 text-xs text-ink/60">{[s.address, s.city].filter(Boolean).join(', ')}</p>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <div className="rounded-lg bg-brand-50 px-2 py-1.5">
          <p className="text-[10px] uppercase tracking-wide text-ink/50">Available</p>
          <p className="text-sm font-bold text-brand-700">
            {s.availablePoints ?? 0} / {s.totalPoints ?? 0} points
          </p>
        </div>
        <div className="rounded-lg bg-paper px-2 py-1.5">
          <p className="text-[10px] uppercase tracking-wide text-ink/50">Price</p>
          <p className="text-sm font-bold text-ink">{formatINRShort(s.pricePerHour)}/hr</p>
        </div>
      </div>
      {s.pricePerKwh != null && <p className="mt-2 text-[11px] text-ink/50">Energy rate {formatINR(s.pricePerKwh)}/kWh</p>}
      <Link to={`/app/stations/${s.id}`} className="btn-primary btn-sm mt-3 w-full !text-white">
        Book a slot
      </Link>
    </div>
  )
}

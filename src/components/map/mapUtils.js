import L from 'leaflet'

export const OSM_TILES = 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'
export const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

/** Centre of India – a sensible default view. */
export const INDIA_CENTER = [20.5937, 78.9629]

const cache = new Map()

/** Branded SVG pin rendered as a divIcon (no external marker images needed). */
export function stationIcon(status = 'ACTIVE', active = false, available) {
  const full = status === 'ACTIVE' && available === 0
  const key = `${status}-${active}-${full}`
  if (cache.has(key)) return cache.get(key)
  // green = free points, red = fully booked right now, amber = maintenance, gray = inactive
  const fill = status === 'ACTIVE' ? (full ? '#C8423B' : '#1E5B4F') : status === 'MAINTENANCE' ? '#B7791F' : '#6B7280'
  const ring = active ? '#7ED957' : '#ffffff'
  const size = active ? 42 : 34
  const html = `
    <svg width="${size}" height="${size * 1.25}" viewBox="0 0 32 40" xmlns="http://www.w3.org/2000/svg">
      <path d="M16 39s13-12.4 13-23A13 13 0 0 0 3 16c0 10.6 13 23 13 23z" fill="${fill}" stroke="${ring}" stroke-width="2.5"/>
      <path d="M17.5 8 11 18h4.5l-1.5 7 7-10h-4.6z" fill="#B6F09C"/>
    </svg>`
  const icon = L.divIcon({
    html,
    className: 'tn-marker',
    iconSize: [size, size * 1.25],
    iconAnchor: [size / 2, size * 1.25],
    popupAnchor: [0, -size * 1.1],
  })
  cache.set(key, icon)
  return icon
}

export const pickerIcon = () => stationIcon('ACTIVE', true)

export const hasCoords = (s) =>
  s && Number.isFinite(Number(s.latitude)) && Number.isFinite(Number(s.longitude)) && !(Number(s.latitude) === 0 && Number(s.longitude) === 0)

/** OpenStreetMap directions to a coordinate (start point chosen by the user). */
export const directionsUrl = (lat, lng) =>
  `https://www.openstreetmap.org/directions?engine=fossgis_osrm_car&route=%3B${Number(lat)}%2C${Number(lng)}#map=14/${Number(lat)}/${Number(lng)}`

let meIcon
/** Pulsing blue dot for the user's own position. */
export function youAreHereIcon() {
  if (!meIcon)
    meIcon = L.divIcon({
      className: 'tn-marker',
      html: '<span style="display:block;width:18px;height:18px;border-radius:50%;background:#3B82F6;border:3px solid #fff;box-shadow:0 0 0 6px rgba(59,130,246,.25)"></span>',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    })
  return meIcon
}

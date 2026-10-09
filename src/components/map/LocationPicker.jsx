import { useEffect } from 'react'
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { INDIA_CENTER, OSM_ATTRIBUTION, OSM_TILES, pickerIcon } from './mapUtils'

function ClickHandler({ onPick }) {
  useMapEvents({
    click(e) {
      onPick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)))
    },
  })
  return null
}

function Recenter({ lat, lng }) {
  const map = useMap()
  useEffect(() => {
    map.setView([lat, lng], Math.max(map.getZoom(), 12), { animate: true })
  }, [map, lat, lng])
  return null
}

/** Small map: click anywhere to set station coordinates; marker is draggable. */
export default function LocationPicker({ lat, lng, onChange, height = 220 }) {
  const valid = Number.isFinite(lat) && Number.isFinite(lng) && !(lat === 0 && lng === 0)
  const position = valid ? [lat, lng] : null

  return (
    <div className="overflow-hidden rounded-xl border border-line" style={{ height }}>
      <MapContainer center={position || INDIA_CENTER} zoom={position ? 13 : 4} scrollWheelZoom style={{ height: '100%', width: '100%' }}>
        <TileLayer url={OSM_TILES} attribution={OSM_ATTRIBUTION} />
        <ClickHandler onPick={onChange} />
        {position && (
          <>
            <Recenter lat={lat} lng={lng} />
            <Marker
              position={position}
              icon={pickerIcon()}
              draggable
              eventHandlers={{
                dragend: (e) => {
                  const p = e.target.getLatLng()
                  onChange(Number(p.lat.toFixed(6)), Number(p.lng.toFixed(6)))
                },
              }}
            />
          </>
        )}
      </MapContainer>
    </div>
  )
}

import { useState } from 'react'
import { AlertCircle, Crosshair } from 'lucide-react'
import { adminApi, errorMessage } from '../../lib/api'
import { STATION_STATUSES, SUGGESTED_AMENITIES } from '../../lib/constants'
import { titleCase } from '../../lib/format'
import { Modal } from '../../components/ui/Modal'
import TagInput from '../../components/ui/TagInput'
import LocationPicker from '../../components/map/LocationPicker'
import { Field } from '../components'

const toForm = (s = {}) => ({
  name: s.name || '',
  address: s.address || '',
  city: s.city || '',
  latitude: s.latitude ?? '',
  longitude: s.longitude ?? '',
  pricePerKwh: s.pricePerKwh ?? '',
  pricePerHour: s.pricePerHour ?? '',
  status: s.status || 'ACTIVE',
  amenities: Array.isArray(s.amenities) ? s.amenities : [],
  openingHours: s.openingHours || '06:00-23:00',
  imageUrl: s.imageUrl || '',
})

function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Name is required'
  if (!f.address.trim()) e.address = 'Address is required'
  if (!f.city.trim()) e.city = 'City is required'
  const lat = Number(f.latitude)
  const lng = Number(f.longitude)
  if (f.latitude === '' || Number.isNaN(lat) || lat < -90 || lat > 90) e.latitude = 'Latitude must be between -90 and 90'
  if (f.longitude === '' || Number.isNaN(lng) || lng < -180 || lng > 180) e.longitude = 'Longitude must be between -180 and 180'
  if (f.pricePerHour === '' || Number(f.pricePerHour) < 0 || Number.isNaN(Number(f.pricePerHour))) e.pricePerHour = 'Enter a valid hourly price'
  if (f.pricePerKwh === '' || Number(f.pricePerKwh) < 0 || Number.isNaN(Number(f.pricePerKwh))) e.pricePerKwh = 'Enter a valid price per kWh'
  if (f.openingHours && !/^\d{2}:\d{2}\s*-\s*\d{2}:\d{2}$/.test(f.openingHours.trim()) && !/^24\s*[x/]\s*7$/i.test(f.openingHours.trim()))
    e.openingHours = 'Use HH:MM-HH:MM (e.g. 06:00-23:00) or 24x7'
  return e
}

export default function StationFormModal({ station, onClose, onSaved }) {
  const isNew = !station?.id
  const [form, setForm] = useState(() => toForm(station))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [apiError, setApiError] = useState('')

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }))

  const submit = async (e) => {
    e.preventDefault()
    const v = validate(form)
    setErrors(v)
    if (Object.keys(v).length) return
    setSaving(true)
    setApiError('')
    const body = {
      name: form.name.trim(),
      address: form.address.trim(),
      city: form.city.trim(),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
      pricePerKwh: Number(form.pricePerKwh),
      pricePerHour: Number(form.pricePerHour),
      status: form.status,
      amenities: form.amenities,
      openingHours: form.openingHours.trim(),
      imageUrl: form.imageUrl.trim() || null,
    }
    try {
      const saved = isNew ? await adminApi.createStation(body) : await adminApi.updateStation(station.id, body)
      onSaved(saved || { ...station, ...body }, isNew)
    } catch (err) {
      const details = err?.response?.data?.details
      if (details && typeof details === 'object') setErrors(details)
      setApiError(errorMessage(err, 'Could not save station'))
    } finally {
      setSaving(false)
    }
  }

  const lat = form.latitude === '' ? NaN : Number(form.latitude)
  const lng = form.longitude === '' ? NaN : Number(form.longitude)

  return (
    <Modal
      open
      onClose={saving ? undefined : onClose}
      size="xl"
      title={isNew ? 'New station' : `Edit ${station.name}`}
      subtitle={isNew ? 'Add a charging station to the network.' : 'Update station details, pricing and location.'}
      footer={
        <>
          <button type="button" className="btn-outline" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" form="station-form" className="btn-primary" disabled={saving}>
            {saving ? 'Saving…' : isNew ? 'Create station' : 'Save changes'}
          </button>
        </>
      }
    >
      <form id="station-form" onSubmit={submit} noValidate className="grid gap-5 lg:grid-cols-2">
        {apiError && (
          <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800 lg:col-span-2">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {apiError}
          </div>
        )}

        <div className="space-y-4">
          <Field label="Station name" error={errors.name}>
            <input className="input" value={form.name} onChange={set('name')} placeholder="Terranova Hub – Andheri" />
          </Field>
          <Field label="Address" error={errors.address}>
            <input className="input" value={form.address} onChange={set('address')} placeholder="Link Road, Andheri West" />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="City" error={errors.city}>
              <input className="input" value={form.city} onChange={set('city')} placeholder="Mumbai" />
            </Field>
            <Field label="Status">
              <select className="input" value={form.status} onChange={set('status')}>
                {STATION_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {titleCase(s)}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Price / hour (₹)" error={errors.pricePerHour}>
              <input className="input" type="number" min="0" step="0.5" value={form.pricePerHour} onChange={set('pricePerHour')} placeholder="120" />
            </Field>
            <Field label="Price / kWh (₹)" error={errors.pricePerKwh}>
              <input className="input" type="number" min="0" step="0.5" value={form.pricePerKwh} onChange={set('pricePerKwh')} placeholder="18" />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Opening hours" error={errors.openingHours}>
              <input className="input" value={form.openingHours} onChange={set('openingHours')} placeholder="06:00-23:00" />
            </Field>
            <Field label="Image URL (optional)">
              <input className="input" value={form.imageUrl} onChange={set('imageUrl')} placeholder="https://…" />
            </Field>
          </div>
          <Field label="Amenities">
            <TagInput value={form.amenities} onChange={set('amenities')} suggestions={SUGGESTED_AMENITIES} placeholder="Add amenity, press Enter" />
          </Field>
        </div>

        <div className="space-y-4">
          <div>
            <p className="label flex items-center gap-1.5">
              <Crosshair className="h-3.5 w-3.5" /> Location — click the map to set coordinates
            </p>
            <LocationPicker
              lat={lat}
              lng={lng}
              height={300}
              onChange={(la, ln) => setForm((f) => ({ ...f, latitude: la, longitude: ln }))}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Latitude" error={errors.latitude}>
              <input className="input" type="number" step="0.000001" value={form.latitude} onChange={set('latitude')} placeholder="19.1364" />
            </Field>
            <Field label="Longitude" error={errors.longitude}>
              <input className="input" type="number" step="0.000001" value={form.longitude} onChange={set('longitude')} placeholder="72.8296" />
            </Field>
          </div>
        </div>
      </form>
    </Modal>
  )
}

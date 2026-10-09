import { useEffect, useState } from 'react'
import { publicApi } from '../../lib/api'
import { formatNumber } from '../../lib/format'

const FALLBACK = { stations: 8, chargingPoints: 32, users: 120, bookings: 450, cities: 4 }

const ITEMS = [
  { key: 'stations', label: 'Charging stations' },
  { key: 'chargingPoints', label: 'Charging points' },
  { key: 'cities', label: 'Cities covered' },
  { key: 'users', label: 'EV drivers' },
  { key: 'bookings', label: 'Sessions booked' },
]

export default function StatsStrip() {
  const [stats, setStats] = useState(null)
  const [live, setLive] = useState(false)

  useEffect(() => {
    let alive = true
    publicApi
      .stats()
      .then((s) => {
        if (!alive) return
        setStats({ ...FALLBACK, ...s })
        setLive(true)
      })
      .catch(() => alive && setStats(FALLBACK))
    return () => {
      alive = false
    }
  }, [])

  return (
    <section aria-label="TERRANOVA in numbers" className="relative z-10 -mt-6">
      <div className="container-x">
        <div className="overflow-hidden rounded-3xl bg-brand-800 text-white shadow-lift">
          <div className="grid grid-cols-2 divide-white/10 sm:grid-cols-3 lg:grid-cols-5 lg:divide-x">
            {ITEMS.map((it, i) => (
              <div key={it.key} className={`px-6 py-7 ${i === ITEMS.length - 1 ? 'col-span-2 sm:col-span-1' : ''}`}>
                <p className="font-display text-3xl font-bold text-lime-soft sm:text-4xl">
                  {stats ? `${formatNumber(stats[it.key])}${live ? '' : '+'}` : <span className="inline-block h-9 w-16 animate-pulse rounded-lg bg-white/10" />}
                </p>
                <p className="mt-1 text-sm text-white/65">{it.label}</p>
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 border-t border-white/10 px-6 py-2.5 text-xs text-white/50">
            <span className={`h-1.5 w-1.5 rounded-full ${live ? 'bg-lime-bright' : 'bg-white/40'}`} />
            {live ? 'Live from the TERRANOVA network' : 'Network snapshot'}
          </div>
        </div>
      </div>
    </section>
  )
}

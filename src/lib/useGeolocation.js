import { useCallback, useEffect, useState } from 'react'

const KEY = 'tn_last_coords'

function readCached() {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/**
 * Browser geolocation with a silent fetch when permission was already granted.
 * status: idle | locating | ready | denied | unsupported | error
 */
export function useGeolocation({ auto = true } = {}) {
  const [coords, setCoords] = useState(readCached)
  const [status, setStatus] = useState(() => (readCached() ? 'ready' : 'idle'))

  const locate = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setStatus('unsupported')
      return
    }
    setStatus('locating')
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const c = { lat: Number(pos.coords.latitude.toFixed(5)), lng: Number(pos.coords.longitude.toFixed(5)) }
        try {
          sessionStorage.setItem(KEY, JSON.stringify(c))
        } catch {
          /* ignore */
        }
        setCoords(c)
        setStatus('ready')
      },
      (err) => setStatus(err.code === 1 ? 'denied' : 'error'),
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 5 * 60 * 1000 },
    )
  }, [])

  useEffect(() => {
    if (!auto || coords || !navigator.permissions?.query) return
    let alive = true
    navigator.permissions
      .query({ name: 'geolocation' })
      .then((p) => {
        if (alive && p.state === 'granted') locate()
      })
      .catch(() => {})
    return () => {
      alive = false
    }
  }, [auto, coords, locate])

  const clear = useCallback(() => {
    try {
      sessionStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
    setCoords(null)
    setStatus('idle')
  }, [])

  return { coords, status, locate, clear }
}

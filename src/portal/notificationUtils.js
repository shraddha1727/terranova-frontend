import { useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { notificationApi } from '../lib/api'

export const NOTIFICATIONS_CHANGED = 'tn:notifications-changed'
export function relativeTime(v, now = Date.now()) {
  const t = new Date(v).getTime()
  if (Number.isNaN(t)) return ''
  const s = Math.round((now - t) / 1000)
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 7) return `${d}d ago`
  return new Date(t).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })
}

export const notifyChanged = () => window.dispatchEvent(new Event(NOTIFICATIONS_CHANGED))

/** Open a notification: mark read, then jump to its booking if any. */
export function useOpenNotification(onAfter) {
  const navigate = useNavigate()
  return useCallback(
    async (n) => {
      if (!n.read) {
        try {
          await notificationApi.markRead(n.id)
        } catch {
          /* non-fatal */
        }
        notifyChanged()
      }
      onAfter?.(n)
      if (n.bookingId) navigate(`/app/bookings/${n.bookingId}`)
      else if (n.type === 'WALLET') navigate('/app/wallet')
      else if (n.type === 'COMPLAINT_UPDATE') navigate('/app/support?tab=complaint')
    },
    [navigate, onAfter],
  )
}

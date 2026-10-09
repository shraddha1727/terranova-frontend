import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { NOTIFICATIONS_CHANGED, notifyChanged, relativeTime, useOpenNotification } from './notificationUtils'
import {
  Bell,
  BellRing,
  CalendarCheck,
  CalendarX,
  CheckCheck,
  CircleAlert,
  CreditCard,
  MessageSquareText,
  RotateCcw,
  ScanLine,
  Wallet,
  Zap,
} from 'lucide-react'
import { notificationApi } from '../lib/api'

const POLL_MS = 30000

const TYPE_META = {
  BOOKING_CREATED: { icon: CalendarCheck, cls: 'bg-blue-50 text-blue-600' },
  PAYMENT_SUCCESS: { icon: CreditCard, cls: 'bg-emerald-50 text-emerald-600' },
  PAYMENT_FAILED: { icon: CircleAlert, cls: 'bg-red-50 text-red-600' },
  BOOKING_CANCELLED: { icon: CalendarX, cls: 'bg-red-50 text-red-600' },
  REFUND: { icon: RotateCcw, cls: 'bg-violet-50 text-violet-600' },
  REMINDER: { icon: BellRing, cls: 'bg-amber-50 text-amber-600' },
  CHECKED_IN: { icon: ScanLine, cls: 'bg-teal-50 text-teal-600' },
  CHARGING_STARTED: { icon: Zap, cls: 'bg-lime-soft/60 text-brand-700' },
  CHARGING_COMPLETED: { icon: Zap, cls: 'bg-emerald-50 text-emerald-600' },
  COMPLAINT_UPDATE: { icon: MessageSquareText, cls: 'bg-brand-50 text-brand-600' },
  WALLET: { icon: Wallet, cls: 'bg-brand-50 text-brand-600' },
}

export function NotificationItem({ n, onOpen, now }) {
  const meta = TYPE_META[n.type] || { icon: Bell, cls: 'bg-paper text-ink/60' }
  const Icon = meta.icon
  return (
    <button
      type="button"
      onClick={() => onOpen(n)}
      className={`flex w-full items-start gap-3 rounded-xl px-3 py-3 text-left transition hover:bg-paper ${n.read ? '' : 'bg-brand-50/50'}`}
    >
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${meta.cls}`}>
        <Icon className="h-4 w-4" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start justify-between gap-2">
          <span className={`text-sm ${n.read ? 'font-medium text-ink/80' : 'font-semibold text-ink'}`}>{n.title}</span>
          <span className="shrink-0 text-[11px] text-ink/40">{relativeTime(n.createdAt, now)}</span>
        </span>
        <span className="mt-0.5 line-clamp-2 block text-xs text-ink/60">{n.message}</span>
      </span>
      {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-brand-500" aria-label="Unread" />}
    </button>
  )
}

export function NotificationBell() {
  const [count, setCount] = useState(0)
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState(null)
  const [now, setNow] = useState(() => Date.now())
  const ref = useRef(null)
  const location = useLocation()

  const refreshCount = useCallback(() => {
    notificationApi
      .unreadCount()
      .then((r) => setCount(Number(r?.count) || 0))
      .catch(() => {})
  }, [])

  const loadList = useCallback(() => {
    notificationApi
      .list()
      .then((l) => {
        setItems(Array.isArray(l) ? l.slice(0, 8) : [])
        setNow(Date.now())
      })
      .catch(() => setItems([]))
  }, [])

  useEffect(() => {
    refreshCount()
    const t = setInterval(refreshCount, POLL_MS)
    const onChange = () => refreshCount()
    window.addEventListener(NOTIFICATIONS_CHANGED, onChange)
    return () => {
      clearInterval(t)
      window.removeEventListener(NOTIFICATIONS_CHANGED, onChange)
    }
  }, [refreshCount])

  // refresh the badge after navigation (actions often create notifications)
  useEffect(() => {
    const t = setTimeout(refreshCount, 800)
    return () => clearTimeout(t)
  }, [location.pathname, refreshCount])

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false)
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const openItem = useOpenNotification(() => {
    setOpen(false)
  })

  const markAll = async () => {
    try {
      await notificationApi.markAllRead()
      setItems((l) => (l || []).map((n) => ({ ...n, read: true })))
      setCount(0)
      notifyChanged()
    } catch {
      /* ignore */
    }
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => {
          const next = !open
          setOpen(next)
          if (next) loadList()
        }}
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-line bg-white text-ink/70 transition hover:border-brand-300 hover:text-ink"
        aria-label={count ? `Notifications, ${count} unread` : 'Notifications'}
        aria-haspopup="dialog"
        aria-expanded={open}
      >
        <Bell className="h-[18px] w-[18px]" />
        {count > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white ring-2 ring-white">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>
      {open && (
        <div
          role="dialog"
          aria-label="Notifications"
          className="fixed inset-x-3 top-16 z-50 animate-fade-in overflow-hidden rounded-2xl border border-line bg-white shadow-lift sm:absolute sm:inset-x-auto sm:right-0 sm:top-12 sm:w-96"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-display font-bold">Notifications</p>
            <button type="button" onClick={markAll} disabled={!count} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-800 disabled:opacity-40">
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          </div>
          <div className="max-h-[60vh] overflow-y-auto p-1.5">
            {items === null ? (
              <div className="space-y-2 p-2">
                {[0, 1, 2].map((i) => (
                  <div key={i} className="h-14 animate-pulse rounded-xl bg-paper" />
                ))}
              </div>
            ) : items.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-ink/50">You&apos;re all caught up.</p>
            ) : (
              items.map((n) => <NotificationItem key={n.id} n={n} onOpen={openItem} now={now} />)
            )}
          </div>
          <Link to="/app/notifications" onClick={() => setOpen(false)} className="block border-t border-line px-4 py-3 text-center text-sm font-semibold text-brand-600 hover:bg-paper">
            View all notifications
          </Link>
        </div>
      )}
    </div>
  )
}

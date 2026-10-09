import { useCallback, useMemo, useRef, useState } from 'react'
import { CheckCircle2, AlertTriangle, Info, X, XCircle } from 'lucide-react'
import { ToastContext } from '../../lib/contexts'

const STYLES = {
  success: { icon: CheckCircle2, ring: 'border-l-emerald-500', iconClass: 'text-emerald-600' },
  error: { icon: XCircle, ring: 'border-l-red-500', iconClass: 'text-red-600' },
  warning: { icon: AlertTriangle, ring: 'border-l-amber-500', iconClass: 'text-amber-600' },
  info: { icon: Info, ring: 'border-l-brand-500', iconClass: 'text-brand-600' },
}

export default function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const idRef = useRef(0)

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const push = useCallback(
    (type, message, title) => {
      const id = ++idRef.current
      setToasts((t) => [...t.slice(-3), { id, type, message, title }])
      setTimeout(() => dismiss(id), type === 'error' ? 6000 : 3800)
    },
    [dismiss],
  )

  const api = useMemo(
    () => ({
      success: (m, t) => push('success', m, t),
      error: (m, t) => push('error', m, t),
      warning: (m, t) => push('warning', m, t),
      info: (m, t) => push('info', m, t),
    }),
    [push],
  )

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-4 sm:items-end"
        aria-live="polite"
      >
        {toasts.map((t) => {
          const s = STYLES[t.type] || STYLES.info
          const Icon = s.icon
          return (
            <div
              key={t.id}
              role="status"
              className={`pointer-events-auto flex w-full max-w-sm animate-slide-up items-start gap-3 rounded-xl border border-line border-l-4 ${s.ring} bg-white p-3.5 shadow-lift`}
            >
              <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${s.iconClass}`} />
              <div className="min-w-0 flex-1">
                {t.title && <p className="text-sm font-semibold text-ink">{t.title}</p>}
                <p className="text-sm text-ink/75">{t.message}</p>
              </div>
              <button onClick={() => dismiss(t.id)} className="rounded p-0.5 text-ink/40 hover:text-ink" aria-label="Dismiss">
                <X className="h-4 w-4" />
              </button>
            </div>
          )
        })}
      </div>
    </ToastContext.Provider>
  )
}

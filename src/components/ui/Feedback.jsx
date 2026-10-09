import { AlertTriangle, ChevronLeft, ChevronRight, Inbox, RefreshCw, Star } from 'lucide-react'
import { titleCase } from '../../lib/format'

const TONES = {
  green: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  blue: 'bg-blue-50 text-blue-700 ring-blue-600/20',
  amber: 'bg-amber-50 text-amber-800 ring-amber-600/25',
  red: 'bg-red-50 text-red-700 ring-red-600/20',
  gray: 'bg-gray-100 text-gray-700 ring-gray-500/20',
  violet: 'bg-violet-50 text-violet-700 ring-violet-600/20',
  brand: 'bg-brand-50 text-brand-700 ring-brand-600/20',
  teal: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  lime: 'bg-lime-soft/50 text-brand-800 ring-lime-bright/60',
}

const STATUS_TONE = {
  ACTIVE: 'green',
  INACTIVE: 'gray',
  MAINTENANCE: 'amber',
  AVAILABLE: 'green',
  OCCUPIED: 'blue',
  OUT_OF_SERVICE: 'red',
  PENDING_PAYMENT: 'amber',
  PENDING: 'amber',
  CONFIRMED: 'blue',
  CHECKED_IN: 'teal',
  CHARGING: 'lime',
  COMPLETED: 'green',
  CANCELLED: 'red',
  SUCCESS: 'green',
  FAILED: 'red',
  REFUNDED: 'violet',
  OPEN: 'red',
  IN_PROGRESS: 'amber',
  RESOLVED: 'green',
  CLOSED: 'gray',
  ADMIN: 'brand',
  USER: 'gray',
}

export function Badge({ tone = 'gray', children, dot = true, pulse = false }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${TONES[tone] || TONES.gray}`}
    >
      {dot && (
        <span className="relative flex h-1.5 w-1.5">
          {pulse && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-current opacity-60" />}
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-current opacity-80" />
        </span>
      )}
      {children}
    </span>
  )
}

export function StatusBadge({ status }) {
  if (!status) return <span className="text-ink/40">—</span>
  return (
    <Badge tone={STATUS_TONE[status] || 'gray'} pulse={status === 'CHARGING'}>
      {status === 'CHECKED_IN' ? 'Checked in' : titleCase(status)}
    </Badge>
  )
}

export function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-lg bg-gradient-to-r from-line/80 via-line/40 to-line/80 ${className}`} />
}

export function TableSkeleton({ rows = 6, cols = 5 }) {
  return (
    <div className="divide-y divide-line/70">
      {Array.from({ length: rows }).map((_, r) => (
        <div key={r} className="flex items-center gap-4 px-4 py-4">
          {Array.from({ length: cols }).map((__, c) => (
            <Skeleton key={c} className={`h-4 ${c === 0 ? 'w-1/4' : 'flex-1'}`} />
          ))}
        </div>
      ))}
    </div>
  )
}

export function EmptyState({ icon: Icon = Inbox, title = 'Nothing here yet', message, action }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-600">
        <Icon className="h-7 w-7" />
      </div>
      <h3 className="text-base font-semibold text-ink">{title}</h3>
      {message && <p className="mt-1 max-w-sm text-sm text-ink/60">{message}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-14 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
        <AlertTriangle className="h-7 w-7" />
      </div>
      <h3 className="text-base font-semibold text-ink">Couldn&apos;t load data</h3>
      <p className="mt-1 max-w-sm text-sm text-ink/60">{message || 'The API is unreachable right now.'}</p>
      {onRetry && (
        <button className="btn-outline mt-5" onClick={onRetry}>
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      )}
    </div>
  )
}

export function Pagination({ page, totalPages, totalElements, size, onChange }) {
  if (!totalElements) return null
  const from = page * size + 1
  const to = Math.min((page + 1) * size, totalElements)
  return (
    <div className="flex flex-col items-center justify-between gap-3 border-t border-line px-4 py-3 text-sm sm:flex-row">
      <p className="text-ink/60">
        Showing <span className="font-semibold text-ink">{from}</span>–<span className="font-semibold text-ink">{to}</span> of{' '}
        <span className="font-semibold text-ink">{totalElements}</span>
      </p>
      <div className="flex items-center gap-2">
        <button className="btn-outline btn-sm" disabled={page <= 0} onClick={() => onChange(page - 1)}>
          <ChevronLeft className="h-4 w-4" /> Prev
        </button>
        <span className="px-2 text-ink/60">
          {page + 1} / {Math.max(totalPages, 1)}
        </span>
        <button className="btn-outline btn-sm" disabled={page + 1 >= totalPages} onClick={() => onChange(page + 1)}>
          Next <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}

export function Stars({ value = 0, size = 'h-4 w-4', showValue = false }) {
  const v = Number(value) || 0
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${v.toFixed(1)} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`${size} ${i <= Math.round(v) ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-ink/20'}`}
        />
      ))}
      {showValue && <span className="ml-1.5 text-sm font-semibold text-ink">{v.toFixed(1)}</span>}
    </span>
  )
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-ink sm:text-[28px]">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-ink/60">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  )
}

export function Avatar({ name, className = 'h-9 w-9 text-xs' }) {
  const init = String(name || '?')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('')
  return (
    <span className={`inline-flex shrink-0 items-center justify-center rounded-full bg-brand-100 font-semibold text-brand-700 ${className}`}>
      {init || '?'}
    </span>
  )
}

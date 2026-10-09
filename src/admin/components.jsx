import { Search } from 'lucide-react'
import { formatShortDate, titleCase } from '../lib/format'

export function KpiCard({ icon: Icon, label, value, hint, accent = false, loading, live = false }) {
  return (
    <div
      className={`group relative h-full overflow-hidden rounded-2xl border p-5 transition duration-200 ${
        accent
          ? 'border-brand-700 bg-gradient-to-br from-brand-700 via-brand-800 to-brand-900 text-white shadow-lift'
          : 'border-line bg-white shadow-soft hover:border-brand-200 hover:shadow-lift'
      }`}
    >
      {accent ? (
        <>
          <div className="pointer-events-none absolute -right-10 -top-12 h-40 w-40 rounded-full bg-lime-soft/20 blur-2xl" />
          <svg className="pointer-events-none absolute -bottom-4 right-4 h-24 w-24 text-white/[0.05]" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M22.4 2 8 23h9.6l-3 15 15-21.6h-10z" fill="currentColor" />
          </svg>
        </>
      ) : (
        <span className="pointer-events-none absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-brand-500 via-lime-bright to-transparent opacity-0 transition group-hover:opacity-100" />
      )}
      <div className="relative flex items-start justify-between gap-3">
        <p className={`text-[11px] font-semibold uppercase tracking-wider ${accent ? 'text-white/60' : 'text-ink/50'}`}>{label}</p>
        {Icon && (
          <span
            className={`relative flex h-9 w-9 items-center justify-center rounded-xl ${
              accent ? 'bg-lime-soft text-brand-900' : live ? 'bg-lime-soft/60 text-brand-800' : 'bg-brand-50 text-brand-600'
            }`}
          >
            {live && <span className="absolute inset-0 animate-pulse-ring rounded-xl bg-lime-bright/40" />}
            <Icon className="relative h-[18px] w-[18px]" />
          </span>
        )}
      </div>
      {loading ? (
        <div className={`mt-3 h-8 w-24 animate-pulse rounded-lg ${accent ? 'bg-white/10' : 'bg-line'}`} />
      ) : (
        <p className={`relative mt-2 font-display font-bold leading-none tabular-nums ${accent ? 'text-[34px]' : 'text-[28px]'}`}>{value}</p>
      )}
      {hint && <p className={`relative mt-2.5 text-xs ${accent ? 'text-white/55' : 'text-ink/50'}`}>{hint}</p>}
    </div>
  )
}

export function ChartCard({ title, subtitle, actions, children, className = '' }) {
  return (
    <section className={`card p-5 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-bold">{title}</h2>
          {subtitle && <p className="mt-0.5 text-xs text-ink/50">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </section>
  )
}

/** Recharts tooltip with brand styling. `format` maps (value, name) → string. */
export function ChartTooltip({ active, payload, label, format, labelFormat = formatShortDate }) {
  if (!active || !payload?.length) return null
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lift">
      {label !== undefined && <p className="mb-1 font-semibold text-ink">{labelFormat ? labelFormat(label) || label : label}</p>}
      {payload.map((p) => (
        <p key={p.dataKey || p.name} className="flex items-center gap-2 text-ink/70">
          <span className="h-2 w-2 rounded-full" style={{ background: p.color || p.payload?.fill }} />
          <span>{p.name}:</span>
          <span className="font-semibold text-ink">{format ? format(p.value, p.name) : p.value}</span>
        </p>
      ))}
    </div>
  )
}

export function SearchInput({ value, onChange, placeholder = 'Search…', className = '' }) {
  return (
    <div className={`relative ${className}`}>
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/40" />
      <input className="input pl-10" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  )
}

export function Select({ value, onChange, options, allLabel, className = '', ...rest }) {
  return (
    <select className={`input w-auto cursor-pointer pr-8 ${className}`} value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      {allLabel !== undefined && <option value="">{allLabel}</option>}
      {options.map((o) =>
        typeof o === 'string' ? (
          <option key={o} value={o}>
            {titleCase(o)}
          </option>
        ) : (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ),
      )}
    </select>
  )
}

export function FilterBar({ children }) {
  return <div className="flex flex-col gap-2 border-b border-line p-4 sm:flex-row sm:flex-wrap sm:items-center">{children}</div>
}

export function TableWrap({ children }) {
  return <div className="overflow-x-auto">{children}</div>
}

export function IconBtn({ children, danger, ...rest }) {
  return (
    <button
      type="button"
      {...rest}
      aria-label={rest.title}
      className={`rounded-lg p-2 transition disabled:opacity-40 ${
        danger ? 'text-ink/50 hover:bg-red-50 hover:text-red-600' : 'text-ink/50 hover:bg-brand-50 hover:text-brand-700'
      }`}
    >
      {children}
    </button>
  )
}

export function Field({ label, error, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}

/** Live charging session card (admin). */
export function SessionCard({ b }) {
  const s = b.session || {}
  const soc = Math.max(0, Math.min(100, Number(s.currentSocPercent ?? s.startSocPercent ?? 0)))
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{b.userName}</p>
          <p className="truncate text-xs text-ink/55">
            {b.stationName} · {b.pointNumber} · {b.connectorType}
          </p>
        </div>
        <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-lime-soft/50 px-2.5 py-1 text-xs font-bold text-brand-800">
          <span className="relative flex h-1.5 w-1.5">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-brand-600 opacity-60" />
            <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-brand-600" />
          </span>
          {Math.round(soc)}%
        </span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-paper ring-1 ring-inset ring-line">
        <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-lime-bright transition-[width] duration-1000" style={{ width: `${soc}%` }} />
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <span>
          <span className="block text-ink/45">Energy</span>
          <span className="font-semibold tabular-nums">{Number(s.energyKwh ?? 0).toFixed(1)} kWh</span>
        </span>
        <span>
          <span className="block text-ink/45">Power</span>
          <span className="font-semibold tabular-nums">{Number(s.powerKw ?? 0).toFixed(0)} kW</span>
        </span>
        <span>
          <span className="block text-ink/45">Left</span>
          <span className="font-semibold tabular-nums">~{Math.max(0, Math.round(s.estimatedMinutesLeft ?? 0))}m</span>
        </span>
      </div>
    </div>
  )
}

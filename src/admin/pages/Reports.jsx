import { useState } from 'react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { BarChart3, CalendarRange, Download, IndianRupee, LineChart as LineIcon, Percent, ReceiptText } from 'lucide-react'
import { adminApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useToast } from '../../lib/contexts'
import { downloadCsv } from '../../lib/csv'
import { daysAgo, formatCompactINR, formatINR, formatNumber, formatShortDate, isoDate } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, Skeleton, TableSkeleton } from '../../components/ui/Feedback'
import { ChartCard, ChartTooltip, KpiCard, TableWrap } from '../components'

const PRESETS = [
  { label: '7D', days: 7 },
  { label: '14D', days: 14 },
  { label: '30D', days: 30 },
  { label: '90D', days: 90 },
]

const todayIso = () => isoDate(new Date())

const AXIS = { fontSize: 11, fill: '#6b756f' }

export default function Reports() {
  const toast = useToast()
  const [today] = useState(todayIso)
  const [range, setRange] = useState(() => ({ from: isoDate(daysAgo(29)), to: todayIso() }))
  const [chartType, setChartType] = useState('bar')

  const revenue = useAsync(() => adminApi.revenue(range), JSON.stringify(range))
  const util = useAsync(() => adminApi.utilization())

  const rev = Array.isArray(revenue.data) ? revenue.data : []
  const utilRows = Array.isArray(util.data) ? [...util.data].sort((a, b) => (b.utilizationPercent || 0) - (a.utilizationPercent || 0)) : []
  const totalRevenue = rev.reduce((a, r) => a + (Number(r.revenue) || 0), 0)
  const totalBookings = rev.reduce((a, r) => a + (Number(r.bookings) || 0), 0)
  const avgUtil = utilRows.length ? utilRows.reduce((a, r) => a + (Number(r.utilizationPercent) || 0), 0) / utilRows.length : 0

  const preset = (days) => setRange({ from: isoDate(daysAgo(days - 1)), to: todayIso() })

  const exportRevenue = () => {
    if (!rev.length) return toast.warning('There is no revenue data to export for this range.')
    downloadCsv(`terranova-revenue_${range.from}_to_${range.to}.csv`, rev, [
      { label: 'Date', key: 'date' },
      { label: 'Revenue (INR)', value: (r) => Number(r.revenue || 0).toFixed(2) },
      { label: 'Bookings', key: 'bookings' },
    ])
    toast.success('Revenue report downloaded.')
  }

  const exportUtil = () => {
    if (!utilRows.length) return toast.warning('There is no utilization data to export.')
    downloadCsv(`terranova-utilization_${todayIso()}.csv`, utilRows, [
      { label: 'Station', key: 'stationName' },
      { label: 'Total bookings', key: 'totalBookings' },
      { label: 'Completed', key: 'completedBookings' },
      { label: 'Cancelled', key: 'cancelledBookings' },
      { label: 'Revenue (INR)', value: (r) => Number(r.revenue || 0).toFixed(2) },
      { label: 'Booked hours', value: (r) => Number(r.bookedHours || 0).toFixed(1) },
      { label: 'Utilization %', value: (r) => Number(r.utilizationPercent || 0).toFixed(2) },
    ])
    toast.success('Utilization report downloaded.')
  }

  const activePreset = PRESETS.find((p) => range.to === today && range.from === isoDate(daysAgo(p.days - 1)))?.label

  return (
    <div>
      <PageHeader
        title="Reports"
        subtitle="Revenue trends and station utilization."
        actions={
          <>
            <button className="btn-outline" onClick={exportRevenue} disabled={!rev.length}>
              <Download className="h-4 w-4" /> Revenue CSV
            </button>
            <button className="btn-primary" onClick={exportUtil} disabled={!utilRows.length}>
              <Download className="h-4 w-4" /> Utilization CSV
            </button>
          </>
        }
      />

      {/* date range */}
      <div className="card mb-5 flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2 text-sm font-semibold">
          <CalendarRange className="h-4 w-4 text-brand-600" /> Date range
        </div>
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <div className="flex rounded-xl border border-line bg-paper p-1">
            {PRESETS.map((p) => (
              <button
                key={p.label}
                onClick={() => preset(p.days)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${activePreset === p.label ? 'bg-white text-brand-700 shadow-sm' : 'text-ink/55 hover:text-ink'}`}
              >
                {p.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="date"
              className="input w-auto"
              value={range.from}
              max={range.to}
              onChange={(e) => e.target.value && setRange((r) => ({ ...r, from: e.target.value }))}
              aria-label="From date"
            />
            <span className="text-ink/40">→</span>
            <input
              type="date"
              className="input w-auto"
              value={range.to}
              min={range.from}
              onChange={(e) => e.target.value && setRange((r) => ({ ...r, to: e.target.value }))}
              aria-label="To date"
            />
          </div>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <KpiCard accent icon={IndianRupee} label="Revenue in range" value={revenue.error && !revenue.data ? '—' : formatINR(totalRevenue)} loading={revenue.loading && !revenue.data} />
        <KpiCard icon={ReceiptText} label="Paid bookings in range" value={revenue.error && !revenue.data ? '—' : formatNumber(totalBookings)} loading={revenue.loading && !revenue.data} hint={totalBookings ? `Avg ${formatINR(totalRevenue / totalBookings)} / booking` : undefined} />
        <KpiCard icon={Percent} label="Avg utilization (30d)" value={util.error && !util.data ? '—' : `${avgUtil.toFixed(1)}%`} loading={util.loading && !util.data} hint={`${utilRows.length} stations`} />
      </div>

      <ChartCard
        className="mt-5"
        title="Daily revenue"
        subtitle={`${formatShortDate(range.from)} – ${formatShortDate(range.to)}`}
        actions={
          <div className="flex rounded-xl border border-line bg-paper p-1">
            {[
              ['bar', BarChart3],
              ['line', LineIcon],
            ].map(([t, Icon]) => (
              <button
                key={t}
                onClick={() => setChartType(t)}
                aria-label={`${t} chart`}
                className={`rounded-lg p-1.5 transition ${chartType === t ? 'bg-white text-brand-700 shadow-sm' : 'text-ink/50 hover:text-ink'}`}
              >
                <Icon className="h-4 w-4" />
              </button>
            ))}
          </div>
        }
      >
        {revenue.loading && !revenue.data ? (
          <Skeleton className="h-[300px] w-full" />
        ) : revenue.error && !revenue.data ? (
          <ErrorState message={revenue.error} onRetry={revenue.reload} />
        ) : rev.length === 0 ? (
          <EmptyState icon={BarChart3} title="No revenue in this range" />
        ) : (
          <div className={`h-[300px] ${revenue.loading ? 'opacity-60' : ''}`}>
            <ResponsiveContainer width="100%" height="100%">
              {chartType === 'bar' ? (
                <BarChart data={rev} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barCategoryGap="20%">
                  <CartesianGrid vertical={false} stroke="#E3E7E1" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS} axisLine={false} tickLine={false} minTickGap={14} />
                  <YAxis tickFormatter={formatCompactINR} tick={AXIS} axisLine={false} tickLine={false} width={56} />
                  <Tooltip cursor={{ fill: '#1E5B4F', fillOpacity: 0.06 }} content={<RevenueTooltip />} />
                  <Bar dataKey="revenue" name="Revenue" fill="#1E5B4F" radius={[4, 4, 0, 0]} maxBarSize={36} />
                </BarChart>
              ) : (
                <LineChart data={rev} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="#E3E7E1" strokeDasharray="3 3" />
                  <XAxis dataKey="date" tickFormatter={formatShortDate} tick={AXIS} axisLine={false} tickLine={false} minTickGap={14} />
                  <YAxis tickFormatter={formatCompactINR} tick={AXIS} axisLine={false} tickLine={false} width={56} />
                  <Tooltip cursor={{ stroke: '#1E5B4F', strokeOpacity: 0.3 }} content={<RevenueTooltip />} />
                  <Line type="monotone" dataKey="revenue" name="Revenue" stroke="#1E5B4F" strokeWidth={2} dot={false} activeDot={{ r: 5, stroke: '#fff', strokeWidth: 2 }} />
                </LineChart>
              )}
            </ResponsiveContainer>
          </div>
        )}
      </ChartCard>

      <div className="mt-5 grid gap-5 2xl:grid-cols-[1fr_1.3fr]">
        <ChartCard title="Utilization by station" subtitle="Booked hours ÷ available point-hours, last 30 days">
          {util.loading && !util.data ? (
            <Skeleton className="h-[320px] w-full" />
          ) : util.error && !util.data ? (
            <ErrorState message={util.error} onRetry={util.reload} />
          ) : utilRows.length === 0 ? (
            <EmptyState icon={Percent} title="No utilization data" />
          ) : (
            <div style={{ height: Math.max(220, utilRows.length * 44) }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={utilRows} layout="vertical" margin={{ top: 0, right: 40, left: 0, bottom: 0 }} barCategoryGap="22%">
                  <CartesianGrid horizontal={false} stroke="#E3E7E1" strokeDasharray="3 3" />
                  <XAxis type="number" tickFormatter={(v) => `${v}%`} tick={AXIS} axisLine={false} tickLine={false} />
                  <YAxis
                    type="category"
                    dataKey="stationName"
                    width={130}
                    tick={{ ...AXIS, fill: '#3b4540' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => (String(v).length > 18 ? `${String(v).slice(0, 17)}…` : v)}
                  />
                  <Tooltip
                    cursor={{ fill: '#1E5B4F', fillOpacity: 0.06 }}
                    content={<ChartTooltip labelFormat={null} format={(v) => `${Number(v).toFixed(1)}%`} />}
                  />
                  <Bar
                    dataKey="utilizationPercent"
                    name="Utilization"
                    fill="#2A7262"
                    radius={[0, 4, 4, 0]}
                    maxBarSize={22}
                    label={{ position: 'right', fontSize: 11, fill: '#3b4540', formatter: (v) => `${Number(v).toFixed(1)}%` }}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </ChartCard>

        <section className="card overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="font-display text-base font-bold">Station performance</h2>
              <p className="text-xs text-ink/50">Last 30 days</p>
            </div>
            <button className="btn-outline btn-sm" onClick={exportUtil} disabled={!utilRows.length}>
              <Download className="h-3.5 w-3.5" /> CSV
            </button>
          </div>
          {util.loading && !util.data ? (
            <TableSkeleton rows={6} cols={5} />
          ) : util.error && !util.data ? (
            <ErrorState message={util.error} onRetry={util.reload} />
          ) : utilRows.length === 0 ? (
            <EmptyState icon={Percent} title="No stations to report" />
          ) : (
            <TableWrap>
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Station</th>
                    <th className="text-right">Bookings</th>
                    <th className="text-right">Done / Cancelled</th>
                    <th className="text-right">Hours</th>
                    <th className="text-right">Revenue</th>
                    <th className="text-right">Utilization</th>
                  </tr>
                </thead>
                <tbody>
                  {utilRows.map((r) => (
                    <tr key={r.stationId}>
                      <td className="min-w-[160px] font-medium">{r.stationName}</td>
                      <td className="text-right">{formatNumber(r.totalBookings)}</td>
                      <td className="whitespace-nowrap text-right">
                        <span className="text-emerald-700">{formatNumber(r.completedBookings)}</span>
                        <span className="text-ink/30"> / </span>
                        <span className="text-red-600">{formatNumber(r.cancelledBookings)}</span>
                      </td>
                      <td className="text-right">{Number(r.bookedHours || 0).toFixed(1)}</td>
                      <td className="whitespace-nowrap text-right font-semibold">{formatINR(r.revenue)}</td>
                      <td className="text-right">
                        <div className="ml-auto flex w-28 items-center justify-end gap-2">
                          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                            <span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, Number(r.utilizationPercent) || 0)}%` }} />
                          </span>
                          <span className="w-12 text-right text-xs font-semibold">{Number(r.utilizationPercent || 0).toFixed(1)}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </section>
      </div>
    </div>
  )
}

function RevenueTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null
  const row = payload[0].payload || {}
  return (
    <div className="rounded-xl border border-line bg-white px-3 py-2 text-xs shadow-lift">
      <p className="mb-1 font-semibold text-ink">{formatShortDate(label)}</p>
      <p className="flex items-center gap-2 text-ink/70">
        <span className="h-2 w-2 rounded-full bg-brand-600" /> Revenue: <span className="font-semibold text-ink">{formatINR(row.revenue)}</span>
      </p>
      <p className="mt-0.5 pl-4 text-ink/70">
        Bookings: <span className="font-semibold text-ink">{formatNumber(row.bookings)}</span>
      </p>
    </div>
  )
}

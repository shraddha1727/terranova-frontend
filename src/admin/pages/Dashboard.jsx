import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { ArrowRight, BatteryCharging, CalendarCheck, IndianRupee, MessageSquareWarning, PlugZap, RefreshCw, Users, Zap } from 'lucide-react'
import { adminApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { BOOKING_STATUS_COLORS, BOOKING_STATUS_ORDER } from '../../lib/constants'
import { daysAgo, formatCompactINR, formatDateTime, formatINR, formatNumber, formatShortDate, isoDate, titleCase } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge, TableSkeleton } from '../../components/ui/Feedback'
import { ChartCard, ChartTooltip, KpiCard, SessionCard, TableWrap } from '../components'


export default function Dashboard() {
  const dash = useAsync(() => adminApi.dashboard())
  const revenue = useAsync(() => adminApi.revenue({ from: isoDate(daysAgo(13)), to: isoDate(new Date()) }))
  const sessions = useAsync(() => adminApi.activeSessions())
  const reloadSessions = sessions.reload
  useEffect(() => {
    const t = setInterval(reloadSessions, 10000)
    return () => clearInterval(t)
  }, [reloadSessions])
  const live = Array.isArray(sessions.data) ? sessions.data : []

  const d = dash.data || {}
  const loading = dash.loading && !dash.data

  const statusData = BOOKING_STATUS_ORDER.map((s) => ({ name: s === 'CHECKED_IN' ? 'Checked in' : titleCase(s), key: s, value: Number(d.bookingsByStatus?.[s]) || 0 }))
  const statusTotal = statusData.reduce((a, b) => a + b.value, 0)
  const revenueData = Array.isArray(revenue.data) ? revenue.data : []
  const revenueTotal = revenueData.reduce((a, r) => a + (Number(r.revenue) || 0), 0)

  const reloadAll = () => {
    dash.reload()
    revenue.reload()
    sessions.reload()
  }

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="A live overview of the TERRANOVA network."
        actions={
          <button className="btn-outline" onClick={reloadAll} disabled={dash.loading}>
            <RefreshCw className={`h-4 w-4 ${dash.loading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        }
      />

      {dash.error && !dash.data ? (
        <div className="card">
          <ErrorState message={dash.error} onRetry={reloadAll} />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <div className="sm:col-span-2">
              <KpiCard accent loading={loading} icon={IndianRupee} label="Total revenue" value={formatINR(d.totalRevenue)} hint="All successful payments" />
            </div>
            <Link to="/admin/sessions" className="block transition hover:-translate-y-0.5">
              <KpiCard
                loading={loading}
                icon={BatteryCharging}
                label="Charging now"
                value={formatNumber(d.activeSessions ?? live.length)}
                hint="Live sessions →"
                live={(d.activeSessions ?? live.length) > 0}
              />
            </Link>
            <KpiCard
              loading={loading}
              icon={CalendarCheck}
              label="Bookings"
              value={formatNumber(d.totalBookings)}
              hint={`${formatNumber(d.todayBookings)} today`}
            />
            <KpiCard
              loading={loading}
              icon={Zap}
              label="Stations"
              value={`${formatNumber(d.activeStations)} / ${formatNumber(d.totalStations)}`}
              hint="Active / total"
            />
            <KpiCard
              loading={loading}
              icon={PlugZap}
              label="Charging points"
              value={`${formatNumber(d.availablePoints)} / ${formatNumber(d.totalPoints)}`}
              hint="Available / total"
            />
            <KpiCard loading={loading} icon={Users} label="Registered users" value={formatNumber(d.totalUsers)} />
            <Link to="/admin/complaints" className="block transition hover:-translate-y-0.5">
              <KpiCard
                loading={loading}
                icon={MessageSquareWarning}
                label="Open complaints"
                value={formatNumber(d.openComplaints)}
                hint={d.openComplaints ? 'Open + in progress · needs attention →' : 'All clear'}
              />
            </Link>
          </div>

          <div className="mt-5 grid gap-5 xl:grid-cols-[1.6fr_1fr]">
            <ChartCard
              title="Revenue · last 14 days"
              subtitle={revenue.data ? `${formatINR(revenueTotal)} total` : 'Daily successful payments'}
            >
              {revenue.loading && !revenue.data ? (
                <Skeleton className="h-[260px] w-full" />
              ) : revenue.error ? (
                <ErrorState message={revenue.error} onRetry={revenue.reload} />
              ) : (
                <div className="h-[260px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={revenueData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#1E5B4F" stopOpacity={0.28} />
                          <stop offset="100%" stopColor="#1E5B4F" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#E3E7E1" strokeDasharray="3 3" />
                      <XAxis dataKey="date" tickFormatter={formatShortDate} tick={{ fontSize: 11, fill: '#6b756f' }} axisLine={false} tickLine={false} minTickGap={16} />
                      <YAxis tickFormatter={formatCompactINR} tick={{ fontSize: 11, fill: '#6b756f' }} axisLine={false} tickLine={false} width={56} />
                      <Tooltip
                        cursor={{ stroke: '#1E5B4F', strokeOpacity: 0.3 }}
                        content={<ChartTooltip format={(v, n) => (n === 'Revenue' ? formatINR(v) : v)} />}
                      />
                      <Area
                        type="monotone"
                        dataKey="revenue"
                        name="Revenue"
                        stroke="#1E5B4F"
                        strokeWidth={2}
                        fill="url(#revFill)"
                        activeDot={{ r: 5, strokeWidth: 2, stroke: '#fff' }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              )}
            </ChartCard>

            <ChartCard title="Bookings by status" subtitle={`${formatNumber(statusTotal)} bookings`}>
              {loading ? (
                <Skeleton className="h-[260px] w-full" />
              ) : statusTotal === 0 ? (
                <EmptyState title="No bookings yet" message="Status breakdown will appear once drivers start booking." />
              ) : (
                <div className="flex flex-col items-center gap-4 sm:flex-row xl:flex-col 2xl:flex-row">
                  <div className="relative h-[200px] w-[200px] shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={62} outerRadius={92} paddingAngle={2} stroke="#fff" strokeWidth={2}>
                          {statusData.map((s) => (
                            <Cell key={s.key} fill={BOOKING_STATUS_COLORS[s.key]} />
                          ))}
                        </Pie>
                        <Tooltip content={<ChartTooltip labelFormat={null} />} />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <span className="font-display text-2xl font-bold">{formatNumber(statusTotal)}</span>
                      <span className="text-xs text-ink/50">total</span>
                    </div>
                  </div>
                  <ul className="w-full space-y-2.5">
                    {statusData.map((s) => (
                      <li key={s.key} className="flex items-center justify-between gap-3 text-sm">
                        <span className="flex items-center gap-2 text-ink/70">
                          <span className="h-2.5 w-2.5 rounded-sm" style={{ background: BOOKING_STATUS_COLORS[s.key] }} />
                          {s.name}
                        </span>
                        <span className="font-semibold text-ink">
                          {formatNumber(s.value)}
                          <span className="ml-1.5 text-xs font-normal text-ink/45">{statusTotal ? Math.round((s.value / statusTotal) * 100) : 0}%</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </ChartCard>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 xl:grid-cols-[1.6fr_1fr]">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-display text-base font-bold">Recent bookings</h2>
              <Link to="/admin/bookings" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
                View all <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            {loading ? (
              <TableSkeleton rows={5} />
            ) : !d.recentBookings?.length ? (
              <EmptyState icon={CalendarCheck} title="No bookings yet" />
            ) : (
              <TableWrap>
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Station</th>
                      <th>Slot</th>
                      <th>Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {d.recentBookings.map((b) => (
                      <tr key={b.id}>
                        <td>
                          <p className="font-medium">{b.userName}</p>
                          <p className="text-xs text-ink/50">{b.userEmail}</p>
                        </td>
                        <td>
                          <p className="font-medium">{b.stationName}</p>
                          <p className="text-xs text-ink/50">
                            {b.pointNumber} · {b.connectorType}
                          </p>
                        </td>
                        <td className="whitespace-nowrap">{formatDateTime(b.startTime)}</td>
                        <td className="whitespace-nowrap font-semibold">{formatINR(b.amount)}</td>
                        <td>
                          <StatusBadge status={b.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            )}
          </section>
            <section className="card overflow-hidden">
              <div className="flex items-center justify-between border-b border-line px-5 py-4">
                <h2 className="flex items-center gap-2 font-display text-base font-bold">
                  <BatteryCharging className="h-4 w-4 text-brand-600" /> Charging now
                </h2>
                <Link to="/admin/sessions" className="inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-800">
                  All sessions <ArrowRight className="h-4 w-4" />
                </Link>
              </div>
              <div className="space-y-3 p-4">
                {sessions.loading && !sessions.data ? (
                  [0, 1].map((i) => <Skeleton key={i} className="h-28" />)
                ) : sessions.error && !sessions.data ? (
                  <p className="py-8 text-center text-sm text-ink/50">Live sessions unavailable.</p>
                ) : live.length === 0 ? (
                  <EmptyState icon={BatteryCharging} title="No active sessions" message="Vehicles that start charging appear here live." />
                ) : (
                  live.slice(0, 4).map((b) => <SessionCard key={b.id} b={b} />)
                )}
              </div>
            </section>
          </div>
        </>
      )}
    </div>
  )
}

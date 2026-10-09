import { useState } from 'react'
import { CheckCircle2, CreditCard, RotateCcw, XCircle } from 'lucide-react'
import { adminApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { PAYMENT_STATUSES } from '../../lib/constants'
import { formatDateTime, formatINR, formatNumber } from '../../lib/format'
import { Badge, EmptyState, ErrorState, PageHeader, Pagination, StatusBadge, TableSkeleton } from '../../components/ui/Feedback'
import { FilterBar, KpiCard, Select, TableWrap } from '../components'

const SIZE = 15

export default function Payments() {
  const [status, setStatus] = useState('')
  const [page, setPage] = useState(0)
  const { data, loading, error, reload } = useAsync(() => adminApi.payments({ status, page, size: SIZE }), `${status}-${page}`)
  const rows = data?.content || []

  // Totals for the current page; the KPI row uses the dashboard's network-wide revenue.
  const dash = useAsync(() => adminApi.dashboard())
  const pageTotal = rows.reduce((a, p) => a + (p.status === 'SUCCESS' ? Number(p.amount) || 0 : 0), 0)
  const pageRefunded = rows.reduce((a, p) => a + (p.status === 'REFUNDED' ? Number(p.amount) || 0 : 0), 0)
  const pageFailed = rows.filter((p) => p.status === 'FAILED').length

  return (
    <div>
      <PageHeader title="Payments" subtitle="Every transaction processed through TERRANOVA." />

      <div className="mb-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard accent icon={CreditCard} label="Total revenue" loading={dash.loading && !dash.data} value={dash.data ? formatINR(dash.data.totalRevenue) : '—'} hint="All successful payments" />
        <KpiCard icon={CheckCircle2} label="Collected (this page)" value={error && !data ? '—' : formatINR(pageTotal)} loading={loading && !data} hint={`${rows.filter((p) => p.status === 'SUCCESS').length} successful`} />
        <KpiCard icon={RotateCcw} label="Refunded (this page)" value={error && !data ? '—' : formatINR(pageRefunded)} loading={loading && !data} />
        <KpiCard icon={XCircle} label="Failed (this page)" value={error && !data ? '—' : formatNumber(pageFailed)} loading={loading && !data} hint={data ? `${formatNumber(data.totalElements)} payments match filter` : undefined} />
      </div>

      <div className="card overflow-hidden">
        <FilterBar>
          <Select
            value={status}
            onChange={(v) => {
              setStatus(v)
              setPage(0)
            }}
            options={PAYMENT_STATUSES}
            allLabel="All statuses"
          />
        </FilterBar>

        {loading && !data ? (
          <TableSkeleton rows={8} cols={6} />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : rows.length === 0 ? (
          <EmptyState icon={CreditCard} title="No payments found" message={status ? 'No payments with this status.' : 'Payments appear once drivers check out.'} />
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            <TableWrap>
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>User</th>
                    <th>Station</th>
                    <th>Method</th>
                    <th>Date</th>
                    <th className="text-right">Amount</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.id}>
                      <td className="whitespace-nowrap font-mono text-xs">{p.transactionRef || p.id}</td>
                      <td className="whitespace-nowrap font-medium">{p.userName}</td>
                      <td className="min-w-[160px]">{p.stationName}</td>
                      <td>
                        <Badge tone="brand" dot={false}>
                          {p.method}
                        </Badge>
                      </td>
                      <td className="whitespace-nowrap">{formatDateTime(p.paymentDate)}</td>
                      <td className={`whitespace-nowrap text-right font-semibold ${p.status === 'SUCCESS' ? '' : 'text-ink/45'}`}>{formatINR(p.amount)}</td>
                      <td>
                        <StatusBadge status={p.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
            <Pagination page={data.page ?? page} size={data.size ?? SIZE} totalPages={data.totalPages ?? 1} totalElements={data.totalElements ?? rows.length} onChange={setPage} />
          </div>
        )}
      </div>
    </div>
  )
}

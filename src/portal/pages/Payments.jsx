import { Link } from 'react-router-dom'
import { CheckCircle2, CreditCard, RotateCcw, Smartphone, Wallet } from 'lucide-react'
import { userApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { formatDateTime, formatINR } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, StatusBadge, TableSkeleton } from '../../components/ui/Feedback'
import { KpiCard, TableWrap } from '../../admin/components'

const METHOD_ICON = { UPI: Smartphone, CARD: CreditCard, WALLET: Wallet }

export default function Payments() {
  const { data, loading, error, reload } = useAsync(() => userApi.myPayments())
  const list = (Array.isArray(data) ? data : []).slice().sort((a, b) => new Date(b.paymentDate) - new Date(a.paymentDate))
  const sum = (st) => list.filter((p) => p.status === st).reduce((a, p) => a + (Number(p.amount) || 0), 0)

  return (
    <div>
      <PageHeader title="Payments" subtitle="Every transaction on your TERRANOVA account." />

      <div className="mb-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard accent icon={CheckCircle2} label="Total spent" value={data ? formatINR(sum('SUCCESS') ) : '—'} loading={loading && !data} hint="Successful payments" />
        <KpiCard icon={RotateCcw} label="Refunded" value={data ? formatINR(sum('REFUNDED')) : '—'} loading={loading && !data} hint="From cancellations" />
        <KpiCard icon={CreditCard} label="Transactions" value={data ? list.length : '—'} loading={loading && !data} hint={data ? `${list.filter((p) => p.status === 'FAILED').length} failed attempts` : undefined} />
      </div>

      <div className="card overflow-hidden">
        {loading && !data ? (
          <TableSkeleton rows={5} cols={5} />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : list.length === 0 ? (
          <EmptyState icon={CreditCard} title="No payments yet" message="Payments appear here after you book and pay for a slot." />
        ) : (
          <>
            {/* mobile cards */}
            <ul className="divide-y divide-line md:hidden">
              {list.map((p) => {
                const Icon = METHOD_ICON[p.method] || CreditCard
                return (
                  <li key={p.id}>
                    <Link to={`/app/bookings/${p.bookingId}`} className="flex items-center gap-3 p-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
                        <Icon className="h-5 w-5" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold">{p.stationName}</p>
                        <p className="text-xs text-ink/50">{formatDateTime(p.paymentDate)}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${p.status === 'SUCCESS' ? '' : 'text-ink/45'}`}>{formatINR(p.amount)}</p>
                        <StatusBadge status={p.status} />
                      </div>
                    </Link>
                  </li>
                )
              })}
            </ul>
            {/* desktop table */}
            <div className="hidden md:block">
              <TableWrap>
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Station</th>
                      <th>Method</th>
                      <th>Transaction ref</th>
                      <th className="text-right">Amount</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {list.map((p) => (
                      <tr key={p.id}>
                        <td className="whitespace-nowrap">{formatDateTime(p.paymentDate)}</td>
                        <td>
                          <Link to={`/app/bookings/${p.bookingId}`} className="font-medium hover:text-brand-600">
                            {p.stationName}
                          </Link>
                        </td>
                        <td>{p.method}</td>
                        <td className="font-mono text-xs">{p.transactionRef}</td>
                        <td className={`whitespace-nowrap text-right font-semibold ${p.status === 'SUCCESS' ? '' : 'text-ink/45'}`}>{formatINR(p.amount)}</td>
                        <td>
                          <StatusBadge status={p.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableWrap>
            </div>
          </>
        )}
      </div>
    </div>
  )
}

import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowDownLeft, ArrowLeft, ArrowUpRight, FlaskConical, Loader2, Plus, Wallet as WalletIcon, Zap } from 'lucide-react'
import { errorMessage, userApi, walletApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useAuth, useToast } from '../../lib/contexts'
import { CheckoutDismissed, openRazorpayCheckout } from '../../lib/razorpay'
import { formatDateTime, formatINR } from '../../lib/format'
import { EmptyState, ErrorState, PageHeader, Skeleton } from '../../components/ui/Feedback'

const CHIPS = [200, 500, 1000]
const MIN = 100
const MAX = 10000

export default function Wallet() {
  const { user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const returnTo = params.get('return')
  const suggested = Number(params.get('topup')) || 0

  const wallet = useAsync(() => walletApi.get())
  const config = useAsync(() => userApi.paymentConfig().catch(() => ({ razorpayEnabled: false, mockEnabled: true })))
  const [amount, setAmount] = useState(() => (suggested ? String(Math.min(MAX, Math.max(MIN, suggested))) : '500'))
  const [via, setVia] = useState(null) // RAZORPAY | MOCK
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  const rzpOn = Boolean(config.data?.razorpayEnabled)
  const method = via || (rzpOn ? 'RAZORPAY' : 'MOCK')
  const value = Number(amount)
  const valid = Number.isFinite(value) && value >= MIN && value <= MAX
  const txs = Array.isArray(wallet.data?.transactions) ? wallet.data.transactions : []

  const topUp = async (e) => {
    e.preventDefault()
    setError('')
    if (!valid) {
      setError(`Enter an amount between ${formatINR(MIN)} and ${formatINR(MAX)}.`)
      return
    }
    setBusy(true)
    try {
      let res
      if (method === 'RAZORPAY') {
        const order = await walletApi.topupOrder(value)
        const resp = await openRazorpayCheckout(order, { description: 'Terranova Wallet top-up' })
        res = await walletApi.topupVerify(resp)
      } else {
        res = await walletApi.topupMock(value)
      }
      wallet.setData((w) => ({ ...(w || {}), balance: res.balance, transactions: res.transaction ? [res.transaction, ...((w && w.transactions) || [])] : (w && w.transactions) || [] }))
      toast.success(`${formatINR(value)} added. New balance ${formatINR(res.balance)}.`)
      if (returnTo && returnTo.startsWith('/app/')) navigate(returnTo, { replace: true })
    } catch (err) {
      if (err instanceof CheckoutDismissed) setError('Top-up cancelled — no money was taken.')
      else setError(err?.response ? errorMessage(err) : err.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      {returnTo && (
        <Link to={returnTo} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
          <ArrowLeft className="h-4 w-4" /> Back to payment
        </Link>
      )}
      <PageHeader title="Wallet" subtitle="Prepaid balance for one-tap payments and instant refunds." />

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1.2fr]">
        <div className="space-y-5">
          {/* balance card */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-700 to-brand-900 p-6 text-white shadow-lift">
            <div className="pointer-events-none absolute -right-10 -top-10 h-48 w-48 rounded-full bg-lime-soft/25 blur-2xl" />
            <svg className="pointer-events-none absolute -bottom-6 right-4 h-32 w-32 text-white/[0.06]" viewBox="0 0 40 40" aria-hidden="true">
              <path d="M22.4 2 8 23h9.6l-3 15 15-21.6h-10z" fill="currentColor" />
            </svg>
            <div className="relative flex items-center justify-between">
              <span className="flex items-center gap-2 text-sm text-white/70">
                <WalletIcon className="h-4 w-4 text-lime-soft" /> Terranova Wallet
              </span>
              <span className="text-xs text-white/50">{user?.name}</span>
            </div>
            <p className="relative mt-6 text-xs uppercase tracking-wider text-white/55">Available balance</p>
            {wallet.loading && !wallet.data ? (
              <div className="mt-2 h-10 w-40 animate-pulse rounded-lg bg-white/10" />
            ) : (
              <p className="relative mt-1 font-display text-4xl font-bold sm:text-5xl">{wallet.data ? formatINR(wallet.data.balance) : '—'}</p>
            )}
            <p className="relative mt-4 text-xs text-white/55">Refunds for wallet payments land here instantly.</p>
          </div>

          {/* top-up */}
          <form onSubmit={topUp} className="card p-5" noValidate>
            <h2 className="flex items-center gap-2 font-display font-bold">
              <Plus className="h-4 w-4 text-brand-600" /> Add money
            </h2>
            <div className="mt-4 grid grid-cols-3 gap-2">
              {CHIPS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setAmount(String(c))}
                  aria-pressed={value === c}
                  className={`rounded-xl py-2.5 text-sm font-semibold transition ${value === c ? 'bg-brand-600 text-white' : 'border border-line bg-white hover:border-brand-400'}`}
                >
                  {formatINR(c).replace('.00', '')}
                </button>
              ))}
            </div>
            <label className="label mt-4" htmlFor="topup-amount">
              Custom amount
            </label>
            <div className="relative">
              <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-ink/50">₹</span>
              <input
                id="topup-amount"
                className="input pl-8"
                type="number"
                inputMode="numeric"
                min={MIN}
                max={MAX}
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </div>
            <p className="mt-1 text-xs text-ink/45">
              Between {formatINR(MIN)} and {formatINR(MAX)}.
            </p>

            <p className="label mt-4">Pay via</p>
            <div className="grid grid-cols-2 gap-2">
              {[
                ['RAZORPAY', 'Razorpay', Zap, !rzpOn],
                ['MOCK', 'Demo top-up', FlaskConical, false],
              ].map(([id, label, Icon, disabled]) => (
                <button
                  key={id}
                  type="button"
                  disabled={disabled}
                  onClick={() => setVia(id)}
                  aria-pressed={method === id}
                  className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-45 ${
                    method === id ? 'bg-brand-50 text-brand-800 ring-2 ring-brand-500/40' : 'border border-line bg-white text-ink/70 hover:border-brand-300'
                  }`}
                >
                  <Icon className="h-4 w-4" /> {label}
                </button>
              ))}
            </div>
            {!rzpOn && config.data && <p className="mt-2 text-xs text-ink/50">Razorpay isn&apos;t configured on this server — demo top-ups are instant.</p>}
            {error && (
              <p role="alert" className="mt-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {error}
              </p>
            )}
            <button className="btn-primary mt-5 w-full py-3" disabled={busy || !valid}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}
              {busy ? 'Processing…' : `Add ${valid ? formatINR(value) : 'money'}`}
            </button>
          </form>
        </div>

        {/* transactions */}
        <section className="card h-fit overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display font-bold">Transactions</h2>
            <p className="text-xs text-ink/50">Your last 50 wallet movements</p>
          </div>
          {wallet.loading && !wallet.data ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : wallet.error && !wallet.data ? (
            <ErrorState message={wallet.error} onRetry={wallet.reload} />
          ) : txs.length === 0 ? (
            <EmptyState icon={WalletIcon} title="No transactions yet" message="Top up to start paying with one tap." />
          ) : (
            <ul className="divide-y divide-line">
              {txs.map((t) => {
                const credit = t.type === 'CREDIT'
                return (
                  <li key={t.id} className="flex items-center gap-3 px-5 py-3.5">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${credit ? 'bg-emerald-50 text-emerald-600' : 'bg-red-50 text-red-600'}`}>
                      {credit ? <ArrowDownLeft className="h-5 w-5" /> : <ArrowUpRight className="h-5 w-5" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{t.description}</p>
                      <p className="truncate text-xs text-ink/50">
                        {formatDateTime(t.createdAt)}
                        {t.reference ? ` · ${t.reference}` : ''}
                      </p>
                    </div>
                    <span className={`whitespace-nowrap font-semibold ${credit ? 'text-emerald-700' : 'text-ink'}`}>
                      {credit ? '+' : '−'}
                      {formatINR(t.amount)}
                    </span>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  )
}

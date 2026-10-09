import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  FlaskConical,
  Info,
  Loader2,
  Lock,
  ShieldCheck,
  Smartphone,
  Timer,
  Wallet,
  XCircle,
  Zap,
} from 'lucide-react'
import { errorMessage, userApi, walletApi } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useNow } from '../../lib/useNow'
import { CheckoutDismissed, openRazorpayCheckout } from '../../lib/razorpay'
import { CONNECTOR_LABELS } from '../../lib/constants'
import { formatDate, formatDuration, formatINR, formatTime } from '../../lib/format'
import { ErrorState, Skeleton } from '../../components/ui/Feedback'
import { BookingProgress, Countdown } from '../components'
import { payDeadline } from '../bookingRules'

const FALLBACK_CONFIG = { razorpayEnabled: false, razorpayKeyId: null, mockEnabled: true, walletEnabled: true }
const digits = (v) => v.replace(/\D/g, '')

function validateDemo(kind, f) {
  const e = {}
  if (kind === 'UPI' && !/^[\w.-]{2,}@[a-zA-Z]{2,}$/.test(f.vpa.trim())) e.vpa = 'Enter a valid UPI ID, e.g. name@okbank'
  if (kind === 'CARD') {
    if (digits(f.card).length < 15) e.card = 'Enter a valid card number'
    if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(f.expiry)) e.expiry = 'Use MM/YY'
    if (!/^\d{3,4}$/.test(f.cvv)) e.cvv = '3–4 digits'
    if (!f.holder.trim()) e.holder = 'Name on card is required'
  }
  return e
}

export default function Pay() {
  const { bookingId } = useParams()
  const navigate = useNavigate()
  const now = useNow(1000)
  const booking = useAsync(() => userApi.booking(bookingId), bookingId)
  const config = useAsync(() => userApi.paymentConfig().catch(() => FALLBACK_CONFIG))
  const wallet = useAsync(() => walletApi.get().catch(() => null))

  const [picked, setPicked] = useState(null) // RAZORPAY | WALLET | DEMO
  const [demoKind, setDemoKind] = useState('UPI')
  const [form, setForm] = useState({ vpa: '', card: '', expiry: '', cvv: '', holder: '' })
  const [errors, setErrors] = useState({})
  const [simulateFailure, setSimulateFailure] = useState(false)
  const [processing, setProcessing] = useState('') // '' | label
  const [failure, setFailure] = useState(null) // { title, message, ref, tone }

  const b = booking.data
  const cfg = config.data || (config.loading ? null : FALLBACK_CONFIG)
  const balance = wallet.data ? Number(wallet.data.balance) || 0 : null
  const walletOk = cfg?.walletEnabled !== false && balance != null && b && balance >= Number(b.amount)

  const defaultMethod = !cfg ? null : cfg.razorpayEnabled ? 'RAZORPAY' : walletOk ? 'WALLET' : 'DEMO'
  const method = picked || defaultMethod

  const set = (k, fmt) => (e) => {
    const v = fmt ? fmt(e.target.value) : e.target.value
    setForm((f) => ({ ...f, [k]: v }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  if ((booking.loading && !b) || !cfg)
    return (
      <div className="mx-auto max-w-5xl space-y-4">
        <Skeleton className="h-8 w-56" />
        <div className="grid gap-5 lg:grid-cols-[1.5fr_1fr]">
          <Skeleton className="h-96" />
          <Skeleton className="h-72" />
        </div>
      </div>
    )
  if (!b)
    return (
      <div className="card mx-auto max-w-xl">
        <ErrorState message={booking.error} onRetry={booking.reload} />
      </div>
    )

  const remaining = payDeadline(b) - now
  const expired = b.status === 'PENDING_PAYMENT' && remaining <= 0

  if (b.status !== 'PENDING_PAYMENT' || expired) return <NotPayable b={b} />

  const succeed = (p) => navigate(`/app/bookings/${b.id}/confirmed`, { replace: true, state: { payment: p } })

  const payRazorpay = async () => {
    setProcessing('Opening Razorpay…')
    try {
      const order = await userApi.razorpayOrder(b.id)
      setProcessing('Waiting for Razorpay…')
      const resp = await openRazorpayCheckout(order, { description: `Charging at ${b.stationName}` })
      setProcessing('Verifying payment…')
      const p = await userApi.razorpayVerify({ bookingId: b.id, ...resp })
      if (p?.status === 'SUCCESS') return succeed(p)
      setFailure({ title: 'Payment not confirmed', message: 'The gateway did not confirm this payment.', ref: p?.transactionRef })
    } catch (err) {
      if (err instanceof CheckoutDismissed) {
        setFailure({ tone: 'info', title: 'Payment cancelled', message: 'You closed Razorpay before paying. Your slot is still held — try again or pick another method.' })
      } else if (err?.response?.status === 503) {
        setFailure({ title: 'Razorpay unavailable', message: 'Online payments are not configured right now. Please use your wallet or the demo payment.' })
        config.setData({ ...cfg, razorpayEnabled: false })
        setPicked(null)
      } else {
        setFailure({ title: 'Payment failed', message: err?.response ? errorMessage(err) : err.message })
      }
      booking.reload()
    }
  }

  const payWallet = async () => {
    setProcessing('Debiting wallet…')
    try {
      const p = await userApi.payWithWallet(b.id)
      if (p?.status === 'SUCCESS') return succeed(p)
      setFailure({ title: 'Payment failed', message: 'The wallet payment did not go through.', ref: p?.transactionRef })
    } catch (err) {
      setFailure({ title: 'Wallet payment failed', message: errorMessage(err) })
      wallet.reload()
    }
  }

  const payDemo = async () => {
    const v = validateDemo(demoKind, form)
    setErrors(v)
    if (Object.keys(v).length) return false
    setProcessing('Processing payment…')
    try {
      await new Promise((r) => setTimeout(r, 800))
      const p = await userApi.pay({ bookingId: b.id, method: demoKind, simulateFailure })
      if (p?.status === 'SUCCESS') return succeed(p)
      setFailure({ title: 'Payment failed', message: 'Your bank declined this transaction. No money was deducted.', ref: p?.transactionRef })
    } catch (err) {
      setFailure({ title: 'Payment failed', message: errorMessage(err, 'Payment could not be processed.') })
      booking.reload()
    }
  }

  const submit = async (e) => {
    e?.preventDefault()
    if (processing) return
    setFailure(null)
    try {
      if (method === 'RAZORPAY') await payRazorpay()
      else if (method === 'WALLET') await payWallet()
      else await payDemo()
    } finally {
      setProcessing('')
    }
  }

  const options = [
    {
      id: 'RAZORPAY',
      title: 'Razorpay',
      sub: cfg.razorpayEnabled ? 'UPI, cards, netbanking · test mode' : 'Not configured on this server',
      icon: Zap,
      disabled: !cfg.razorpayEnabled,
      badge: cfg.razorpayEnabled ? 'Recommended' : null,
    },
    {
      id: 'WALLET',
      title: 'Terranova Wallet',
      sub: balance == null ? 'Balance unavailable' : `Balance ${formatINR(balance)}`,
      icon: Wallet,
      disabled: cfg.walletEnabled === false || !walletOk,
    },
    { id: 'DEMO', title: 'Demo payment', sub: 'Mock UPI / card — no real money', icon: FlaskConical, disabled: cfg.mockEnabled === false },
  ]

  const ctaLabel =
    method === 'RAZORPAY' ? `Pay ${formatINR(b.amount)} with Razorpay` : method === 'WALLET' ? `Pay ${formatINR(b.amount)} from wallet` : `${failure ? 'Retry' : 'Pay'} ${formatINR(b.amount)}`

  return (
    <div className="mx-auto max-w-5xl">
      <Link to={`/app/bookings/${b.id}`} className="mb-4 inline-flex items-center gap-1.5 text-sm text-ink/60 hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Booking details
      </Link>
      <BookingProgress step={3} />
      <div className="mt-5 flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-[28px]">Complete your payment</h1>
          <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/60">
            <Lock className="h-3.5 w-3.5" /> Your slot is reserved until the timer runs out
          </p>
        </div>
        <div
          className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${
            remaining < 3 * 60000 ? 'bg-red-50 text-red-700' : 'bg-amber-50 text-amber-800'
          }`}
        >
          <Timer className="h-4 w-4" /> Slot held for <Countdown ms={remaining} />
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[1.5fr_1fr]">
        <form onSubmit={submit} className="card p-5 sm:p-6" noValidate>
          <p className="label">Choose how to pay</p>
          <div className="space-y-2.5" role="radiogroup" aria-label="Payment method">
            {options.map((o) => {
              const active = method === o.id
              const Icon = o.icon
              return (
                <button
                  key={o.id}
                  type="button"
                  role="radio"
                  aria-checked={active}
                  disabled={o.disabled || Boolean(processing)}
                  onClick={() => {
                    setPicked(o.id)
                    setFailure(null)
                    setErrors({})
                  }}
                  className={`flex w-full items-center gap-4 rounded-2xl border p-4 text-left transition disabled:cursor-not-allowed disabled:opacity-55 ${
                    active ? 'border-brand-500 bg-brand-50/70 ring-2 ring-brand-500/25' : 'border-line bg-white hover:border-brand-300'
                  }`}
                >
                  <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${active ? 'bg-brand-600 text-lime-soft' : 'bg-paper text-ink/55'}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 font-semibold">
                      {o.title}
                      {o.badge && <span className="rounded-full bg-lime-soft px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand-800">{o.badge}</span>}
                    </span>
                    <span className="block text-xs text-ink/55">{o.sub}</span>
                  </span>
                  <span className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${active ? 'border-brand-600' : 'border-line'}`}>
                    {active && <span className="h-2.5 w-2.5 rounded-full bg-brand-600" />}
                  </span>
                </button>
              )
            })}
          </div>

          {!cfg.razorpayEnabled && (
            <p className="mt-3 flex items-start gap-2 text-xs text-ink/55">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /> Razorpay keys aren&apos;t configured on this server, so online checkout is disabled. Wallet and demo payments still work.
            </p>
          )}

          {/* method-specific panels */}
          <div className="mt-5">
            {method === 'RAZORPAY' && (
              <div className="rounded-2xl border border-line bg-paper/60 p-4 text-sm text-ink/70">
                You&apos;ll complete payment in Razorpay&apos;s secure window (test mode — use test cards / UPI <span className="font-mono">success@razorpay</span>).
              </div>
            )}
            {method === 'WALLET' && (
              <div className="rounded-2xl border border-line bg-paper/60 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-ink/60">Wallet balance</span>
                  <span className="font-semibold">{balance != null ? formatINR(balance) : '—'}</span>
                </div>
                <div className="mt-1 flex items-center justify-between">
                  <span className="text-ink/60">After payment</span>
                  <span className="font-semibold">{balance != null ? formatINR(balance - Number(b.amount)) : '—'}</span>
                </div>
              </div>
            )}
            {!walletOk && balance != null && cfg.walletEnabled !== false && (
              <p className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink/60">
                <Wallet className="h-3.5 w-3.5" /> Wallet balance {formatINR(balance)} is less than {formatINR(b.amount)}.
                <Link
                  to={`/app/wallet?topup=${Math.max(100, Math.ceil(Number(b.amount) - balance))}&return=${encodeURIComponent(`/app/pay/${b.id}`)}`}
                  className="font-semibold text-brand-600 hover:text-brand-800"
                >
                  Top up wallet →
                </Link>
              </p>
            )}
            {method === 'DEMO' && (
              <DemoPanel
                kind={demoKind}
                setKind={(k) => {
                  setDemoKind(k)
                  setErrors({})
                }}
                form={form}
                set={set}
                errors={errors}
                simulateFailure={simulateFailure}
                setSimulateFailure={setSimulateFailure}
              />
            )}
          </div>

          {failure && (
            <div
              role="alert"
              className={`mt-5 flex items-start gap-3 rounded-xl border p-4 text-sm ${
                failure.tone === 'info' ? 'border-brand-200 bg-brand-50 text-brand-900' : 'border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {failure.tone === 'info' ? <Info className="mt-0.5 h-5 w-5 shrink-0" /> : <XCircle className="mt-0.5 h-5 w-5 shrink-0" />}
              <div>
                <p className="font-semibold">{failure.title}</p>
                <p className="mt-0.5">{failure.message}</p>
                {failure.ref && <p className="mt-1 font-mono text-xs opacity-80">Ref {failure.ref}</p>}
                {failure.tone !== 'info' && <p className="mt-1 text-xs">Your slot is still held — you can retry below.</p>}
              </div>
            </div>
          )}

          <button type="submit" className="btn-primary mt-6 w-full py-3.5 text-base" disabled={Boolean(processing) || !method}>
            {processing ? (
              <>
                <Loader2 className="h-5 w-5 animate-spin" /> {processing}
              </>
            ) : (
              <>
                <Lock className="h-4 w-4" /> {ctaLabel}
              </>
            )}
          </button>
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-ink/45">
            <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
            {method === 'RAZORPAY' ? 'Card and UPI details are entered on Razorpay, never on Terranova.' : 'Demo/wallet payments never contact a real bank.'}
          </p>
        </form>

        <OrderSummary b={b} />
      </div>
    </div>
  )
}

function DemoPanel({ kind, setKind, form, set, errors, simulateFailure, setSimulateFailure }) {
  return (
    <div className="rounded-2xl border border-line p-4">
      <div className="mb-4 grid grid-cols-2 gap-2">
        {[
          ['UPI', 'UPI', Smartphone],
          ['CARD', 'Card', CreditCard],
        ].map(([k, label, Icon]) => (
          <button
            key={k}
            type="button"
            onClick={() => setKind(k)}
            aria-pressed={kind === k}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
              kind === k ? 'bg-brand-600 text-white' : 'bg-paper text-ink/65 hover:text-ink'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>
      {kind === 'UPI' ? (
        <PayField label="UPI ID" error={errors.vpa}>
          <input className="input" value={form.vpa} onChange={set('vpa')} placeholder="yourname@okbank" autoComplete="off" />
        </PayField>
      ) : (
        <div className="space-y-3">
          <PayField label="Card number" error={errors.card}>
            <input
              className="input font-mono tracking-wider"
              inputMode="numeric"
              value={form.card}
              onChange={set('card', (v) => digits(v).slice(0, 16).replace(/(.{4})/g, '$1 ').trim())}
              placeholder="4111 1111 1111 1111"
              autoComplete="cc-number"
            />
          </PayField>
          <div className="grid grid-cols-2 gap-3">
            <PayField label="Expiry" error={errors.expiry}>
              <input
                className="input font-mono"
                inputMode="numeric"
                value={form.expiry}
                onChange={set('expiry', (v) => {
                  const d = digits(v).slice(0, 4)
                  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d
                })}
                placeholder="MM/YY"
                autoComplete="cc-exp"
              />
            </PayField>
            <PayField label="CVV" error={errors.cvv}>
              <input className="input font-mono" type="password" inputMode="numeric" value={form.cvv} onChange={set('cvv', (v) => digits(v).slice(0, 4))} placeholder="•••" autoComplete="cc-csc" />
            </PayField>
          </div>
          <PayField label="Name on card" error={errors.holder}>
            <input className="input" value={form.holder} onChange={set('holder')} placeholder="As printed on card" autoComplete="cc-name" />
          </PayField>
        </div>
      )}
      <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-xl border border-dashed border-line bg-paper/60 p-3">
        <input type="checkbox" checked={simulateFailure} onChange={(e) => setSimulateFailure(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#C8423B]" />
        <span>
          <span className="block text-sm font-semibold">Simulate a failed payment</span>
          <span className="block text-xs text-ink/55">The mock gateway will decline this attempt so you can test the retry flow.</span>
        </span>
      </label>
    </div>
  )
}

function NotPayable({ b }) {
  const paid = ['CONFIRMED', 'CHECKED_IN', 'CHARGING', 'COMPLETED'].includes(b.status)
  return (
    <div className="card mx-auto max-w-xl p-8 text-center">
      <div className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl ${paid ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'}`}>
        {paid ? <CheckCircle2 className="h-7 w-7" /> : <AlertTriangle className="h-7 w-7" />}
      </div>
      <h1 className="mt-4 text-xl font-bold">{paid ? 'This booking is already paid' : b.status === 'CANCELLED' ? 'This booking was cancelled' : 'Payment window expired'}</h1>
      <p className="mt-2 text-sm text-ink/60">
        {paid ? 'Nothing more to pay — see your confirmation below.' : 'Unpaid reservations are released after 15 minutes so others can use the charger. Please book a new slot.'}
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        {paid ? (
          <Link to={`/app/bookings/${b.id}/confirmed`} className="btn-primary">
            View confirmation
          </Link>
        ) : (
          <Link to={`/app/book/${b.stationId}`} className="btn-primary">
            Book again
          </Link>
        )}
        <Link to="/app/bookings" className="btn-outline">
          My bookings
        </Link>
      </div>
    </div>
  )
}

function OrderSummary({ b }) {
  return (
    <aside className="h-fit lg:sticky lg:top-24">
      <div className="card overflow-hidden">
        <div className="bg-brand-800 px-5 py-4 text-white">
          <p className="text-xs uppercase tracking-wider text-lime-soft">Order summary</p>
          <p className="mt-1 font-display text-lg font-bold">{b.stationName}</p>
        </div>
        <dl className="space-y-3 px-5 py-4 text-sm">
          <Row k="Charging point" v={`${b.pointNumber} · ${CONNECTOR_LABELS[b.connectorType] || b.connectorType}`} />
          <Row k="Date" v={formatDate(b.startTime)} />
          <Row k="Time" v={`${formatTime(b.startTime)} – ${formatTime(b.endTime)}`} />
          <Row k="Duration" v={formatDuration(b.durationMinutes)} />
          <Row k="Booking ID" v={<span className="font-mono text-xs">{b.id.slice(-10).toUpperCase()}</span>} />
        </dl>
        <div className="space-y-2 border-t border-dashed border-line px-5 py-4 text-sm">
          <Row k="Charging fee (incl. GST)" v={formatINR(b.amount)} />
          <Row k="Convenience fee" v={formatINR(0)} />
          <div className="flex items-end justify-between pt-2">
            <span className="font-semibold">Total</span>
            <span className="font-display text-2xl font-bold text-brand-800">{formatINR(b.amount)}</span>
          </div>
        </div>
      </div>
    </aside>
  )
}

function PayField({ label, error, children }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}

function Row({ k, v }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-ink/55">{k}</dt>
      <dd className="text-right font-medium text-ink">{v}</dd>
    </div>
  )
}

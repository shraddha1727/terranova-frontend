import { useCallback, useEffect, useRef, useState } from 'react'
import { Camera, CameraOff, CheckCircle2, Keyboard, Loader2, QrCode, RotateCcw, ScanLine, XCircle } from 'lucide-react'
import { adminApi, errorMessage } from '../../lib/api'
import { CONNECTOR_LABELS } from '../../lib/constants'
import { formatDate, formatINR, formatTime } from '../../lib/format'
import { PageHeader, StatusBadge } from '../../components/ui/Feedback'

const READER_ID = 'tn-qr-reader'
const CODE_RE = /^[A-Z0-9]{8}$/

function cameraError(err) {
  const name = err?.name || ''
  const msg = String(err?.message || err || '')
  if (!window.isSecureContext) return 'The camera needs a secure page (https or localhost). Enter the code manually instead.'
  if (name === 'NotAllowedError' || /permission|denied/i.test(msg)) return 'Camera permission was denied. Allow camera access in your browser settings, or enter the code manually.'
  if (name === 'NotFoundError' || /not found|no camera|Requested device not found/i.test(msg)) return 'No camera was found on this device. Enter the code manually.'
  if (name === 'NotReadableError') return 'The camera is in use by another app.'
  return `Could not start the camera (${msg || name || 'unknown error'}).`
}

export default function CheckIn() {
  const scannerRef = useRef(null)
  const busyRef = useRef(false)
  const [camState, setCamState] = useState('idle') // idle | starting | scanning | error
  const [camError, setCamError] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null) // { ok, booking?, message, code }
  const [history, setHistory] = useState([])

  const stopCamera = useCallback(async () => {
    const sc = scannerRef.current
    scannerRef.current = null
    if (!sc) return
    try {
      if (sc.isScanning) await sc.stop()
      sc.clear()
    } catch {
      /* already stopped */
    }
  }, [])

  const submitCode = useCallback(
    async (raw) => {
      const c = String(raw || '').trim().toUpperCase()
      if (!CODE_RE.test(c)) {
        setResult({ ok: false, code: c, message: 'Check-in codes are 8 letters/numbers, e.g. 7KQ2M9XA.' })
        return
      }
      if (busyRef.current) return
      busyRef.current = true
      setBusy(true)
      try {
        const booking = await adminApi.checkIn(c)
        setResult({ ok: true, booking, code: c })
        setHistory((h) => [{ code: c, booking, at: new Date() }, ...h].slice(0, 6))
        setCode('')
      } catch (err) {
        const status = err?.response?.status
        setResult({
          ok: false,
          code: c,
          message: status === 404 ? `No booking found for code ${c}.` : errorMessage(err, 'Check-in failed.'),
        })
      } finally {
        busyRef.current = false
        setBusy(false)
      }
    },
    [],
  )

  const startCamera = async () => {
    setCamError('')
    setResult(null)
    setCamState('starting')
    try {
      const { Html5Qrcode } = await import('html5-qrcode')
      const sc = new Html5Qrcode(READER_ID, { verbose: false })
      scannerRef.current = sc
      await sc.start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: (w, h) => ({ width: Math.floor(Math.min(w, h) * 0.7), height: Math.floor(Math.min(w, h) * 0.7) }) },
        async (decoded) => {
          await stopCamera()
          setCamState('idle')
          submitCode(decoded)
        },
        () => {},
      )
      setCamState('scanning')
    } catch (err) {
      await stopCamera()
      setCamState('error')
      setCamError(cameraError(err))
    }
  }

  useEffect(() => () => void stopCamera(), [stopCamera])

  return (
    <div>
      <PageHeader title="Check-in" subtitle="Scan a driver's booking QR or type the 8-character code to check them in." />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.1fr_1fr]">
        <div className="space-y-5">
          <section className="card overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="flex items-center gap-2 font-display font-bold">
                <Camera className="h-4 w-4 text-brand-600" /> Scan QR
              </h2>
              {camState === 'scanning' ? (
                <button
                  className="btn-outline btn-sm"
                  onClick={async () => {
                    await stopCamera()
                    setCamState('idle')
                  }}
                >
                  <CameraOff className="h-3.5 w-3.5" /> Stop camera
                </button>
              ) : (
                <button className="btn-primary btn-sm" onClick={startCamera} disabled={camState === 'starting'}>
                  {camState === 'starting' ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5" />} Start camera
                </button>
              )}
            </div>
            <div className="relative bg-brand-950">
              <div id={READER_ID} className={`mx-auto w-full max-w-md [&_video]:!rounded-none ${camState === 'scanning' || camState === 'starting' ? 'min-h-[280px]' : 'hidden'}`} />
              {camState !== 'scanning' && camState !== 'starting' && (
                <div className="flex min-h-[280px] flex-col items-center justify-center px-6 py-10 text-center text-white">
                  {camState === 'error' ? (
                    <>
                      <CameraOff className="h-10 w-10 text-amber-300" />
                      <p className="mt-3 max-w-sm text-sm text-white/80">{camError}</p>
                    </>
                  ) : (
                    <>
                      <div className="relative flex h-28 w-28 items-center justify-center rounded-2xl border-2 border-dashed border-lime-soft/50">
                        <QrCode className="h-12 w-12 text-lime-soft/80" />
                        <span className="absolute inset-x-3 top-1/2 h-0.5 animate-pulse bg-lime-bright/70" />
                      </div>
                      <p className="mt-4 text-sm text-white/70">Start the camera and point it at the QR on the driver&apos;s phone.</p>
                    </>
                  )}
                </div>
              )}
            </div>
          </section>

          <form
            className="card p-5"
            onSubmit={(e) => {
              e.preventDefault()
              submitCode(code)
            }}
          >
            <h2 className="flex items-center gap-2 font-display font-bold">
              <Keyboard className="h-4 w-4 text-brand-600" /> Enter code manually
            </h2>
            <div className="mt-4 flex flex-col gap-2 sm:flex-row">
              <input
                className="input font-mono text-lg uppercase tracking-[0.3em]"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                placeholder="7KQ2M9XA"
                aria-label="Check-in code"
                autoComplete="off"
                spellCheck={false}
              />
              <button className="btn-primary px-6" disabled={busy || code.length !== 8}>
                {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <ScanLine className="h-4 w-4" />} Check in
              </button>
            </div>
            <p className="mt-2 text-xs text-ink/50">Check-in opens 15 minutes before the slot and closes when it ends.</p>
          </form>
        </div>

        <div className="space-y-5">
          <section className="card min-h-[200px] overflow-hidden" aria-live="polite">
            <div className="border-b border-line px-5 py-4">
              <h2 className="font-display font-bold">Result</h2>
            </div>
            {!result ? (
              <p className="px-5 py-12 text-center text-sm text-ink/50">Scan or enter a code to see the booking here.</p>
            ) : result.ok ? (
              <BookingResult b={result.booking} onNext={() => setResult(null)} />
            ) : (
              <div className="flex items-start gap-3 p-5">
                <XCircle className="mt-0.5 h-6 w-6 shrink-0 text-red-600" />
                <div>
                  <p className="font-semibold text-red-700">Check-in refused</p>
                  <p className="mt-1 text-sm text-ink/70">{result.message}</p>
                  {result.code && <p className="mt-1 font-mono text-xs text-ink/45">Code {result.code}</p>}
                  <button className="btn-outline btn-sm mt-4" onClick={() => setResult(null)}>
                    <RotateCcw className="h-3.5 w-3.5" /> Try another
                  </button>
                </div>
              </div>
            )}
          </section>

          {history.length > 0 && (
            <section className="card overflow-hidden">
              <div className="border-b border-line px-5 py-4">
                <h2 className="font-display font-bold">Checked in this session</h2>
              </div>
              <ul className="divide-y divide-line">
                {history.map((h) => (
                  <li key={h.code + h.at.getTime()} className="flex items-center justify-between gap-3 px-5 py-3 text-sm">
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{h.booking?.userName}</span>
                      <span className="block truncate text-xs text-ink/50">
                        {h.booking?.stationName} · {h.booking?.pointNumber}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs text-ink/45">{formatTime(h.at)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>
    </div>
  )
}

function BookingResult({ b, onNext }) {
  return (
    <div className="p-5">
      <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 p-4 text-emerald-800">
        <CheckCircle2 className="h-7 w-7 shrink-0" />
        <div>
          <p className="font-semibold">Checked in</p>
          <p className="text-sm">The driver can now start charging{b.checkedInAt ? ` · ${formatTime(b.checkedInAt)}` : ''}.</p>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-4 text-sm">
        <Item k="Driver" v={b.userName} sub={b.userEmail} />
        <Item k="Station" v={b.stationName} sub={`${b.pointNumber} · ${CONNECTOR_LABELS[b.connectorType] || b.connectorType}`} />
        <Item k="Slot" v={`${formatTime(b.startTime)} – ${formatTime(b.endTime)}`} sub={formatDate(b.startTime)} />
        <Item k="Amount" v={formatINR(b.amount)} sub={<StatusBadge status={b.status} />} />
      </dl>
      <button className="btn-primary mt-5 w-full" onClick={onNext}>
        <ScanLine className="h-4 w-4" /> Check in next driver
      </button>
    </div>
  )
}

function Item({ k, v, sub }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs uppercase tracking-wide text-ink/45">{k}</dt>
      <dd className="mt-0.5 truncate font-semibold">{v}</dd>
      {sub && <dd className="mt-0.5 truncate text-xs text-ink/55">{sub}</dd>}
    </div>
  )
}

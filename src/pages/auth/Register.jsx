import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth, useToast } from '../../lib/contexts'
import { errorMessage } from '../../lib/api'
import { Field } from '../../admin/components'
import AuthShell, { FormAlert } from './AuthShell'

const EMPTY = { name: '', email: '', phone: '', vehicleType: '', password: '', confirm: '' }

function validate(f) {
  const e = {}
  if (!f.name.trim()) e.name = 'Please enter your name'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) e.email = 'Enter a valid email address'
  if (!/^[6-9]\d{9}$/.test(f.phone.replace(/[\s-]/g, ''))) e.phone = 'Enter a 10-digit Indian mobile number'
  if (f.password.length < 6) e.password = 'Password must be at least 6 characters'
  if (f.confirm !== f.password) e.confirm = 'Passwords do not match'
  return e
}

export default function Register() {
  const { register, isAuthenticated, homePath } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [form, setForm] = useState(EMPTY)
  const [errors, setErrors] = useState({})
  const [apiError, setApiError] = useState('')
  const [loading, setLoading] = useState(false)

  if (isAuthenticated) return <Navigate to={homePath} replace />

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    if (errors[k]) setErrors((x) => ({ ...x, [k]: undefined }))
  }

  const submit = async (e) => {
    e.preventDefault()
    setApiError('')
    const v = validate(form)
    setErrors(v)
    if (Object.keys(v).length) return
    setLoading(true)
    try {
      const u = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone.replace(/[\s-]/g, ''),
        vehicleType: form.vehicleType.trim() || undefined,
        password: form.password,
      })
      toast.success(`Welcome to TERRANOVA, ${u.name.split(' ')[0]}!`)
      const from = location.state?.from
      navigate(from && from.startsWith('/app') ? from : '/app', { replace: true })
    } catch (err) {
      const details = err?.response?.data?.details
      if (details && typeof details === 'object') setErrors(details)
      if (err?.response?.status === 409) setErrors((x) => ({ ...x, email: errorMessage(err, 'This email is already registered') }))
      setApiError(errorMessage(err, 'Could not create your account.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell title="Join the smarter way to charge your EV.">
      <h2 className="text-3xl font-bold text-brand-900">Create your account</h2>
      <p className="mt-2 text-sm text-ink/60">It takes less than a minute. No membership fees.</p>
      <FormAlert>{apiError}</FormAlert>
      <form onSubmit={submit} noValidate className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Full name" error={errors.name}>
            <input id="name" className="input" autoComplete="name" value={form.name} onChange={set('name')} placeholder="Aryan Kapoor" />
          </Field>
        </div>
        <div className="sm:col-span-2">
          <Field label="Email" error={errors.email}>
            <input id="email" type="email" className="input" autoComplete="email" value={form.email} onChange={set('email')} placeholder="you@example.com" />
          </Field>
        </div>
        <Field label="Phone" error={errors.phone}>
          <input id="phone" type="tel" inputMode="numeric" className="input" autoComplete="tel" value={form.phone} onChange={set('phone')} placeholder="9876543210" />
        </Field>
        <Field label="Vehicle (optional)" error={errors.vehicleType}>
          <input id="vehicleType" className="input" value={form.vehicleType} onChange={set('vehicleType')} placeholder="Tata Nexon EV" />
        </Field>
        <Field label="Password" error={errors.password}>
          <input id="password" type="password" className="input" autoComplete="new-password" value={form.password} onChange={set('password')} placeholder="Min. 6 characters" />
        </Field>
        <Field label="Confirm password" error={errors.confirm}>
          <input id="confirm" type="password" className="input" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} placeholder="Repeat password" />
        </Field>
        <button type="submit" className="btn-primary py-3 sm:col-span-2" disabled={loading}>
          {loading ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="mt-5 text-center text-sm text-ink/60">
        Already have an account?{' '}
        <Link to="/login" state={location.state} className="font-semibold text-brand-600 hover:text-brand-800">
          Sign in
        </Link>
      </p>
    </AuthShell>
  )
}

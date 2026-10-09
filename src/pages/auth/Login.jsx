import { useState } from 'react'
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react'
import { RoleMismatchError, useAuth, useToast } from '../../lib/contexts'
import { errorMessage } from '../../lib/api'
import AuthShell, { FormAlert } from './AuthShell'

const DEMO = {
  user: { email: 'shraddha@terranova.com', password: 'shraddha123' },
  admin: { email: 'admin@terranova.com', password: 'admin123' },
}

/** Where to go after login: the requested page if it belongs to the role's area, else its home. */
function destination(role, from) {
  const area = role === 'ADMIN' ? '/admin' : '/app'
  if (from && from.startsWith(area)) return from
  return role === 'ADMIN' ? '/admin/dashboard' : '/app'
}

export default function Login() {
  const { login, isAuthenticated, user } = useAuth()
  const toast = useToast()
  const navigate = useNavigate()
  const location = useLocation()
  const [params, setParams] = useSearchParams()
  const mode = params.get('mode') === 'admin' ? 'admin' : 'user'
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const expired = params.get('expired')
  const from = location.state?.from

  if (isAuthenticated) return <Navigate to={destination(user.role, from)} replace />

  const setMode = (m) => {
    setError('')
    const next = new URLSearchParams(params)
    next.set('mode', m)
    next.delete('expired')
    setParams(next, { replace: true, state: location.state })
  }

  const submit = async (e) => {
    e.preventDefault()
    setError('')
    if (!email.trim() || !password) {
      setError('Please enter your email and password.')
      return
    }
    setLoading(true)
    try {
      // Admin mode strictly requires ADMIN. User mode accepts an admin too and simply
      // routes them to the admin console (with a heads-up), which is the sensible outcome.
      const u = await login(email.trim(), password, mode === 'admin' ? 'ADMIN' : undefined)
      if (mode === 'user' && u.role === 'ADMIN') toast.info('You signed in with an administrator account, so we opened the admin console.')
      navigate(destination(u.role, from), { replace: true })
    } catch (err) {
      if (err instanceof RoleMismatchError) setError(err.message)
      else if (err?.response?.status === 401) setError('Incorrect email or password.')
      else if (err?.response?.status === 403) setError(errorMessage(err, 'This account has been deactivated. Please contact support.'))
      else setError(errorMessage(err, 'Login failed. Please try again.'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <AuthShell mode={mode} title={mode === 'admin' ? 'Operate your charging network with confidence.' : 'Your next charge is a few taps away.'}>
      <h2 className="text-3xl font-bold text-brand-900">Welcome back</h2>
      <p className="mt-2 text-sm text-ink/60">Sign in to {mode === 'admin' ? 'the TERRANOVA admin console' : 'book and manage your charging sessions'}.</p>

      <div role="tablist" aria-label="Login type" className="mt-7 grid grid-cols-2 rounded-2xl border border-line bg-paper p-1">
        {[
          ['user', 'EV driver', User],
          ['admin', 'Admin', ShieldCheck],
        ].map(([m, label, Icon]) => (
          <button
            key={m}
            role="tab"
            type="button"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-sm font-semibold transition ${
              mode === m ? 'bg-white text-brand-700 shadow-sm ring-1 ring-line' : 'text-ink/55 hover:text-ink'
            }`}
          >
            <Icon className="h-4 w-4" /> {label}
          </button>
        ))}
      </div>

      {expired && !error && <FormAlert tone="info">Your session has expired. Please sign in again.</FormAlert>}
      <FormAlert>{error}</FormAlert>

      <form onSubmit={submit} className="mt-6 space-y-4" noValidate>
        <div>
          <label className="label" htmlFor="email">
            Email
          </label>
          <div className="relative">
            <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
            <input
              id="email"
              type="email"
              autoComplete="username"
              className="input pl-10"
              placeholder={DEMO[mode].email}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="password">
            Password
          </label>
          <div className="relative">
            <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink/35" />
            <input
              id="password"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              className="input pl-10 pr-10"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            <button
              type="button"
              onClick={() => setShow((s) => !s)}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-ink/40 hover:text-ink"
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>
        <button type="submit" className="btn-primary w-full py-3" disabled={loading}>
          {loading ? 'Signing in…' : mode === 'admin' ? 'Sign in to admin console' : 'Sign in'}
        </button>
      </form>

      {mode === 'user' && (
        <p className="mt-5 text-center text-sm text-ink/60">
          New to TERRANOVA?{' '}
          <Link to="/register" state={location.state} className="font-semibold text-brand-600 hover:text-brand-800">
            Create an account
          </Link>
        </p>
      )}

      <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {['user', 'admin'].map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMode(m)
              setEmail(DEMO[m].email)
              setPassword(DEMO[m].password)
            }}
            className="rounded-xl border border-dashed border-brand-200 bg-brand-50/60 p-3 text-left text-xs text-brand-800 hover:bg-brand-50"
          >
            <span className="font-semibold">Demo {m === 'admin' ? 'admin' : 'driver'}</span> — click to fill
            <br />
            <span className="text-brand-800/70">
              {DEMO[m].email} · {DEMO[m].password}
            </span>
          </button>
        ))}
      </div>
    </AuthShell>
  )
}

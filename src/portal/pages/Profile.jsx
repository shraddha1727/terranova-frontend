import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckCircle2, KeyRound, LogOut, Save, UserRound } from 'lucide-react'
import { authApi, errorMessage } from '../../lib/api'
import { useAuth, useToast } from '../../lib/contexts'
import { formatDate } from '../../lib/format'
import { Avatar, PageHeader } from '../../components/ui/Feedback'
import { Field } from '../../admin/components'

export default function Profile() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Profile"
        subtitle="Manage your personal details and password."
        actions={
          <button
            className="btn-outline text-red-600 hover:border-red-200 hover:bg-red-50"
            onClick={() => {
              logout()
              navigate('/login', { replace: true })
            }}
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        }
      />

      <div className="card mb-5 flex flex-wrap items-center gap-4 p-5">
        <Avatar name={user?.name} className="h-16 w-16 text-lg" />
        <div className="min-w-0">
          <p className="truncate text-xl font-bold">{user?.name}</p>
          <p className="truncate text-sm text-ink/55">{user?.email}</p>
          {user?.createdAt && <p className="text-xs text-ink/45">Member since {formatDate(user.createdAt)}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <DetailsForm />
        <PasswordForm />
      </div>
    </div>
  )
}

function DetailsForm() {
  const { user, updateUser } = useAuth()
  const toast = useToast()
  const [form, setForm] = useState({ name: user?.name || '', phone: user?.phone || '', vehicleType: user?.vehicleType || '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))
  const dirty = form.name !== (user?.name || '') || form.phone !== (user?.phone || '') || form.vehicleType !== (user?.vehicleType || '')

  const submit = async (e) => {
    e.preventDefault()
    const v = {}
    if (!form.name.trim()) v.name = 'Name is required'
    if (form.phone && !/^[6-9]\d{9}$/.test(form.phone.replace(/[\s-]/g, ''))) v.phone = 'Enter a 10-digit Indian mobile number'
    setErrors(v)
    if (Object.keys(v).length) return
    setSaving(true)
    try {
      const updated = await authApi.updateMe({ name: form.name.trim(), phone: form.phone.replace(/[\s-]/g, ''), vehicleType: form.vehicleType.trim() })
      updateUser(updated)
      toast.success('Profile updated.')
    } catch (err) {
      const d = err?.response?.data?.details
      if (d) setErrors(d)
      toast.error(errorMessage(err), 'Profile not saved')
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-4 p-5" noValidate>
      <h2 className="flex items-center gap-2 font-display font-bold">
        <UserRound className="h-4 w-4 text-brand-600" /> Personal details
      </h2>
      <Field label="Full name" error={errors.name}>
        <input id="profile-name" className="input" value={form.name} onChange={set('name')} />
      </Field>
      <Field label="Email">
        <input className="input bg-paper text-ink/55" value={user?.email || ''} disabled />
      </Field>
      <Field label="Phone" error={errors.phone}>
        <input id="profile-phone" className="input" inputMode="numeric" value={form.phone} onChange={set('phone')} />
      </Field>
      <Field label="Vehicle" error={errors.vehicleType}>
        <input id="profile-vehicle" className="input" value={form.vehicleType} onChange={set('vehicleType')} placeholder="e.g. Tata Nexon EV" />
      </Field>
      <button className="btn-primary w-full" disabled={saving || !dirty}>
        <Save className="h-4 w-4" /> {saving ? 'Saving…' : 'Save changes'}
      </button>
    </form>
  )
}

function PasswordForm() {
  const toast = useToast()
  const [form, setForm] = useState({ current: '', next: '', confirm: '' })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }))
    setErrors((x) => ({ ...x, [k]: undefined }))
    setDone(false)
  }

  const submit = async (e) => {
    e.preventDefault()
    const v = {}
    if (!form.current) v.current = 'Enter your current password'
    if (form.next.length < 6) v.next = 'New password must be at least 6 characters'
    else if (form.next === form.current) v.next = 'New password must be different'
    if (form.confirm !== form.next) v.confirm = 'Passwords do not match'
    setErrors(v)
    if (Object.keys(v).length) return
    setSaving(true)
    try {
      await authApi.changePassword(form.current, form.next)
      setForm({ current: '', next: '', confirm: '' })
      setDone(true)
      toast.success('Password changed.')
    } catch (err) {
      // 400 "Current password is incorrect" → inline, session is kept
      const status = err?.response?.status
      const msg = errorMessage(err, 'Could not change password')
      if (status === 400 || status === 401) setErrors({ current: msg })
      else toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} className="card h-fit space-y-4 p-5" noValidate>
      <h2 className="flex items-center gap-2 font-display font-bold">
        <KeyRound className="h-4 w-4 text-brand-600" /> Change password
      </h2>
      <Field label="Current password" error={errors.current}>
        <input id="pw-current" type="password" className="input" autoComplete="current-password" value={form.current} onChange={set('current')} />
      </Field>
      <Field label="New password" error={errors.next}>
        <input id="pw-new" type="password" className="input" autoComplete="new-password" value={form.next} onChange={set('next')} />
      </Field>
      <Field label="Confirm new password" error={errors.confirm}>
        <input id="pw-confirm" type="password" className="input" autoComplete="new-password" value={form.confirm} onChange={set('confirm')} />
      </Field>
      {done && (
        <p className="flex items-center gap-2 text-sm text-emerald-700">
          <CheckCircle2 className="h-4 w-4" /> Your password has been updated.
        </p>
      )}
      <button className="btn-primary w-full" disabled={saving}>
        {saving ? 'Updating…' : 'Update password'}
      </button>
    </form>
  )
}

import { useEffect, useState } from 'react'
import { Users as UsersIcon } from 'lucide-react'
import { adminApi, errorMessage } from '../../lib/api'
import { useAsync } from '../../lib/useAsync'
import { useAuth, useToast } from '../../lib/contexts'
import { ROLES } from '../../lib/constants'
import { formatDate } from '../../lib/format'
import { ConfirmDialog } from '../../components/ui/Modal'
import { Avatar, EmptyState, ErrorState, PageHeader, Pagination, StatusBadge, TableSkeleton } from '../../components/ui/Feedback'
import { FilterBar, SearchInput, Select, TableWrap } from '../components'

const SIZE = 15

function useDebounced(value, delay = 350) {
  const [v, setV] = useState(value)
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay)
    return () => clearTimeout(t)
  }, [value, delay])
  return v
}

export default function Users() {
  const toast = useToast()
  const { user: me } = useAuth()
  const [q, setQ] = useState('')
  const [role, setRole] = useState('')
  const [page, setPage] = useState(0)
  const [toggling, setToggling] = useState(null)
  const [busy, setBusy] = useState(false)
  const dq = useDebounced(q)

  const { data, loading, error, reload, setData } = useAsync(
    () => adminApi.users({ q: dq.trim(), role, page, size: SIZE }),
    JSON.stringify({ dq, role, page }),
  )
  const rows = data?.content || []

  const apply = async () => {
    const u = toggling
    setBusy(true)
    try {
      const updated = await adminApi.setUserActive(u.id, !u.active)
      setData((d) => (d ? { ...d, content: d.content.map((x) => (x.id === u.id ? { ...x, ...(updated || { active: !u.active }) } : x)) } : d))
      toast.success(`${u.name} ${u.active ? 'deactivated' : 'reactivated'}.`)
      setToggling(null)
    } catch (err) {
      toast.error(errorMessage(err), 'Could not update user')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div>
      <PageHeader title="Users" subtitle={data ? `${data.totalElements ?? 0} registered accounts` : 'Drivers and administrators'} />
      <div className="card overflow-hidden">
        <FilterBar>
          <SearchInput
            value={q}
            onChange={(v) => {
              setQ(v)
              setPage(0)
            }}
            placeholder="Search name, email or phone"
            className="sm:w-80"
          />
          <Select
            value={role}
            onChange={(v) => {
              setRole(v)
              setPage(0)
            }}
            options={ROLES}
            allLabel="All roles"
          />
        </FilterBar>

        {loading && !data ? (
          <TableSkeleton rows={8} cols={5} />
        ) : error && !data ? (
          <ErrorState message={error} onRetry={reload} />
        ) : rows.length === 0 ? (
          <EmptyState icon={UsersIcon} title="No users found" message={q || role ? 'Try a different search.' : 'Registered users will appear here.'} />
        ) : (
          <div className={loading ? 'opacity-60 transition-opacity' : ''}>
            <TableWrap>
              <table className="table-base">
                <thead>
                  <tr>
                    <th>User</th>
                    <th>Phone</th>
                    <th>Vehicle</th>
                    <th>Role</th>
                    <th>Joined</th>
                    <th>Status</th>
                    <th className="text-right">Active</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((u) => {
                    const self = me?.id === u.id
                    return (
                      <tr key={u.id}>
                        <td className="min-w-[220px]">
                          <div className="flex items-center gap-3">
                            <Avatar name={u.name} />
                            <div>
                              <p className="font-medium">
                                {u.name} {self && <span className="text-xs text-ink/40">(you)</span>}
                              </p>
                              <p className="text-xs text-ink/50">{u.email}</p>
                            </div>
                          </div>
                        </td>
                        <td className="whitespace-nowrap">{u.phone || '—'}</td>
                        <td className="whitespace-nowrap">{u.vehicleType || '—'}</td>
                        <td>
                          <StatusBadge status={u.role} />
                        </td>
                        <td className="whitespace-nowrap">{formatDate(u.createdAt)}</td>
                        <td>
                          {u.active ? <StatusBadge status="ACTIVE" /> : <StatusBadge status="INACTIVE" />}
                        </td>
                        <td className="text-right">
                          <Toggle checked={Boolean(u.active)} disabled={self} onChange={() => setToggling(u)} label={`Toggle ${u.name}`} />
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </TableWrap>
            <Pagination page={data.page ?? page} size={data.size ?? SIZE} totalPages={data.totalPages ?? 1} totalElements={data.totalElements ?? rows.length} onChange={setPage} />
          </div>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(toggling)}
        onClose={() => setToggling(null)}
        onConfirm={apply}
        loading={busy}
        danger={toggling?.active}
        title={toggling?.active ? 'Deactivate user?' : 'Reactivate user?'}
        confirmLabel={toggling?.active ? 'Deactivate' : 'Reactivate'}
        message={
          toggling?.active
            ? `${toggling?.name} will no longer be able to sign in or make bookings.`
            : `${toggling?.name} will regain access to the TERRANOVA app.`
        }
      />
    </div>
  )
}

function Toggle({ checked, onChange, disabled, label }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
      title={disabled ? "You can't deactivate your own account" : undefined}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition disabled:cursor-not-allowed disabled:opacity-40 ${
        checked ? 'bg-brand-600' : 'bg-ink/20'
      }`}
    >
      <span className={`inline-block h-5 w-5 rounded-full bg-white shadow transition ${checked ? 'translate-x-[22px]' : 'translate-x-0.5'}`} />
    </button>
  )
}

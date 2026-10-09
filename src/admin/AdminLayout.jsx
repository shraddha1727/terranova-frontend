import { Suspense, useEffect, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import {
  BarChart3,
  BatteryCharging,
  ScanLine,
  CalendarCheck,
  ChevronsLeft,
  ChevronsRight,
  CreditCard,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareWarning,
  Star,
  Users,
  X,
  Zap,
} from 'lucide-react'
import { useAuth } from '../lib/contexts'
import Logo, { LogoMark } from '../components/Logo'
import { Avatar, Skeleton } from '../components/ui/Feedback'
import ErrorBoundary from '../components/ui/ErrorBoundary'

const NAV = [
  { to: '/admin/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/stations', label: 'Stations', icon: Zap },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck },
  { to: '/admin/checkin', label: 'Check-in', icon: ScanLine },
  { to: '/admin/sessions', label: 'Live sessions', icon: BatteryCharging },
  { to: '/admin/users', label: 'Users', icon: Users },
  { to: '/admin/payments', label: 'Payments', icon: CreditCard },
  { to: '/admin/complaints', label: 'Complaints', icon: MessageSquareWarning },
  { to: '/admin/feedback', label: 'Feedback', icon: Star },
  { to: '/admin/reports', label: 'Reports', icon: BarChart3 },
]

const COLLAPSE_KEY = 'tn_sidebar_collapsed'

function SidebarContent({ collapsed, onNavigate }) {
  return (
    <nav className="flex flex-1 flex-col gap-1 px-3 py-4">
      {NAV.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          onClick={onNavigate}
          title={collapsed ? label : undefined}
          className={({ isActive }) =>
            `group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
              isActive ? 'bg-lime-soft text-brand-900 shadow-sm' : 'text-white/65 hover:bg-white/10 hover:text-white'
            } ${collapsed ? 'justify-center' : ''}`
          }
        >
          <Icon className="h-5 w-5 shrink-0" />
          {!collapsed && <span className="truncate">{label}</span>}
        </NavLink>
      ))}
      <div className="mt-auto pt-4">
        <Link
          to="/"
          title={collapsed ? 'View website' : undefined}
          className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-white/50 transition hover:bg-white/10 hover:text-white ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <ExternalLink className="h-5 w-5 shrink-0" />
          {!collapsed && 'View website'}
        </Link>
      </div>
    </nav>
  )
}

export default function AdminLayout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === '1'
    } catch {
      return false
    }
  })
  const [drawer, setDrawer] = useState(false)

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? '1' : '0')
    } catch {
      /* ignore */
    }
  }, [collapsed])

  const current = NAV.find((n) => location.pathname.startsWith(n.to))

  const doLogout = () => {
    logout()
    navigate('/login?mode=admin', { replace: true })
  }

  return (
    <div className="min-h-screen bg-paper">
      {/* desktop sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 hidden flex-col bg-brand-900 transition-[width] duration-200 lg:flex ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className={`flex h-16 items-center border-b border-white/10 ${collapsed ? 'justify-center' : 'px-5'}`}>
          {collapsed ? <LogoMark /> : <Logo light />}
        </div>
        <SidebarContent collapsed={collapsed} />
        <button
          onClick={() => setCollapsed((c) => !c)}
          className="mx-3 mb-4 flex items-center justify-center gap-2 rounded-xl border border-white/10 py-2 text-xs text-white/50 hover:bg-white/5 hover:text-white"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <ChevronsRight className="h-4 w-4" /> : (
            <>
              <ChevronsLeft className="h-4 w-4" /> Collapse
            </>
          )}
        </button>
      </aside>

      {/* mobile drawer */}
      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 animate-fade-in bg-brand-950/50" onClick={() => setDrawer(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 animate-slide-up flex-col bg-brand-900">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <Logo light />
              <button onClick={() => setDrawer(false)} className="rounded-lg p-1.5 text-white/60 hover:bg-white/10" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            <SidebarContent onNavigate={() => setDrawer(false)} />
          </aside>
        </div>
      )}

      <div className={`transition-[padding] duration-200 ${collapsed ? 'lg:pl-[76px]' : 'lg:pl-64'}`}>
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-line bg-white/85 px-4 backdrop-blur-xl sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button onClick={() => setDrawer(true)} className="rounded-lg p-2 text-ink hover:bg-black/5 lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <p className="hidden text-xs text-ink/45 sm:block">Admin console</p>
              <p className="truncate font-display text-base font-bold leading-tight">{current?.label || 'Admin'}</p>
            </div>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="flex items-center gap-2.5">
              <Avatar name={user?.name} />
              <div className="hidden leading-tight sm:block">
                <p className="text-sm font-semibold">{user?.name || 'Administrator'}</p>
                <p className="text-xs text-ink/50">{user?.email}</p>
              </div>
            </div>
            <span className="hidden h-8 w-px bg-line sm:block" />
            <button onClick={doLogout} className="btn-ghost px-3" title="Log out">
              <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1400px] px-4 py-6 sm:px-6 lg:py-8">
          <ErrorBoundary key={location.pathname}>
            <Suspense
              fallback={
                <div className="space-y-4">
                  <Skeleton className="h-8 w-48" />
                  <Skeleton className="h-64 w-full" />
                </div>
              }
            >
              <Outlet />
            </Suspense>
          </ErrorBoundary>
        </main>
      </div>
    </div>
  )
}

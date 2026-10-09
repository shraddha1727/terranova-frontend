import { Suspense, useEffect, useRef, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { Bell, CalendarCheck, ChevronDown, CreditCard, Home, LifeBuoy, LogOut, MapPin, UserRound, Wallet, Zap } from 'lucide-react'
import { NotificationBell } from './notifications'
import { useAuth } from '../lib/contexts'
import Logo from '../components/Logo'
import { Avatar, Skeleton } from '../components/ui/Feedback'
import ErrorBoundary from '../components/ui/ErrorBoundary'

const NAV = [
  { to: '/app', label: 'Home', icon: Home, end: true },
  { to: '/app/stations', label: 'Find stations', short: 'Stations', icon: MapPin },
  { to: '/app/bookings', label: 'My bookings', short: 'Bookings', icon: CalendarCheck },
  { to: '/app/wallet', label: 'Wallet', icon: Wallet },
  { to: '/app/payments', label: 'Payments', icon: CreditCard, desktopOnly: true },
  { to: '/app/support', label: 'Support', icon: LifeBuoy, desktopOnly: true },
]

const MOBILE_TABS = [...NAV.filter((n) => !n.desktopOnly), { to: '/app/profile', label: 'Profile', icon: UserRound }]

function UserMenu() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    if (!open) return
    const onDoc = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    return () => document.removeEventListener('mousedown', onDoc)
  }, [open])

  const doLogout = () => {
    logout()
    navigate('/login', { replace: true })
  }

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-line bg-white py-1 pl-1 pr-2.5 transition hover:border-brand-300"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Account menu"
      >
        <Avatar name={user?.name} className="h-8 w-8 text-xs" />
        <span className="hidden max-w-[120px] truncate text-sm font-semibold sm:block">{user?.name?.split(' ')[0]}</span>
        <ChevronDown className="h-4 w-4 text-ink/40" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-12 z-50 w-60 animate-fade-in overflow-hidden rounded-2xl border border-line bg-white shadow-lift">
          <div className="border-b border-line px-4 py-3">
            <p className="truncate text-sm font-semibold">{user?.name}</p>
            <p className="truncate text-xs text-ink/50">{user?.email}</p>
          </div>
          <div className="p-1.5">
            {[
              ['/app/profile', 'Profile & security', UserRound],
              ['/app/wallet', 'Wallet', Wallet],
              ['/app/payments', 'Payment history', CreditCard],
              ['/app/notifications', 'Notifications', Bell],
              ['/app/support', 'Help & support', LifeBuoy],
            ].map(([to, label, Icon]) => (
              <Link key={to} to={to} role="menuitem" onClick={() => setOpen(false)} className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-ink/75 hover:bg-paper hover:text-ink">
                <Icon className="h-4 w-4" /> {label}
              </Link>
            ))}
            <button role="menuitem" onClick={doLogout} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-red-600 hover:bg-red-50">
              <LogOut className="h-4 w-4" /> Log out
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default function PortalLayout() {
  const location = useLocation()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [location.pathname])

  return (
    <div className="min-h-screen bg-paper pb-24 lg:pb-0">
      <header className="sticky top-0 z-40 border-b border-line bg-white/85 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-6 xl:gap-8">
            <Link to="/app" aria-label="TERRANOVA home">
              <Logo />
            </Link>
            <nav className="hidden items-center gap-0.5 lg:flex">
              {NAV.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `whitespace-nowrap rounded-lg px-2.5 py-2 text-sm font-medium transition lg:px-3 ${isActive ? 'bg-brand-50 text-brand-700' : 'text-ink/65 hover:bg-black/5 hover:text-ink'}`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
          <div className="flex items-center gap-2">
            <Link to="/app/stations" className="btn-primary hidden xl:inline-flex">
              <Zap className="h-4 w-4 fill-lime-soft text-lime-soft" /> Book a charge
            </Link>
            <NotificationBell />
            <UserMenu />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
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

      {/* mobile bottom tab bar */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 backdrop-blur-xl lg:hidden"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
        aria-label="Primary"
      >
        <div className="grid grid-cols-5">
          {MOBILE_TABS.map(({ to, label, short, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => `flex flex-col items-center gap-1 py-2.5 text-[11px] font-medium ${isActive ? 'text-brand-700' : 'text-ink/50'}`}
            >
              {({ isActive }) => (
                <>
                  <span className={`flex h-7 w-12 items-center justify-center rounded-full transition ${isActive ? 'bg-lime-soft/70' : ''}`}>
                    <Icon className="h-5 w-5" />
                  </span>
                  {short || label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}

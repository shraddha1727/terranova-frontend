import { lazy, Suspense } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import Landing from './pages/Landing'
import NotFound from './pages/NotFound'
import ProtectedRoute from './admin/ProtectedRoute'
import { LogoMark } from './components/Logo'

// auth
const Login = lazy(() => import('./pages/auth/Login'))
const Register = lazy(() => import('./pages/auth/Register'))

// customer portal
const PortalLayout = lazy(() => import('./portal/PortalLayout'))
const Home = lazy(() => import('./portal/pages/Home'))
const FindStations = lazy(() => import('./portal/pages/Stations'))
const StationDetail = lazy(() => import('./portal/pages/StationDetail'))
const Book = lazy(() => import('./portal/pages/Book'))
const Pay = lazy(() => import('./portal/pages/Pay'))
const Confirmed = lazy(() => import('./portal/pages/Confirmed'))
const MyBookings = lazy(() => import('./portal/pages/Bookings'))
const BookingDetail = lazy(() => import('./portal/pages/BookingDetail'))
const MyPayments = lazy(() => import('./portal/pages/Payments'))
const Support = lazy(() => import('./portal/pages/Support'))
const Profile = lazy(() => import('./portal/pages/Profile'))
const WalletPage = lazy(() => import('./portal/pages/Wallet'))
const SessionPage = lazy(() => import('./portal/pages/Session'))
const NotificationsPage = lazy(() => import('./portal/pages/Notifications'))

// admin
const AdminLayout = lazy(() => import('./admin/AdminLayout'))
const Dashboard = lazy(() => import('./admin/pages/Dashboard'))
const Stations = lazy(() => import('./admin/pages/Stations'))
const Bookings = lazy(() => import('./admin/pages/Bookings'))
const Users = lazy(() => import('./admin/pages/Users'))
const Payments = lazy(() => import('./admin/pages/Payments'))
const Complaints = lazy(() => import('./admin/pages/Complaints'))
const FeedbackPage = lazy(() => import('./admin/pages/Feedback'))
const Reports = lazy(() => import('./admin/pages/Reports'))
const AdminCheckIn = lazy(() => import('./admin/pages/CheckIn'))
const AdminSessions = lazy(() => import('./admin/pages/Sessions'))

function FullPageLoader() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <LogoMark className="h-12 w-12 animate-pulse" />
    </div>
  )
}

export default function App() {
  return (
    <Suspense fallback={<FullPageLoader />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/admin/login" element={<Navigate to="/login?mode=admin" replace />} />

        <Route
          path="/app"
          element={
            <ProtectedRoute role="USER">
              <PortalLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Home />} />
          <Route path="stations" element={<FindStations />} />
          <Route path="stations/:id" element={<StationDetail />} />
          <Route path="book/:stationId" element={<Book />} />
          <Route path="pay/:bookingId" element={<Pay />} />
          <Route path="bookings" element={<MyBookings />} />
          <Route path="bookings/:id" element={<BookingDetail />} />
          <Route path="bookings/:id/confirmed" element={<Confirmed />} />
          <Route path="bookings/:id/session" element={<SessionPage />} />
          <Route path="wallet" element={<WalletPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="payments" element={<MyPayments />} />
          <Route path="support" element={<Support />} />
          <Route path="profile" element={<Profile />} />
          <Route path="*" element={<Navigate to="/app" replace />} />
        </Route>

        <Route
          path="/admin"
          element={
            <ProtectedRoute role="ADMIN">
              <AdminLayout />
            </ProtectedRoute>
          }
        >
          <Route index element={<Navigate to="dashboard" replace />} />
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="stations" element={<Stations />} />
          <Route path="stations/:stationId" element={<Stations />} />
          <Route path="bookings" element={<Bookings />} />
          <Route path="users" element={<Users />} />
          <Route path="payments" element={<Payments />} />
          <Route path="complaints" element={<Complaints />} />
          <Route path="feedback" element={<FeedbackPage />} />
          <Route path="reports" element={<Reports />} />
          <Route path="checkin" element={<AdminCheckIn />} />
          <Route path="sessions" element={<AdminSessions />} />
          <Route path="*" element={<Navigate to="dashboard" replace />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../lib/contexts'

/**
 * Guards a route by role. Logged-out visitors go to the matching login mode;
 * a logged-in account with the wrong role is sent to its own home.
 */
export default function ProtectedRoute({ role = 'ADMIN', children }) {
  const { isAuthenticated, user, homePath } = useAuth()
  const location = useLocation()
  if (!isAuthenticated) {
    const mode = role === 'ADMIN' ? 'admin' : 'user'
    return <Navigate to={`/login?mode=${mode}`} replace state={{ from: location.pathname + location.search }} />
  }
  if (user.role !== role) return <Navigate to={homePath} replace />
  return children
}

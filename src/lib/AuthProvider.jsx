import { useCallback, useMemo, useState } from 'react'
import { AuthContext, RoleMismatchError } from './contexts'
import { authApi, TOKEN_KEY, USER_KEY } from './api'

function readStoredUser() {
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

/** One session at a time (user or admin). Route guards check the role. */
export default function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY))
  const [user, setUser] = useState(readStoredUser)

  const persist = useCallback((t, u) => {
    localStorage.setItem(TOKEN_KEY, t)
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setToken(t)
    setUser(u)
  }, [])

  /**
   * Log in. If `requireRole` is given and the account has another role,
   * nothing is stored and a RoleMismatchError is thrown.
   */
  const login = useCallback(
    async (email, password, requireRole) => {
      const res = await authApi.login(email, password)
      if (!res?.token || !res?.user) throw new Error('Unexpected response from the server.')
      if (requireRole && res.user.role !== requireRole) throw new RoleMismatchError(requireRole, res.user.role)
      persist(res.token, res.user)
      return res.user
    },
    [persist],
  )

  const register = useCallback(
    async (body) => {
      const res = await authApi.register(body)
      persist(res.token, res.user)
      return res.user
    },
    [persist],
  )

  const updateUser = useCallback((u) => {
    if (!u) return
    localStorage.setItem(USER_KEY, JSON.stringify(u))
    setUser(u)
  }, [])

  const logout = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
    setToken(null)
    setUser(null)
  }, [])

  const value = useMemo(() => {
    const authed = Boolean(token && user)
    return {
      token,
      user,
      isAuthenticated: authed,
      isAdmin: authed && user.role === 'ADMIN',
      isUser: authed && user.role === 'USER',
      homePath: !authed ? '/login' : user.role === 'ADMIN' ? '/admin/dashboard' : '/app',
      login,
      register,
      updateUser,
      logout,
    }
  }, [token, user, login, register, updateUser, logout])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

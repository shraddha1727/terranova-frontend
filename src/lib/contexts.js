import { createContext, useContext } from 'react'

export const AuthContext = createContext(null)
export const ToastContext = createContext(null)

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>')
  return ctx
}

export function useToast() {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>')
  return ctx
}

export class RoleMismatchError extends Error {
  constructor(required, actual) {
    super(
      required === 'ADMIN'
        ? 'This account does not have admin access. Switch to User login, or sign in with an administrator account.'
        : 'This is an administrator account. Switch to Admin login to open the admin console.',
    )
    this.name = 'RoleMismatchError'
    this.required = required
    this.actual = actual
  }
}

import axios from 'axios'

export const API_URL = (import.meta.env.VITE_API_URL || 'http://localhost:8080/api').replace(/\/+$/, '')
export const TOKEN_KEY = 'tn_token'
export const USER_KEY = 'tn_user'

export const api = axios.create({
  baseURL: API_URL,
  timeout: 12000,
  headers: { 'Content-Type': 'application/json' },
})

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY)
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Endpoints whose 401/400 must never end the session (bad credentials, wrong current password).
const NO_LOGOUT = ['/auth/login', '/auth/register', '/auth/change-password']

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error?.response?.status
    const url = error?.config?.url || ''
    if (status === 401 && !NO_LOGOUT.some((u) => url.includes(u))) {
      const hadToken = Boolean(localStorage.getItem(TOKEN_KEY))
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      const path = window.location.pathname
      // Expired / invalid token inside a protected area → back to the matching login mode
      if (hadToken && (path.startsWith('/admin') || path.startsWith('/app'))) {
        const mode = path.startsWith('/admin') ? 'admin' : 'user'
        window.location.assign(`/login?mode=${mode}&expired=1`)
      }
    }
    return Promise.reject(error)
  },
)

/** Human readable message from an API error (contract error format). */
export function errorMessage(error, fallback = 'Something went wrong') {
  if (!error) return fallback
  if (error.code === 'ECONNABORTED') return 'The server took too long to respond.'
  if (!error.response) return 'Cannot reach the TERRANOVA API. Is the backend running?'
  const data = error.response.data
  if (data?.details && typeof data.details === 'object') {
    const first = Object.entries(data.details)[0]
    if (first) return `${data.message || 'Validation failed'}: ${first[0]} ${first[1]}`
  }
  return data?.message || data?.error || fallback
}

/** Strip empty values from a query object. */
const clean = (params = {}) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== '' && v !== null && v !== undefined))

const data = (p) => p.then((r) => r.data)

// ---------- Auth ----------
export const authApi = {
  login: (email, password) => data(api.post('/auth/login', { email, password })),
  register: (body) => data(api.post('/auth/register', body)),
  me: () => data(api.get('/auth/me')),
  updateMe: (body) => data(api.put('/auth/me', body)),
  changePassword: (currentPassword, newPassword) => data(api.put('/auth/change-password', { currentPassword, newPassword })),
}

// ---------- Public ----------
export const publicApi = {
  stats: () => data(api.get('/public/stats')),
  stations: (params) => data(api.get('/stations', { params: clean(params) })),
  station: (id) => data(api.get(`/stations/${id}`)),
  points: (id) => data(api.get(`/stations/${id}/points`)),
  feedback: (id) => data(api.get(`/stations/${id}/feedback`)),
  availability: (pointId, date) => data(api.get(`/points/${pointId}/availability`, { params: { date } })),
}

// ---------- User (role USER) ----------
export const userApi = {
  createBooking: (body) => data(api.post('/bookings', body)),
  myBookings: (type = 'all') => data(api.get('/bookings/my', { params: { type } })),
  booking: (id) => data(api.get(`/bookings/${id}`)),
  cancelBooking: (id) => data(api.put(`/bookings/${id}/cancel`)),
  pay: (body) => data(api.post('/payments/mock', body)),
  myPayments: () => data(api.get('/payments/my')),
  addFeedback: (body) => data(api.post('/feedback', body)),
  addComplaint: (body) => data(api.post('/complaints', body)),
  myComplaints: () => data(api.get('/complaints/my')),

  // v2: payments
  paymentConfig: () => data(api.get('/payments/config')),
  razorpayOrder: (bookingId) => data(api.post('/payments/razorpay/order', { bookingId })),
  razorpayVerify: (body) => data(api.post('/payments/razorpay/verify', body)),
  payWithWallet: (bookingId) => data(api.post('/payments/wallet', { bookingId })),

  // v2: check-in + charging session
  checkIn: (id, code) => data(api.post(`/bookings/${id}/checkin`, { code })),
  startSession: (id, body = {}) => data(api.post(`/bookings/${id}/session/start`, body)),
  session: (id) => data(api.get(`/bookings/${id}/session`)),
  stopSession: (id) => data(api.post(`/bookings/${id}/session/stop`)),
}

// ---------- Wallet (v2) ----------
export const walletApi = {
  get: () => data(api.get('/wallet')),
  topupOrder: (amount) => data(api.post('/wallet/topup/order', { amount })),
  topupVerify: (body) => data(api.post('/wallet/topup/verify', body)),
  topupMock: (amount) => data(api.post('/wallet/topup/mock', { amount })),
}

// ---------- Notifications (v2) ----------
export const notificationApi = {
  list: () => data(api.get('/notifications')),
  unreadCount: () => data(api.get('/notifications/unread-count')),
  markRead: (id) => data(api.patch(`/notifications/${id}/read`)),
  markAllRead: () => data(api.patch('/notifications/read-all')),
}

/**
 * Download a booking's PDF invoice (owner or admin) with the Bearer header and save it.
 * Error bodies arrive as Blobs, so they are parsed back into JSON for errorMessage().
 */
export async function downloadInvoice(bookingId) {
  try {
    const res = await api.get(`/bookings/${bookingId}/invoice`, { responseType: 'blob', timeout: 30000 })
    const cd = res.headers?.['content-disposition'] || ''
    const match = /filename\*?=(?:UTF-8'')?"?([^";]+)"?/i.exec(cd)
    const filename = match ? decodeURIComponent(match[1]) : `TNV-INV-${String(bookingId).slice(-8).toUpperCase()}.pdf`
    const url = URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }))
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 2000)
    return filename
  } catch (err) {
    const blob = err?.response?.data
    if (blob instanceof Blob) {
      try {
        err.response.data = JSON.parse(await blob.text())
      } catch {
        /* not JSON */
      }
    }
    throw err
  }
}

// ---------- Admin ----------
export const adminApi = {
  dashboard: () => data(api.get('/admin/dashboard')),

  stations: () => data(api.get('/admin/stations')),
  createStation: (body) => data(api.post('/admin/stations', body)),
  updateStation: (id, body) => data(api.put(`/admin/stations/${id}`, body)),
  setStationStatus: (id, status) => data(api.patch(`/admin/stations/${id}/status`, { status })),
  deleteStation: (id) => data(api.delete(`/admin/stations/${id}`)),

  points: (stationId) => data(api.get(`/stations/${stationId}/points`)),
  createPoint: (stationId, body) => data(api.post(`/admin/stations/${stationId}/points`, body)),
  updatePoint: (pointId, body) => data(api.put(`/admin/points/${pointId}`, body)),
  setPointStatus: (pointId, status) => data(api.patch(`/admin/points/${pointId}/status`, { status })),
  deletePoint: (pointId) => data(api.delete(`/admin/points/${pointId}`)),

  users: (params) => data(api.get('/admin/users', { params: clean(params) })),
  setUserActive: (id, active) => data(api.patch(`/admin/users/${id}/status`, { active })),

  bookings: (params) => data(api.get('/admin/bookings', { params: clean(params) })),
  setBookingStatus: (id, status) => data(api.patch(`/admin/bookings/${id}/status`, { status })),

  payments: (params) => data(api.get('/admin/payments', { params: clean(params) })),

  complaints: (params) => data(api.get('/admin/complaints', { params: clean(params) })),
  updateComplaint: (id, body) => data(api.patch(`/admin/complaints/${id}`, body)),

  feedback: () => data(api.get('/admin/feedback')),

  checkIn: (code) => data(api.post('/admin/bookings/checkin', { code })),
  activeSessions: () => data(api.get('/admin/sessions/active')),
  booking: (id) => data(api.get(`/bookings/${id}`)),

  revenue: (params) => data(api.get('/admin/reports/revenue', { params: clean(params) })),
  utilization: () => data(api.get('/admin/reports/utilization')),
}

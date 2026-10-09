/** Business rules from the API contract, mirrored client-side for UI hints. */
export const PAY_WINDOW_MS = 15 * 60 * 1000
export const CANCEL_CUTOFF_MS = 30 * 60 * 1000
export const CHECKIN_EARLY_MS = 15 * 60 * 1000

/** Statuses that still occupy the charger in the future/present. */
export const ACTIVE_STATUSES = ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'CHARGING']

export const payDeadline = (b) => new Date(b.createdAt).getTime() + PAY_WINDOW_MS
export const isPayable = (b, now) => b?.status === 'PENDING_PAYMENT' && payDeadline(b) > now
export const canCancel = (b, now) =>
  ['PENDING_PAYMENT', 'CONFIRMED'].includes(b?.status) && new Date(b.startTime).getTime() - now > CANCEL_CUTOFF_MS

/** Invoice exists once a payment succeeded (or was refunded). */
export const hasInvoice = (b) => ['SUCCESS', 'REFUNDED'].includes(b?.paymentStatus)

/** Check-in window [start − 15 min, end). state: early | open | closed */
export function checkInWindow(b, now) {
  const opensAt = new Date(b.startTime).getTime() - CHECKIN_EARLY_MS
  const closesAt = new Date(b.endTime).getTime()
  const state = now < opensAt ? 'early' : now < closesAt ? 'open' : 'closed'
  return { opensAt, closesAt, state }
}

/** Status/paymentStatus pairs that represent money actually taken. */
export const isPaid = (b) => b?.paymentStatus === 'SUCCESS'

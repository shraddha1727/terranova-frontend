export const STATION_STATUSES = ['ACTIVE', 'INACTIVE', 'MAINTENANCE']
export const POINT_STATUSES = ['AVAILABLE', 'OCCUPIED', 'OUT_OF_SERVICE']
export const CONNECTOR_TYPES = ['CCS2', 'CHADEMO', 'TYPE2', 'GBT', 'BHARAT_AC', 'BHARAT_DC']
export const BOOKING_STATUSES = ['PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'CHARGING', 'COMPLETED', 'CANCELLED']
export const PAYMENT_STATUSES = ['SUCCESS', 'FAILED', 'REFUNDED']
export const COMPLAINT_STATUSES = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']
export const ROLES = ['USER', 'ADMIN']

export const CONNECTOR_LABELS = {
  CCS2: 'CCS2',
  CHADEMO: 'CHAdeMO',
  TYPE2: 'Type 2',
  GBT: 'GB/T',
  BHARAT_AC: 'Bharat AC-001',
  BHARAT_DC: 'Bharat DC-001',
}

/** Chart colors for booking statuses. Validated (CVD + normal-vision) in this adjacent order. */
export const BOOKING_STATUS_ORDER = ['COMPLETED', 'PENDING_PAYMENT', 'CONFIRMED', 'CHECKED_IN', 'CHARGING', 'CANCELLED']
export const BOOKING_STATUS_COLORS = {
  COMPLETED: '#2F8F6B',
  PENDING_PAYMENT: '#D08A1E',
  CONFIRMED: '#4C6FD8',
  CHECKED_IN: '#0E9AA7',
  CHARGING: '#9A5BC9',
  CANCELLED: '#C8423B',
}

export const PAYMENT_METHODS = ['UPI', 'CARD', 'WALLET', 'RAZORPAY']
export const PAYMENT_METHOD_LABELS = { UPI: 'UPI', CARD: 'Card', WALLET: 'Terranova Wallet', RAZORPAY: 'Razorpay' }

export const SUGGESTED_AMENITIES = [
  'Cafe',
  'Restroom',
  'WiFi',
  'Parking',
  'Lounge',
  'Food Court',
  'ATM',
  'CCTV',
  'Covered Parking',
  '24x7 Security',
]

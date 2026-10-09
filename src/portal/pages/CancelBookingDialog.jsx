import { useState } from 'react'
import { userApi } from '../../lib/api'
import { formatDateTime, formatINR } from '../../lib/format'
import { ConfirmDialog } from '../../components/ui/Modal'

/** Confirm + call PUT /bookings/{id}/cancel. Server refusals bubble to onError. */
export default function CancelBookingDialog({ booking, onClose, onDone, onError }) {
  const [busy, setBusy] = useState(false)
  const paid = booking?.paymentStatus === 'SUCCESS'

  const confirm = async () => {
    setBusy(true)
    try {
      const updated = await userApi.cancelBooking(booking.id)
      onDone(updated || { ...booking, status: 'CANCELLED' })
    } catch (err) {
      onError(err)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      open={Boolean(booking)}
      onClose={onClose}
      onConfirm={confirm}
      loading={busy}
      title="Cancel this booking?"
      confirmLabel="Yes, cancel booking"
      message={
        booking && (
          <>
            Your slot at <strong>{booking.stationName}</strong> on <strong>{formatDateTime(booking.startTime)}</strong> will be released.
            {paid ? (
              <>
                {' '}
                You paid <strong>{formatINR(booking.amount)}</strong> — it will be <strong>refunded in full</strong> to your original payment method.
              </>
            ) : (
              ' No payment has been taken for this booking.'
            )}
          </>
        )
      }
    />
  )
}

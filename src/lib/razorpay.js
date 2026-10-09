const SRC = 'https://checkout.razorpay.com/v1/checkout.js'
let loading = null

/** Load Razorpay Checkout once, on demand. Resolves to window.Razorpay. */
export function loadRazorpay() {
  if (window.Razorpay) return Promise.resolve(window.Razorpay)
  if (loading) return loading
  loading = new Promise((resolve, reject) => {
    const s = document.createElement('script')
    s.src = SRC
    s.async = true
    s.onload = () => (window.Razorpay ? resolve(window.Razorpay) : reject(new Error('Razorpay failed to initialise')))
    s.onerror = () => {
      loading = null
      s.remove()
      reject(new Error('Could not load Razorpay Checkout. Check your connection or use another payment option.'))
    }
    document.body.appendChild(s)
  })
  return loading
}

export class CheckoutDismissed extends Error {
  constructor() {
    super('Payment window closed before completing payment.')
    this.name = 'CheckoutDismissed'
  }
}

/**
 * Open Razorpay Checkout for an order from the backend
 * ({orderId, amount (paise), currency, keyId, name, description, prefill}).
 * Resolves with {razorpayOrderId, razorpayPaymentId, razorpaySignature};
 * rejects with CheckoutDismissed or an Error carrying the gateway's failure reason.
 */
export async function openRazorpayCheckout(order, { description } = {}) {
  const Razorpay = await loadRazorpay()
  return new Promise((resolve, reject) => {
    let settled = false
    const rzp = new Razorpay({
      key: order.keyId,
      order_id: order.orderId,
      amount: order.amount,
      currency: order.currency || 'INR',
      name: order.name || 'Terranova',
      description: description || order.description || 'EV charging',
      prefill: {
        name: order.prefill?.name || '',
        email: order.prefill?.email || '',
        contact: order.prefill?.contact || '',
      },
      theme: { color: '#1E5B4F' },
      handler: (resp) => {
        settled = true
        resolve({
          razorpayOrderId: resp.razorpay_order_id,
          razorpayPaymentId: resp.razorpay_payment_id,
          razorpaySignature: resp.razorpay_signature,
        })
      },
      modal: {
        ondismiss: () => {
          if (!settled) reject(new CheckoutDismissed())
        },
      },
    })
    rzp.on('payment.failed', (resp) => {
      settled = true
      const e = new Error(resp?.error?.description || 'Payment failed at the gateway.')
      e.gatewayReason = resp?.error?.reason
      try {
        rzp.close()
      } catch {
        /* ignore */
      }
      reject(e)
    })
    rzp.open()
  })
}

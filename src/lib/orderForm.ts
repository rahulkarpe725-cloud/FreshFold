import type { LaundryOrder } from '../types'

export function parsePaymentMethod(value: FormDataEntryValue | null): LaundryOrder['paymentMethod'] {
  if (value === 'Cash' || value === 'Card' || value === 'UPI' || value === 'Online') return value
  throw new Error('Unsupported payment method')
}

export function parseFulfillmentMethod(value: FormDataEntryValue | null): LaundryOrder['fulfillmentMethod'] {
  if (value === 'Pickup & delivery' || value === 'Store drop-off') return value
  throw new Error('Unsupported fulfillment method')
}

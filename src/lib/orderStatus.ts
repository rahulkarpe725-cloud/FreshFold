import type { LaundryOrder } from '../types'

export function isOrderOverdue(order: LaundryOrder) {
  return order.status !== 'Completed' &&
    (order.status === 'Overdue' || new Date(order.dueAt).getTime() < Date.now())
}

import type { Branch, LaundryOrder, OrderStatus } from '../types'

export const orderStatuses: OrderStatus[] = [
  'Received',
  'In progress',
  'Ready',
  'Completed',
  'Overdue',
]

export function getAverageTurnaroundHours(orders: LaundryOrder[]) {
  const completed = orders.filter((order) => order.completedAt)
  if (completed.length === 0) return 0

  const totalHours = completed.reduce((total, order) => {
    const received = new Date(order.receivedAt).getTime()
    const finished = new Date(order.completedAt!).getTime()
    return total + Math.max(0, finished - received) / (1000 * 60 * 60)
  }, 0)

  return totalHours / completed.length
}

export function getBranchPerformance(
  branches: Branch[],
  orders: LaundryOrder[],
) {
  return branches.map((branch) => {
    const branchOrders = orders.filter((order) => order.branchId === branch.id)
    const completed = branchOrders.filter((order) => order.completedAt)
    const turnaround = getAverageTurnaroundHours(completed)
    const overdue = branchOrders.filter((order) => order.status === 'Overdue')

    return {
      ...branch,
      orderCount: branchOrders.length,
      turnaround,
      overdue: overdue.length,
      completionRate:
        branchOrders.length === 0
          ? 0
          : Math.round((completed.length / branchOrders.length) * 100),
    }
  })
}

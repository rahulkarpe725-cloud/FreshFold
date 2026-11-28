export type OrderStatus =
  | 'Received'
  | 'In progress'
  | 'Ready'
  | 'Completed'
  | 'Overdue'

export type PaymentMethod = 'Cash' | 'Card' | 'UPI' | 'Online'
export type FulfillmentMethod = 'Pickup & delivery' | 'Store drop-off'

export interface Branch {
  id: string
  name: string
  location: string
}

export interface ServiceCatalogItem {
  id: string
  name: string
  localName?: string
  imageUrl?: string
  displayOrder: number
  pricePerItem: number
  isActive: boolean
}

export interface Customer {
  id: string
  name: string
  localName?: string
  phone: string
  email: string
  orders: number
  lifetimeValue: number
}

export interface LaundryOrder {
  id: string
  orderNumber?: string
  customerId: string
  customerName: string
  customerLocalName?: string
  phone: string
  service: string
  items: number
  serviceLines?: OrderServiceLine[]
  total: number
  paid: number
  paymentMethod: PaymentMethod
  fulfillmentMethod: FulfillmentMethod
  weightKg?: number
  deliveryAddress?: string
  status: OrderStatus
  receivedAt: string
  dueAt: string
  completedAt?: string
  branchId: string
  branchName?: string
}

export interface OrderServiceLine {
  serviceId: string
  serviceName: string
  items: number
  unitPrice: number
  lineTotal: number
}

export interface OrderPayment {
  id: string
  amount: number
  paymentMethod: PaymentMethod
  paidAt: string
  reference?: string
}

export interface CustomerDetails {
  customer: Customer
  orders: LaundryOrder[]
  pendingServiceOrders: number
  pendingPaymentOrders: number
  outstandingBalance: number
  pendingGarmentsByService: { service: string; items: number }[]
}

import type {
  Branch,
  Customer,
  CustomerDetails,
  LaundryOrder,
  OrderPayment,
  OrderServiceLine,
  OrderStatus,
  PaymentMethod,
  ServiceCatalogItem,
} from '../types'

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:5260')
  .replace(/\/+$/, '')

function resolveApiUrl(path: string): string {
  return path.startsWith('http://') || path.startsWith('https://')
    ? path
    : `${API_BASE_URL}${path}`
}

interface ApiOrder {
  id: string
  orderNumber: string
  customerId: string
  customerName: string
  customerLocalName: string | null
  phone: string
  service: string
  items: number
  serviceLines?: OrderServiceLine[]
  total: number
  paid: number
  paymentMethod: PaymentMethod
  fulfillmentMethod: LaundryOrder['fulfillmentMethod']
  deliveryAddress: string | null
  status: OrderStatus
  receivedAt: string
  dueAt: string
  completedAt: string | null
  branchId: string
  branchName: string
}

interface ApiCustomer {
  id: string
  name: string
  localName: string | null
  phone: string
  email: string | null
  orderCount: number
  lifetimeValue: number
}

interface ApiCustomerDetails extends ApiCustomer {
  pendingServiceOrders: number
  pendingPaymentOrders: number
  outstandingBalance: number
  pendingGarmentsByService: { service: string; items: number }[]
  orders: ApiOrder[]
}

interface ApiOrderList {
  items: ApiOrder[]
  totalCount: number
  page: number
  pageSize: number
}

interface ApiPayment {
  id: string
  orderId: string
  amount: number
  paymentMethod: PaymentMethod
  reference: string | null
  paidAt: string
}

interface ApiService {
  id: string
  name: string
  localName: string | null
  imageUrl: string | null
  displayOrder: number
  pricePerItem: number
  isActive: boolean
}

interface ApiCustomerPayment {
  totalAmount: number
  allocations: { order: ApiOrder; payment: ApiPayment }[]
}

export interface CustomerPaymentAllocation {
  orderId: string
  amount: number
}

export interface OrderSearch {
  branchId: string
  status: string
  search: string
  page: number
  pageSize: number
}

export interface CreateOrder {
  customerId?: string
  customerName?: string
  customerLocalName?: string
  phone?: string
  branchId: string
  serviceLines: { serviceId: string; items: number }[]
  paid: number
  paymentMethod: PaymentMethod
  fulfillmentMethod: LaundryOrder['fulfillmentMethod']
  deliveryAddress?: string
  neededBy: string
}

export interface UpdateOrder {
  serviceLines: { serviceId: string; items: number }[]
  neededBy: string
  fulfillmentMethod: LaundryOrder['fulfillmentMethod']
  deliveryAddress?: string
}

export interface CreateService {
  name: string
  localName?: string
  pricePerItem: number
  image?: File
}

export interface UpdateService {
  localName?: string
  pricePerItem: number
  isActive: boolean
  image?: File
}

interface ApiProblemDetails {
  title?: string
  detail?: string
  errors?: Record<string, string[]>
  message?: string
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      ...(init?.body && !(init.body instanceof FormData) ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  })

  if (!response.ok) {
    const responseText = await response.text()
    let problem: ApiProblemDetails | undefined
    try {
      problem = responseText ? JSON.parse(responseText) as ApiProblemDetails : undefined
    } catch {
      problem = undefined
    }

    const validationMessages = problem?.errors
      ? Object.values(problem.errors).flat().join(' ')
      : ''
    const message = validationMessages || problem?.detail || problem?.message ||
      problem?.title || responseText || `Request failed with status ${response.status}.`
    throw new Error(message)
  }

  if (response.status === 204) {
    return undefined as T
  }

  return response.json() as Promise<T>
}

function mapOrder(order: ApiOrder): LaundryOrder {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    customerId: order.customerId,
    customerName: order.customerName,
    ...(order.customerLocalName ? { customerLocalName: order.customerLocalName } : {}),
    phone: order.phone,
    service: order.service,
    items: order.items,
    serviceLines: order.serviceLines ?? [{
      serviceId: order.service,
      serviceName: order.service,
      items: order.items,
      unitPrice: order.items > 0 ? order.total / order.items : order.total,
      lineTotal: order.total,
    }],
    total: order.total,
    paid: order.paid,
    paymentMethod: order.paymentMethod,
    fulfillmentMethod: order.fulfillmentMethod,
    ...(order.deliveryAddress ? { deliveryAddress: order.deliveryAddress } : {}),
    status: order.status,
    receivedAt: order.receivedAt,
    dueAt: order.dueAt,
    ...(order.completedAt ? { completedAt: order.completedAt } : {}),
    branchId: order.branchId,
    branchName: order.branchName,
  }
}

function mapCustomer(customer: ApiCustomer): Customer {
  return {
    id: customer.id,
    name: customer.name,
    ...(customer.localName ? { localName: customer.localName } : {}),
    phone: customer.phone,
    email: customer.email ?? '',
    orders: customer.orderCount,
    lifetimeValue: customer.lifetimeValue,
  }
}

function mapPayment(payment: ApiPayment): OrderPayment {
  return {
    id: payment.id,
    amount: payment.amount,
    paymentMethod: payment.paymentMethod,
    paidAt: payment.paidAt,
    ...(payment.reference ? { reference: payment.reference } : {}),
  }
}

function mapService(service: ApiService): ServiceCatalogItem {
  return {
    id: service.id,
    name: service.name,
    ...(service.localName ? { localName: service.localName } : {}),
    ...(service.imageUrl ? { imageUrl: resolveApiUrl(service.imageUrl) } : {}),
    displayOrder: service.displayOrder,
    pricePerItem: service.pricePerItem,
    isActive: service.isActive,
  }
}

export async function getBranches(signal?: AbortSignal): Promise<Branch[]> {
  return request<Branch[]>('/api/branches', { signal })
}

export async function getServices(includeInactive = false): Promise<ServiceCatalogItem[]> {
  const query = includeInactive ? '?includeInactive=true' : ''
  const services = await request<ApiService[]>(`/api/services${query}`)
  return services.map(mapService)
}

export async function createService(service: CreateService): Promise<ServiceCatalogItem> {
  const form = new FormData()
  form.set('name', service.name)
  if (service.localName) form.set('localName', service.localName)
  form.set('pricePerItem', String(service.pricePerItem))
  if (service.image) form.set('image', service.image)
  const created = await request<ApiService>('/api/services', {
    method: 'POST',
    body: form,
  })
  return mapService(created)
}

export async function updateService(
  serviceId: string,
  service: UpdateService,
): Promise<ServiceCatalogItem> {
  const form = new FormData()
  if (service.localName) form.set('localName', service.localName)
  form.set('pricePerItem', String(service.pricePerItem))
  form.set('isActive', String(service.isActive))
  if (service.image) form.set('image', service.image)
  const updated = await request<ApiService>(`/api/services/${encodeURIComponent(serviceId)}`, {
    method: 'PUT',
    body: form,
  })
  return mapService(updated)
}

export async function reorderServices(serviceIds: string[]): Promise<ServiceCatalogItem[]> {
  const reordered = await request<ApiService[]>('/api/services/order', {
    method: 'PUT',
    body: JSON.stringify({ serviceIds }),
  })
  return reordered.map(mapService)
}


export async function getCustomers(signal?: AbortSignal): Promise<Customer[]> {
  const customers = await request<ApiCustomer[]>('/api/customers', { signal })
  return customers.map(mapCustomer)
}

export async function getOrders(
  filters: OrderSearch,
  signal?: AbortSignal,
): Promise<{ orders: LaundryOrder[]; totalCount: number; page: number; pageSize: number }> {
  const query = new URLSearchParams({
    page: String(filters.page),
    pageSize: String(filters.pageSize),
  })
  if (filters.branchId !== 'all') query.set('branchId', filters.branchId)
  if (filters.status !== 'All status') query.set('status', filters.status)
  if (filters.search.trim()) query.set('search', filters.search.trim())

  const result = await request<ApiOrderList>(`/api/orders?${query}`, { signal })
  return {
    orders: result.items.map(mapOrder),
    totalCount: result.totalCount,
    page: result.page,
    pageSize: result.pageSize,
  }
}

export async function getOrder(orderId: string): Promise<LaundryOrder> {
  const order = await request<ApiOrder>(`/api/orders/${encodeURIComponent(orderId)}`)
  return mapOrder(order)
}

export async function getOrderPayments(orderId: string): Promise<OrderPayment[]> {
  const payments = await request<ApiPayment[]>(
    `/api/orders/${encodeURIComponent(orderId)}/payments`,
  )
  return payments.map(mapPayment)
}

export async function getCustomerDetails(customerId: string): Promise<CustomerDetails> {
  const result = await request<ApiCustomerDetails>(
    `/api/customers/${encodeURIComponent(customerId)}`,
  )
  return {
    customer: mapCustomer(result),
    orders: result.orders.map(mapOrder),
    pendingServiceOrders: result.pendingServiceOrders,
    pendingPaymentOrders: result.pendingPaymentOrders,
    outstandingBalance: result.outstandingBalance,
    pendingGarmentsByService: result.pendingGarmentsByService,
  }
}

export async function createOrder(order: CreateOrder): Promise<LaundryOrder> {
  const result = await request<ApiOrder>('/api/orders', {
    method: 'POST',
    body: JSON.stringify(order),
  })
  return mapOrder(result)
}

export async function updateOrder(orderId: string, order: UpdateOrder): Promise<LaundryOrder> {
  const result = await request<ApiOrder>(`/api/orders/${encodeURIComponent(orderId)}`, {
    method: 'PUT',
    body: JSON.stringify(order),
  })
  return mapOrder(result)
}

export async function updateOrderStatus(
  orderId: string,
  status: OrderStatus,
): Promise<LaundryOrder> {
  const result = await request<ApiOrder>(`/api/orders/${encodeURIComponent(orderId)}/status`, {
    method: 'PATCH',
    body: JSON.stringify({ status }),
  })
  return mapOrder(result)
}

export async function recordOrderPayment(
  orderId: string,
  amount: number,
  paymentMethod: PaymentMethod,
): Promise<{ order: LaundryOrder; payment: OrderPayment }> {
  const result = await request<{ order: ApiOrder; payment: ApiPayment }>(
    `/api/orders/${encodeURIComponent(orderId)}/payments`,
    {
      method: 'POST',
      body: JSON.stringify({ amount, paymentMethod }),
    },
  )
  return {
    order: mapOrder(result.order),
    payment: mapPayment(result.payment),
  }
}

export async function recordCustomerPayment(
  customerId: string,
  allocations: CustomerPaymentAllocation[],
  paymentMethod: PaymentMethod,
): Promise<{ totalAmount: number; allocations: { order: LaundryOrder; payment: OrderPayment }[] }> {
  const result = await request<ApiCustomerPayment>(
    `/api/customers/${encodeURIComponent(customerId)}/payments`,
    {
      method: 'POST',
      body: JSON.stringify({ allocations, paymentMethod }),
    },
  )
  return {
    totalAmount: result.totalAmount,
    allocations: result.allocations.map(({ order, payment }) => ({
      order: mapOrder(order),
      payment: mapPayment(payment),
    })),
  }
}

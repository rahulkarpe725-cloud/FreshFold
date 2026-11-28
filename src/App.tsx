import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Alert, Box, Button, CircularProgress, Stack, Typography } from '@mui/material'
import {
  type CustomerPaymentAllocation,
  createOrder as createOrderRequest,
  getBranches,
  getCustomerDetails,
  getCustomers,
  getOrder,
  getOrderPayments,
  getOrders,
  getServices,
  recordCustomerPayment as recordCustomerPaymentRequest,
  recordOrderPayment as recordOrderPaymentRequest,
  updateOrder as updateOrderRequest,
  updateOrderStatus as updateOrderStatusRequest,
} from './api/laundryApi'
import { CustomerDetailModal } from './components/customers/CustomerDetailModal'
import { PageHeading } from './components/layout/PageHeading'
import { TopBar } from './components/layout/TopBar'
import { WorkspaceSidebar } from './components/layout/WorkspaceSidebar'
import { NewOrderModal } from './components/orders/NewOrderModal'
import { OrderDetailModal } from './components/orders/OrderDetailModal'
import { OrdersPage } from './pages/OrdersPage'
import { ServicesAdminPage } from './pages/ServicesAdminPage'
import { LanguageProvider } from './i18n'
import { useLanguage } from './languageContext'
import { parseFulfillmentMethod, parsePaymentMethod } from './lib/orderForm'
import type {
  Branch,
  Customer,
  CustomerDetails,
  LaundryOrder,
  OrderPayment,
  OrderStatus,
  ServiceCatalogItem,
} from './types'
import type { WorkspacePage } from './components/layout/WorkspaceSidebar'
import './App.css'

const pageSize = 20
const appStartedAt = new Date()

export default function App() {
  return (
    <LanguageProvider>
      <AppContent />
    </LanguageProvider>
  )
}

function AppContent() {
  const { language, setLanguage, t } = useLanguage()
  const [branches, setBranches] = useState<Branch[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [orders, setOrders] = useState<LaundryOrder[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [pageNumber, setPageNumber] = useState(1)
  const [page, setPage] = useState<WorkspacePage>('Orders')
  const [selectedBranch, setSelectedBranch] = useState('all')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All status')
  const [loadingReferenceData, setLoadingReferenceData] = useState(true)
  const [services, setServices] = useState<ServiceCatalogItem[]>([])
  const [servicesLoading, setServicesLoading] = useState(true)
  const [servicesError, setServicesError] = useState('')
  const [isLoadingOrders, setIsLoadingOrders] = useState(true)
  const [newOrderOpen, setNewOrderOpen] = useState(false)
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false)
  const [isSavingOrder, setIsSavingOrder] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)
  const [selectedOrder, setSelectedOrder] = useState<LaundryOrder | null>(null)
  const [selectedOrderPayments, setSelectedOrderPayments] = useState<OrderPayment[]>([])
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null)
  const [customerDetails, setCustomerDetails] = useState<CustomerDetails | null>(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const refreshOrders = useCallback(async (
    targetPage = pageNumber,
    targetStatus = statusFilter,
    targetSearch = search,
    targetBranch = selectedBranch,
  ) => {
    setIsLoadingOrders(true)
    try {
      const result = await getOrders({
        branchId: targetBranch,
        status: targetStatus,
        search: targetSearch,
        page: targetPage,
        pageSize,
      })
      setOrders(result.orders)
      setTotalCount(result.totalCount)
      setErrorMessage('')
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') return
      setErrorMessage(error instanceof Error ? error.message : t('Unable to load orders.'))
    } finally {
      setIsLoadingOrders(false)
    }
  }, [pageNumber, statusFilter, search, selectedBranch, t])

  const refreshServices = useCallback(async () => {
    setServicesError('')
    try {
      setServices(await getServices(true))
      setServicesError('')
    } catch (error) {
      setServicesError(error instanceof Error ? error.message : t('Unable to load services.'))
    } finally {
      setServicesLoading(false)
    }
  }, [t])

  useEffect(() => {
    let active = true
    Promise.all([getBranches(), getCustomers()])
      .then(([loadedBranches, loadedCustomers]) => {
        if (!active) return
        setBranches(loadedBranches)
        setCustomers(loadedCustomers)
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : t('Unable to load reference data.'))
        }
      })
      .finally(() => {
        if (active) setLoadingReferenceData(false)
      })

    return () => {
      active = false
    }
  }, [t])

  useEffect(() => {
    let active = true
    getServices(true)
      .then(loadedServices => {
        if (active) {
          setServices(loadedServices)
          setServicesError('')
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setServicesError(error instanceof Error ? error.message : t('Unable to load services.'))
        }
      })
      .finally(() => {
        if (active) setServicesLoading(false)
      })

    return () => {
      active = false
    }
  }, [t])

  useEffect(() => {
    if (page !== 'Orders') return
    const controller = new AbortController()
    const timer = window.setTimeout(() => {
      setIsLoadingOrders(true)
      void getOrders({
        branchId: selectedBranch,
        status: statusFilter,
        search,
        page: pageNumber,
        pageSize,
      }, controller.signal)
        .then((result) => {
          setOrders(result.orders)
          setTotalCount(result.totalCount)
          setErrorMessage('')
        })
        .catch((error: unknown) => {
          if (!controller.signal.aborted) {
            setErrorMessage(error instanceof Error ? error.message : t('Unable to load orders.'))
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) setIsLoadingOrders(false)
        })
    }, search.trim() ? 250 : 0)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [page, selectedBranch, statusFilter, search, pageNumber, t])

  useEffect(() => {
    if (!selectedOrderId) return

    let active = true
    Promise.all([getOrder(selectedOrderId), getOrderPayments(selectedOrderId)])
      .then(([order, payments]) => {
        if (active) {
          setSelectedOrder(order)
          setSelectedOrderPayments(payments)
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setSelectedOrderId(null)
          setErrorMessage(error instanceof Error ? error.message : t('Unable to load order details.'))
        }
      })

    return () => {
      active = false
    }
  }, [selectedOrderId, t])

  useEffect(() => {
    if (!selectedCustomerId) return

    let active = true
    getCustomerDetails(selectedCustomerId)
      .then((details) => {
        if (active) setCustomerDetails(details)
      })
      .catch((error: unknown) => {
        if (active) {
          setSelectedCustomerId(null)
          setErrorMessage(error instanceof Error ? error.message : t('Unable to load customer details.'))
        }
      })

    return () => {
      active = false
    }
  }, [selectedCustomerId, t])

  const todayLabel = new Intl.DateTimeFormat(language === 'mr' ? 'mr-IN' : 'en-IN', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(appStartedAt).toUpperCase()

  function openOrder(orderId: string) {
    setErrorMessage('')
    setSelectedOrder(null)
    setSelectedOrderPayments([])
    setSelectedOrderId(orderId)
  }

  function onServiceSaved(saved: ServiceCatalogItem) {
    setServices(current => {
      const exists = current.some(service => service.id === saved.id)
      const updated = exists
        ? current.map(service => service.id === saved.id ? saved : service)
        : [...current, saved]
      return updated.sort((a, b) => a.displayOrder - b.displayOrder)
    })
    setServicesError('')
  }

  async function updateOrderStatus(orderId: string, status: OrderStatus) {
    setIsSavingOrder(true)
    setErrorMessage('')
    try {
      const updated = await updateOrderStatusRequest(orderId, status)
      setSelectedOrder(updated)
      setOrders((current) => current.map((order) => order.id === updated.id ? updated : order))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('Unable to update order status.'))
    } finally {
      setIsSavingOrder(false)
    }
  }

  async function recordOrderPayment(
    orderId: string,
    amount: number,
    paymentMethod: LaundryOrder['paymentMethod'],
  ) {
    setIsSavingOrder(true)
    setErrorMessage('')
    try {
      const { order: updated, payment } = await recordOrderPaymentRequest(orderId, amount, paymentMethod)
      setSelectedOrder(updated)
      setOrders((current) => current.map((order) => order.id === updated.id ? updated : order))
      setSelectedOrderPayments((current) => [payment, ...current])
      if (selectedCustomerId) {
        const details = await getCustomerDetails(selectedCustomerId)
        setCustomerDetails(details)
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('Unable to record payment.'))
    } finally {
      setIsSavingOrder(false)
    }
  }

  async function recordCustomerPayment(
    customerId: string,
    allocations: CustomerPaymentAllocation[],
    paymentMethod: LaundryOrder['paymentMethod'],
  ) {
    setIsSavingOrder(true)
    try {
      const result = await recordCustomerPaymentRequest(customerId, allocations, paymentMethod)
      const updatedOrders = new Map(
        result.allocations.map((allocation) => [allocation.order.id, allocation.order]),
      )
      setOrders((current) => current.map((order) => updatedOrders.get(order.id) ?? order))
      setCustomerDetails((current) => {
        if (!current || current.customer.id !== customerId) return current
        const customerOrders = current.orders.map((order) => updatedOrders.get(order.id) ?? order)
        const unpaidOrders = customerOrders.filter((order) => order.paid < order.total)
        return {
          ...current,
          orders: customerOrders,
          pendingPaymentOrders: unpaidOrders.length,
          outstandingBalance: unpaidOrders.reduce((total, order) => total + order.total - order.paid, 0),
        }
      })
    } finally {
      setIsSavingOrder(false)
    }
  }

  async function submitNewOrder(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSubmittingOrder(true)
    setErrorMessage('')
    const formData = new FormData(event.currentTarget)
    const customerSelection = String(formData.get('customerSelection') ?? '')
    const selectedCustomer = customers.find((customer) => customer.id === customerSelection)
    const branchId = selectedBranch === 'all'
      ? String(formData.get('branchId') ?? '')
      : selectedBranch
    const neededByValue = String(formData.get('neededBy') ?? '')
    const serviceIds = formData.getAll('serviceId').map(String)
    const serviceItems = formData.getAll('serviceItems').map(Number)

    try {
      await createOrderRequest({
        ...(selectedCustomer
          ? { customerId: selectedCustomer.id }
          : {
              customerName: String(formData.get('customerName') ?? '').trim(),
              ...(String(formData.get('customerLocalName') ?? '').trim()
                ? { customerLocalName: String(formData.get('customerLocalName')).trim() }
                : {}),
              phone: String(formData.get('phone') ?? '').trim(),
            }),
        branchId,
        serviceLines: serviceIds.map((serviceId, index) => ({
          serviceId,
          items: serviceItems[index],
        })),
        paid: Number(formData.get('paid') || 0),
        paymentMethod: parsePaymentMethod(formData.get('paymentMethod')),
        fulfillmentMethod: parseFulfillmentMethod(formData.get('fulfillmentMethod')),
        ...(String(formData.get('deliveryAddress') ?? '').trim()
          ? { deliveryAddress: String(formData.get('deliveryAddress')).trim() }
          : {}),
        neededBy: new Date(neededByValue).toISOString(),
      })
      setNewOrderOpen(false)
      setPageNumber(1)
      setStatusFilter('All status')
      setSearch('')
      await refreshOrders(1, 'All status', '', selectedBranch)
      const refreshedCustomers = await getCustomers()
      setCustomers(refreshedCustomers)
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('Unable to create order.'))
    } finally {
      setIsSubmittingOrder(false)
    }
  }

  async function updateOrderDetails(
    orderId: string,
    changes: {
      serviceLines: { serviceId: string; items: number }[]
      neededBy: string
      fulfillmentMethod: LaundryOrder['fulfillmentMethod']
      deliveryAddress?: string
    },
  ) {
    setIsSavingOrder(true)
    setErrorMessage('')
    try {
      const updated = await updateOrderRequest(orderId, changes)
      setSelectedOrder(updated)
      setOrders(current => current.map(order => order.id === updated.id ? updated : order))
      if (selectedCustomerId) {
        const details = await getCustomerDetails(selectedCustomerId)
        setCustomerDetails(details)
      }
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('Unable to update order.'))
    } finally {
      setIsSavingOrder(false)
    }
  }

  return (
    <Box className="app-shell" sx={{ overflowX: 'clip' }}>
      <WorkspaceSidebar
        open={sidebarOpen}
        page={page}
        selectedBranch={selectedBranch}
        branches={branches}
        onClose={() => setSidebarOpen(false)}
        onNavigate={(nextPage) => {
          setPage(nextPage)
          setSidebarOpen(false)
        }}
        onBranchChange={(branchId) => {
          setSelectedBranch(branchId)
          setPageNumber(1)
        }}
      />

      <Box component="main" className="main-content">
        <TopBar
          page={page}
          search={search}
          language={language}
          onSearchChange={(value) => {
            setSearch(value)
            setPageNumber(1)
          }}
          onLanguageChange={setLanguage}
          onOpenNavigation={() => setSidebarOpen(true)}
          onSearchFocus={() => undefined}
        />

        <Box className="page-content">
          {page === 'Services' && (
            <PageHeading
              page={page}
              title={t('Services')}
              subtitle={t('Manage service prices and local-language labels.')}
              dateLabel={todayLabel}
              onCreateOrder={() => undefined}
            />
          )}

          {page === 'Orders' && errorMessage && !newOrderOpen && !selectedOrderId && (
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => {
                setErrorMessage('')
                void refreshOrders()
              }}>{t('Retry')}</Button>} role="alert">{errorMessage}</Alert>
          )}

          {page === 'Orders' && servicesError && (
            <Alert severity="error" action={<Button color="inherit" size="small" onClick={() => {
                setServicesLoading(true)
                void refreshServices()
              }}>{t('Retry')}</Button>} role="alert">{servicesError}</Alert>
          )}

          {page === 'Services' ? (
            <ServicesAdminPage
              services={services}
              isLoading={servicesLoading}
              loadError={servicesError}
              onRetry={() => {
                setServicesLoading(true)
                void refreshServices()
              }}
              onServiceSaved={onServiceSaved}
            />
          ) : (
            <OrdersPage
              orders={orders}
              services={services}
              totalCount={totalCount}
              statusFilter={statusFilter}
              page={pageNumber}
              pageSize={pageSize}
              isLoading={isLoadingOrders}
              onStatusFilter={(status) => {
                setStatusFilter(status)
                setPageNumber(1)
              }}
              onPageChange={setPageNumber}
              onOpenOrder={openOrder}
              onOpenCustomer={(customerId) => {
                setErrorMessage('')
                setSelectedCustomerId(customerId)
              }}
              onCreateOrder={() => {
                setErrorMessage('')
                setNewOrderOpen(true)
              }}
              createDisabled={
                loadingReferenceData ||
                branches.length === 0 ||
                servicesLoading ||
                servicesError !== '' ||
                !services.some(service => service.isActive)
              }
            />
          )}
          <Box component="footer" className="page-footer">
            <span>{t('© 2026 Freshfold Laundry')}</span>
            <span><span className="demo-dot" /> {t('Connected to SQL Server')}</span>
          </Box>
        </Box>
      </Box>

      {newOrderOpen && (
        <NewOrderModal
          customers={customers}
          branches={branches}
          services={services}
          selectedBranch={selectedBranch}
          isSubmitting={isSubmittingOrder}
          errorMessage={errorMessage}
          onClose={() => setNewOrderOpen(false)}
          onSubmit={submitNewOrder}
        />
      )}
      {selectedOrderId && selectedOrder?.id === selectedOrderId && (
        <OrderDetailModal
          order={selectedOrder}
          payments={selectedOrderPayments}
          services={services}
          isSaving={isSavingOrder}
          errorMessage={errorMessage}
          onClose={() => setSelectedOrderId(null)}
          onStatusChange={updateOrderStatus}
          onUpdateOrder={updateOrderDetails}
          onRecordPayment={recordOrderPayment}
          onOpenCustomer={(customerId) => {
            setSelectedOrderId(null)
            setSelectedCustomerId(customerId)
          }}
        />
      )}
      {selectedOrderId && selectedOrder?.id !== selectedOrderId && (
        <Stack className="api-loading-overlay" role="status" direction="row" spacing={1} alignItems="center"><CircularProgress size={18} /><Typography>{t('Loading order details…')}</Typography></Stack>
      )}
      {selectedCustomerId && customerDetails?.customer.id === selectedCustomerId && (
        <CustomerDetailModal
          details={customerDetails}
          services={services}
          onClose={() => setSelectedCustomerId(null)}
          onOpenOrder={(orderId) => {
            setSelectedCustomerId(null)
            openOrder(orderId)
          }}
          onRecordPayment={recordCustomerPayment}
          isSaving={isSavingOrder}
        />
      )}
      {selectedCustomerId && customerDetails?.customer.id !== selectedCustomerId && (
        <Stack className="api-loading-overlay" role="status" direction="row" spacing={1} alignItems="center"><CircularProgress size={18} /><Typography>{t('Loading customer details…')}</Typography></Stack>
      )}
    </Box>
  )
}

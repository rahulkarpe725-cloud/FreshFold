import { CreditCard, UserRound } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Divider from '@mui/material/Divider'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Select from '@mui/material/Select'
import Stack from '@mui/material/Stack'
import TextField from '@mui/material/TextField'
import Typography from '@mui/material/Typography'
import { useLanguage } from '../../languageContext'
import { formatCurrency, formatDate } from '../../lib/format'
import { avatarTone, initials } from '../../lib/avatar'
import { serviceLabel } from '../../lib/serviceLabel'
import type { CustomerDetails, PaymentMethod, ServiceCatalogItem } from '../../types'
import { Modal } from '../Modal'
import { StatusBadge } from '../orders/OrdersTable'

export function CustomerDetailModal({
  details,
  services,
  onClose,
  onOpenOrder,
  onRecordPayment,
  isSaving,
}: {
  details: CustomerDetails
  services: ServiceCatalogItem[]
  onClose: () => void
  onOpenOrder: (id: string) => void
  onRecordPayment: (
    customerId: string,
    allocations: { orderId: string; amount: number }[],
    paymentMethod: PaymentMethod,
  ) => Promise<void>
  isSaving: boolean
}) {
  const { t, language } = useLanguage()
  const { customer, orders } = details
  const pendingGarmentTotal = details.pendingGarmentsByService.reduce((total, item) => total + item.items, 0)
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Cash')
  const [allocations, setAllocations] = useState<Record<string, string>>({})
  const [paymentError, setPaymentError] = useState('')
  const unpaidOrders = useMemo(
    () => orders
      .filter((order) => order.total > order.paid)
      .sort((left, right) => new Date(left.receivedAt).getTime() - new Date(right.receivedAt).getTime()),
    [orders],
  )
  const requestedAmount = Number(paymentAmount)
  const allocatedTotal = Object.values(allocations).reduce((sum, value) => sum + (Number(value) || 0), 0)
  const exceedsOutstanding = Number.isFinite(requestedAmount) && requestedAmount > details.outstandingBalance
  const paymentIsValid = hasAtMostTwoDecimals(requestedAmount) &&
    requestedAmount > 0 &&
    requestedAmount <= details.outstandingBalance &&
    Math.abs(allocatedTotal - requestedAmount) < 0.005 &&
    unpaidOrders.every((order) => {
      const value = Number(allocations[order.id])
      return !allocations[order.id] ||
        (hasAtMostTwoDecimals(value) && value >= 0 && value <= order.total - order.paid)
    })

  function updatePaymentAmount(value: string) {
    setPaymentAmount(value)
    setPaymentError('')
    const amount = Number(value)
    let remaining = Number.isFinite(amount) && amount > 0 ? amount : 0
    const next: Record<string, string> = {}
    for (const order of unpaidOrders) {
      const balance = Math.max(0, order.total - order.paid)
      const assigned = Math.min(remaining, balance)
      next[order.id] = assigned > 0 ? assigned.toFixed(2) : ''
      remaining -= assigned
    }
    setAllocations(next)
  }

  async function submitCustomerPayment() {
    if (!paymentIsValid) return
    const paymentAllocations = unpaidOrders
      .map((order) => ({ orderId: order.id, amount: Number(allocations[order.id]) || 0 }))
      .filter((allocation) => allocation.amount > 0)
    setPaymentError('')
    try {
      await onRecordPayment(customer.id, paymentAllocations, paymentMethod)
      setPaymentOpen(false)
      setPaymentAmount('')
      setAllocations({})
    } catch (error) {
      setPaymentError(error instanceof Error ? error.message : t('Unable to record customer payment.'))
    }
  }

  return (
    <Modal
      onClose={onClose}
      title={t('Customer details')}
      subtitle={t('Services and payments for this customer.')}
      icon={<UserRound size={18} />}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2.5 }}>
        <Avatar sx={{ width: 42, height: 42, bgcolor: avatarColor(avatarTone(customer.name)), fontWeight: 700 }}>{initials(customer.name)}</Avatar>
        <Box>
          <Typography fontWeight={700}>{customer.name}</Typography>
          {customer.localName && <Typography variant="body2" color="text.secondary">{customer.localName}</Typography>}
          <Typography variant="body2" color="text.secondary">{customer.phone}</Typography>
        </Box>
      </Stack>
      <Paper variant="outlined" elevation={0} sx={{ p: 2, mb: 2.5 }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1.5, sm: 3 }} justifyContent="space-between">
          <Summary label={t('Services pending')} value={String(details.pendingServiceOrders)} />
          <Summary label={t('Payments pending')} value={String(details.pendingPaymentOrders)} />
          <Summary label={t('Pending amount')} value={formatCurrency(details.outstandingBalance, language)} icon={<CreditCard size={13} />} />
        </Stack>
      </Paper>
      <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
        <Button
          variant="contained"
          startIcon={<CreditCard size={16} />}
          disabled={details.outstandingBalance <= 0 || unpaidOrders.length === 0}
          onClick={() => {
            setPaymentOpen((open) => !open)
            setPaymentError('')
          }}
        >
          {paymentOpen ? t('Cancel payment') : t('Receive customer payment')}
        </Button>
      </Stack>
      {paymentOpen && (
        <Paper component="section" variant="outlined" elevation={0} sx={{ p: 2, mb: 2.5 }}>
          <Typography variant="subtitle1" component="h3" fontWeight={700} sx={{ mb: 1.5 }}>
            {t('Allocate payment across orders')}
          </Typography>
          <Stack spacing={1.5}>
            {paymentError && <Alert severity="error">{paymentError}</Alert>}
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
              <TextField
                label={t('Payment amount (₹)')}
                type="number"
                value={paymentAmount}
                onChange={(event) => updatePaymentAmount(event.target.value)}
                inputProps={{ min: 0.01, step: 0.01 }}
                fullWidth
              />
              <FormControl fullWidth>
                <InputLabel id="customer-payment-method-label">{t('Payment method')}</InputLabel>
                <Select
                  labelId="customer-payment-method-label"
                  label={t('Payment method')}
                  value={paymentMethod}
                  onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod)}
                >
                  {(['Cash', 'Card', 'UPI', 'Online'] as const).map((method) => (
                    <MenuItem key={method} value={method}>{t(method)}</MenuItem>
                  ))}
                </Select>
              </FormControl>
            </Stack>
            {exceedsOutstanding && (
              <Alert severity="warning">
                {t('This exceeds the outstanding balance. Customer credit is not supported, so reduce the amount to continue.')}
              </Alert>
            )}
            <Typography variant="body2" color="text.secondary">
              {t('Oldest orders are allocated first. Adjust amounts below; allocations must equal the payment amount.')}
            </Typography>
            {unpaidOrders.map((order) => {
              const balance = Math.max(0, order.total - order.paid)
              return (
                <Stack key={order.id} direction={{ xs: 'column', sm: 'row' }} spacing={1.5} alignItems={{ sm: 'center' }}>
                  <Box sx={{ flex: 1 }}>
                    <Typography variant="body2" fontWeight={700}>{order.orderNumber ?? order.id}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {formatDate(order.receivedAt, language)} · {t('Balance due')}: {formatCurrency(balance, language)}
                    </Typography>
                  </Box>
                  <TextField
                    label={t('Allocate (₹)')}
                    type="number"
                    value={allocations[order.id] ?? ''}
                    onChange={(event) => {
                      setAllocations((current) => ({ ...current, [order.id]: event.target.value }))
                      setPaymentError('')
                    }}
                    inputProps={{ min: 0, max: balance, step: 0.01 }}
                    sx={{ width: { xs: '100%', sm: 180 } }}
                  />
                </Stack>
              )
            })}
            <Typography variant="body2" color={Math.abs(allocatedTotal - requestedAmount) < 0.005 ? 'text.secondary' : 'error'}>
              {t('Allocated')}: {formatCurrency(allocatedTotal, language)} · {t('Payment amount')}: {formatCurrency(Number.isFinite(requestedAmount) ? requestedAmount : 0, language)}
            </Typography>
            <Stack direction="row" justifyContent="flex-end">
              <Button variant="contained" disabled={!paymentIsValid || isSaving} onClick={submitCustomerPayment}>
                {isSaving ? t('Recording payment…') : t('Record customer payment')}
              </Button>
            </Stack>
          </Stack>
        </Paper>
      )}
      <Box component="section" sx={{ mb: 2.5 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mb: 1 }}>
          <Typography variant="subtitle1" component="h3" fontWeight={700}>{t('Pending garments by service')}</Typography>
          <Typography variant="body2" fontWeight={750} color="primary.main" sx={{ whiteSpace: 'nowrap' }}>
            {t('Total')}: {pendingGarmentTotal} {t('pieces')}
          </Typography>
        </Stack>
        {details.pendingGarmentsByService.length === 0 ? (
          <Typography variant="body2" color="text.secondary">{t('No garments are waiting for service.')}</Typography>
        ) : (
          <Stack divider={<Divider flexItem />} spacing={1}>
            {details.pendingGarmentsByService.map(({ service, items }) => (
              <Stack direction="row" justifyContent="space-between" key={service}>
                <Typography variant="body2">{serviceLabel(service, services, language, t)}</Typography>
                <Typography variant="body2" fontWeight={700}>{items} {t('pieces')}</Typography>
              </Stack>
            ))}
          </Stack>
        )}
      </Box>
      <Box component="section">
        <Typography variant="subtitle1" component="h3" fontWeight={700} sx={{ mb: 1 }}>{t('Order history')} ({orders.length})</Typography>
        {orders.length === 0 ? (
          <Typography variant="body2" color="text.secondary">{t('No orders for this customer yet.')}</Typography>
        ) : (
          <Stack spacing={1}>
            {orders.map((order) => (
              <Paper
                component={Button}
                variant="outlined"
                color="inherit"
                key={order.id}
                onClick={() => onOpenOrder(order.id)}
                sx={{ width: '100%', justifyContent: 'space-between', textAlign: 'left', px: 1.5, py: 1, textTransform: 'none' }}
              >
                <Stack>
                  <Typography variant="body2" fontWeight={700}>{order.orderNumber ?? order.id}</Typography>
                  <Typography variant="caption" color="text.secondary">{serviceLabel(order.service, services, language, t)} · {formatDate(order.receivedAt, language)}</Typography>
                </Stack>
                <Stack alignItems="flex-end" spacing={0.5}>
                  <StatusBadge status={order.status} />
                  <Typography variant="caption" color="text.secondary">{formatCurrency(Math.max(0, order.total - order.paid), language)} {t('due')}</Typography>
                </Stack>
              </Paper>
            ))}
          </Stack>
        )}
      </Box>
    </Modal>
  )
}

function Summary({ label, value, icon }: { label: string; value: string; icon?: ReactNode }) {
  return (
    <Stack spacing={0.5}>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>{icon}{label}</Typography>
      <Typography variant="h6" fontWeight={700}>{value}</Typography>
    </Stack>
  )
}

function avatarColor(tone: string) {
  const colors: Record<string, string> = { plum: '#e8d9ef', mint: '#d9eedf', peach: '#f5dfd1', blue: '#dce8f6', gold: '#f4edcf', rose: '#f1dce3' }
  return colors[tone] ?? '#d9eedf'
}

function hasAtMostTwoDecimals(value: number) {
  return Number.isFinite(value) && Math.abs(value * 100 - Math.round(value * 100)) < 0.000001
}

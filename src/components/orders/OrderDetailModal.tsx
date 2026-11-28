import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import MenuItem from '@mui/material/MenuItem'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import { Check, Pencil, Plus, Shirt, Trash2 } from 'lucide-react'
import { useLanguage } from '../../languageContext'
import { avatarTone, initials } from '../../lib/avatar'
import { formatCurrency, formatDate } from '../../lib/format'
import { serviceLabel } from '../../lib/serviceLabel'
import { StatusBadge } from './OrdersTable'
import { isOrderOverdue } from '../../lib/orderStatus'
import { Modal } from '../Modal'
import { parseFulfillmentMethod } from '../../lib/orderForm'
import { AppButton, AppGrid, AppGridItem, AppTextField } from '../ui/MuiComponents'
import type { FulfillmentMethod, LaundryOrder, OrderPayment, OrderStatus, ServiceCatalogItem } from '../../types'

interface OrderEdit {
  serviceLines: { serviceId: string; items: number }[]
  neededBy: string
  fulfillmentMethod: FulfillmentMethod
  deliveryAddress?: string
}

export function OrderDetailModal({
  order,
  payments,
  services,
  onClose,
  onStatusChange,
  onUpdateOrder,
  onRecordPayment,
  onOpenCustomer,
  isSaving,
  errorMessage,
}: {
  order: LaundryOrder
  payments: OrderPayment[]
  services: ServiceCatalogItem[]
  onClose: () => void
  onStatusChange: (id: string, status: OrderStatus) => void | Promise<void>
  onUpdateOrder: (id: string, changes: OrderEdit) => void | Promise<void>
  onRecordPayment: (id: string, amount: number, paymentMethod: LaundryOrder['paymentMethod']) => void | Promise<void>
  onOpenCustomer: (id: string) => void
  isSaving: boolean
  errorMessage: string
}) {
  const { t, language } = useLanguage()
  const balance = Math.max(0, order.total - order.paid)
  const paidPercent = order.total > 0 ? Math.min(100, Math.max(0, order.paid / order.total * 100)) : 0
  const overdue = isOrderOverdue(order)
  const [paymentAmount, setPaymentAmount] = useState(() => String(balance))
  const [paymentMethod, setPaymentMethod] = useState(order.paymentMethod)
  const [isEditing, setIsEditing] = useState(false)

  function submitPayment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const amount = Number(paymentAmount)
    if (!Number.isFinite(amount) || amount <= 0 || amount > balance) return

    void onRecordPayment(order.id, amount, paymentMethod)
    setPaymentAmount(String(Math.max(0, balance - amount)))
  }

  return (
    <Modal onClose={onClose} title={`${t('Order')} ${order.orderNumber ?? order.id}`} subtitle={t('Order details and progress')} icon={<Shirt size={18} />} maxWidth="lg">
      {isEditing ? (
        <OrderEditForm
          order={order}
          services={services}
          isSaving={isSaving}
          errorMessage={errorMessage}
          onCancel={() => setIsEditing(false)}
          onSave={async changes => {
            await onUpdateOrder(order.id, changes)
            setIsEditing(false)
          }}
        />
      ) : (
      <>
      <Paper variant="outlined" sx={{ p: { xs: 1.75, sm: 2.5 }, mb: 2.5, borderRadius: 2.5, background: 'linear-gradient(115deg, #f1f7f2 0%, #fbfcfb 75%)', borderColor: '#e1ebe3' }}>
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }} justifyContent="space-between">
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Avatar sx={{ width: 48, height: 48, bgcolor: avatarColor(avatarTone(order.customerName)), fontWeight: 750 }}>{initials(order.customerName)}</Avatar>
            <Box>
              <Typography variant="overline" color="text.secondary" fontWeight={750} lineHeight={1.5}>{t('Customer')}</Typography>
              <Typography component="button" onClick={() => onOpenCustomer(order.customerId)} sx={{ display: 'block', border: 0, p: 0, bgcolor: 'transparent', color: 'primary.main', cursor: 'pointer', font: 'inherit', fontWeight: 750, textAlign: 'left', '&:hover': { textDecoration: 'underline' } }}>{order.customerName}</Typography>
              {order.customerLocalName && <Typography variant="body2" color="text.secondary">{order.customerLocalName}</Typography>}
              <Typography variant="caption" color="text.secondary">{order.phone}</Typography>
            </Box>
          </Stack>
          <Stack direction="row" spacing={2} alignItems="center" flexWrap="wrap">
            <StatusBadge status={order.status} />
            <Box sx={{ pl: { sm: 2 }, borderLeft: { sm: '1px solid #dfe8e0' } }}>
              <Typography variant="caption" color="text.secondary">{t('Due by')}</Typography>
              <Typography variant="body2" fontWeight={750} color={overdue ? 'error.main' : 'text.primary'}>{formatDate(order.dueAt, language)}</Typography>
              {overdue && <Typography variant="caption" color="error.main" fontWeight={700}>{t('Past due')}</Typography>}
            </Box>
          </Stack>
        </Stack>
      </Paper>
      {errorMessage && <Alert severity="error" role="alert" sx={{ mb: 2 }}>{errorMessage}</Alert>}
      <AppGrid sx={{ alignItems: 'stretch' }}>
        <AppGridItem size={{ xs: 12, lg: 7 }}>
          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
                <Box>
                  <Typography variant="subtitle1" component="h3" fontWeight={750}>{t('Services')}</Typography>
                  <Typography variant="caption" color="text.secondary">{order.items} {t('pieces')}{order.weightKg ? ` · ${order.weightKg} ${t('kg')}` : ''}</Typography>
                </Box>
                <Shirt size={18} color="#7b9182" />
              </Stack>
              <Stack spacing={0.75}>
                {(order.serviceLines ?? []).map((line, index) => (
                  <Paper key={line.serviceId} variant="outlined" elevation={0} sx={{ p: 1.5, borderRadius: 1.75, bgcolor: '#fcfdfc' }}>
                    <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
                      <Stack direction="row" alignItems="center" spacing={1.25} minWidth={0}>
                        <Box sx={{ width: 30, height: 30, flex: 'none', display: 'grid', placeItems: 'center', borderRadius: 1.25, bgcolor: '#edf4ee', color: 'primary.main', fontSize: 12, fontWeight: 750 }}>{index + 1}</Box>
                        <Box minWidth={0}>
                          <Typography fontWeight={700} noWrap>{serviceLabel(line.serviceId, services, language, t)}</Typography>
                          <Typography variant="caption" color="text.secondary">{formatCurrency(line.unitPrice, language)} × {line.items} {t('pieces')}</Typography>
                        </Box>
                      </Stack>
                      <Typography variant="body2" fontWeight={750} sx={{ whiteSpace: 'nowrap' }}>{formatCurrency(line.lineTotal, language)}</Typography>
                    </Stack>
                  </Paper>
                ))}
                {(order.serviceLines ?? []).length === 0 && <Typography variant="body2" color="text.secondary">{serviceLabel(order.service, services, language, t)}</Typography>}
              </Stack>
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
              <Typography variant="subtitle1" component="h3" fontWeight={750} sx={{ mb: 1.5 }}>{t('Order information')}</Typography>
              <AppGrid spacing={1.5}>
                <InfoItem label={t('Branch')} value={order.branchName ? t(order.branchName) : '—'} />
                <InfoItem label={t('Received at')} value={formatDate(order.receivedAt, language)} />
                <InfoItem label={t('Delivery option')} value={t(order.fulfillmentMethod)} />
                {order.deliveryAddress && <InfoItem label={t('Pickup / delivery address')} value={order.deliveryAddress} fullWidth />}
              </AppGrid>
            </Paper>
          </Stack>
        </AppGridItem>
        <AppGridItem size={{ xs: 12, lg: 5 }}>
          <Stack spacing={2}>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
                <Box>
                  <Typography variant="caption" color="text.secondary" fontWeight={700}>{t('Balance due')}</Typography>
                  <Typography variant="h4" fontWeight={800} letterSpacing={-0.7} color={balance > 0 ? 'error.main' : 'success.main'}>{formatCurrency(balance, language)}</Typography>
                </Box>
                <Box sx={{ px: 1.1, py: 0.6, borderRadius: 1.5, bgcolor: balance > 0 ? '#fbefed' : '#eaf4ec', color: balance > 0 ? '#b64d45' : '#39754c' }}>
                  <Typography variant="caption" fontWeight={750}>{balance > 0 ? t('Payment pending') : t('Paid in full')}</Typography>
                </Box>
              </Stack>
              <LinearProgress variant="determinate" value={paidPercent} color={balance === 0 ? 'success' : 'primary'} sx={{ height: 7, borderRadius: 5, my: 1.5, bgcolor: '#edf1ed' }} aria-label={`${t('Payment progress')}: ${Math.round(paidPercent)}%`} />
              <Stack direction="row" justifyContent="space-between">
                <Typography variant="caption" color="text.secondary">{t('Paid')} · {formatCurrency(Math.min(order.paid, order.total), language)}</Typography>
                <Typography variant="caption" color="text.secondary">{t('Order total')} · {formatCurrency(order.total, language)}</Typography>
              </Stack>
              {balance > 0 && (
                <Box component="form" onSubmit={submitPayment} sx={{ mt: 2 }}>
                  <Stack spacing={1.25}>
                    <AppTextField
                      name="paymentAmount"
                      type="number"
                      label={t('Payment received now (₹)')}
                      inputProps={{ min: 0.01, max: balance, step: 0.01 }}
                      value={paymentAmount}
                      onChange={(event) => setPaymentAmount(event.target.value)}
                      required
                    />
                    <AppTextField select label={t('Payment method')} value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value as LaundryOrder['paymentMethod'])}>
                      {(['UPI', 'Cash', 'Card', 'Online'] as LaundryOrder['paymentMethod'][]).map(method => <MenuItem value={method} key={method}>{t(method)}</MenuItem>)}
                    </AppTextField>
                    <AppButton
                      type="submit"
                      fullWidth
                      disabled={isSaving || !Number.isFinite(Number(paymentAmount)) || Number(paymentAmount) <= 0 || Number(paymentAmount) > balance}
                    >
                      <Check size={16} />&nbsp;{t('Record payment')}
                    </AppButton>
                  </Stack>
                </Box>
              )}
            </Paper>
            <Paper variant="outlined" sx={{ p: 2, borderRadius: 2.5 }}>
              <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="subtitle1" component="h3" fontWeight={750}>{t('Payment history')}</Typography>
                <Typography variant="caption" color="text.secondary">{payments.length} {t('payments')}</Typography>
              </Stack>
              {payments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">{t('No payments recorded yet.')}</Typography>
              ) : (
                <Stack divider={<Divider flexItem />} spacing={1} sx={{ maxHeight: 190, overflowY: 'auto', pr: 0.5 }}>
                  {payments.map(payment => (
                    <Stack key={payment.id} direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                      <Box>
                        <Typography variant="body2" fontWeight={650}>{t(payment.paymentMethod)}</Typography>
                        <Typography variant="caption" color="text.secondary">{formatDate(payment.paidAt, language)}</Typography>
                      </Box>
                      <Typography variant="body2" fontWeight={750} color="success.main">+{formatCurrency(payment.amount, language)}</Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Paper>
          </Stack>
        </AppGridItem>
      </AppGrid>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} flexWrap="wrap" gap={1.5}>
        <AppTextField select label={t('Update order status')} value={order.status} disabled={isSaving} onChange={(event) => void onStatusChange(order.id, event.target.value as OrderStatus)} sx={{ minWidth: { sm: 200 }, flex: { sm: 1 } }}>
          {(['Received', 'In progress', 'Ready', 'Completed', 'Overdue'] as OrderStatus[]).map(status => <MenuItem value={status} key={status}>{t(status)}</MenuItem>)}
        </AppTextField>
        {order.status !== 'Completed' && (
          <AppButton variant="outlined" color="inherit" sx={{ width: { xs: '100%', sm: 'auto' } }} startIcon={<Pencil size={15} />} onClick={() => setIsEditing(true)} disabled={isSaving}>{t('Edit order')}</AppButton>
        )}
        <AppButton variant="outlined" color="inherit" sx={{ width: { xs: '100%', sm: 'auto' } }} onClick={onClose} disabled={isSaving}>{t('Done')}</AppButton>
      </Stack>
      </>
      )}
    </Modal>
  )
}

function InfoItem({
  label,
  value,
  fullWidth = false,
}: {
  label: string
  value: string
  fullWidth?: boolean
}) {
  return (
    <AppGridItem size={fullWidth ? { xs: 12 } : { xs: 12, sm: 6 }}>
      <Box sx={{ minWidth: 0, p: 1.25, height: '100%', borderRadius: 1.5, bgcolor: '#f8faf8' }}>
        <Typography variant="caption" color="text.secondary">{label}</Typography>
        <Typography variant="body2" fontWeight={650} sx={{ overflowWrap: 'anywhere' }}>{value}</Typography>
      </Box>
    </AppGridItem>
  )
}

function dateTimeLocalValue(value: string) {
  const date = new Date(value)
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function OrderEditForm({
  order,
  services,
  isSaving,
  errorMessage,
  onCancel,
  onSave,
}: {
  order: LaundryOrder
  services: ServiceCatalogItem[]
  isSaving: boolean
  errorMessage: string
  onCancel: () => void
  onSave: (changes: OrderEdit) => void | Promise<void>
}) {
  const { t, language } = useLanguage()
  const [serviceLines, setServiceLines] = useState<{ serviceId: string; items: number | '' }[]>(() =>
    (order.serviceLines ?? []).map(line => ({ serviceId: line.serviceId, items: line.items })),
  )
  const [neededBy, setNeededBy] = useState(() => dateTimeLocalValue(order.dueAt))
  const [minimumNeededBy] = useState(() => dateTimeLocalValue(new Date().toISOString()))
  const [fulfillmentMethod, setFulfillmentMethod] = useState(order.fulfillmentMethod)
  const [deliveryAddress, setDeliveryAddress] = useState(order.deliveryAddress ?? '')
  const total = serviceLines.reduce((sum, line) => {
    const catalogService = services.find(item => item.id === line.serviceId)
    const previousLine = order.serviceLines?.find(item => item.serviceId === line.serviceId)
    const price = previousLine?.unitPrice ?? (catalogService?.isActive ? catalogService.pricePerItem : 0)
    return sum + price * (line.items || 0)
  }, 0)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const formData = new FormData(event.currentTarget)
    const serviceIds = formData.getAll('serviceId').map(String)
    const items = formData.getAll('serviceItems').map(Number)
    void onSave({
      serviceLines: serviceIds.map((serviceId, index) => ({ serviceId, items: items[index] })),
      neededBy: new Date(neededBy).toISOString(),
      fulfillmentMethod,
      ...(fulfillmentMethod === 'Pickup & delivery' ? { deliveryAddress: deliveryAddress.trim() } : {}),
    })
  }

  return (
    <Box component="form" onSubmit={submit} sx={{ display: 'grid', gap: 2.5 }}>
      <Box>
          <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 1.5 }}>
            <Typography variant="subtitle1" fontWeight={700}>{t('Services')}</Typography>
            <AppButton type="button" variant="outlined" startIcon={<Plus size={14} />} disabled={serviceLines.length >= 30} onClick={() => {
              const nextService = services.find(service =>
                service.isActive && !serviceLines.some(line => line.serviceId === service.id))
              if (nextService) setServiceLines(current => [...current, { serviceId: nextService.id, items: 1 }])
            }}>{t('Add service')}</AppButton>
          </Stack>
          <Stack spacing={1}>
            {serviceLines.map((line, index) => {
              const previousLine = order.serviceLines?.find(item => item.serviceId === line.serviceId)
              const options = services.filter(service =>
                service.isActive || (service.id === line.serviceId && previousLine),
              )
              const currentService = options.find(service => service.id === line.serviceId)
              const currentPrice = previousLine?.unitPrice ?? (currentService?.isActive ? currentService.pricePerItem : 0)
              return (
                <AppGrid key={`${index}-${line.serviceId}`} sx={{ alignItems: 'center', p: 1, border: '1px solid', borderColor: 'divider', borderRadius: 2 }}>
                  <AppGridItem size={{ xs: 12, sm: 6 }}>
                  <AppTextField select name="serviceId" label={`${t('Service')} ${index + 1}`} value={line.serviceId} required onChange={event => {
                    setServiceLines(current => current.map((item, lineIndex) =>
                      lineIndex === index ? { ...item, serviceId: event.target.value } : item,
                    ))
                  }}>
                    {options.map(service => (
                      <MenuItem
                        key={service.id}
                        value={service.id}
                        disabled={serviceLines.some((selected, otherIndex) =>
                          otherIndex !== index && selected.serviceId === service.id)}
                      >
                        {serviceLabel(service.name, services, language, t)} · {formatCurrency(
                          previousLine?.serviceId === service.id ? previousLine.unitPrice : service.pricePerItem,
                          language,
                        )} / {t('item')}
                      </MenuItem>
                    ))}
                    {!currentService && previousLine && (
                      <MenuItem value={line.serviceId}>{previousLine.serviceName} · {formatCurrency(previousLine.unitPrice, language)} / {t('item')}</MenuItem>
                    )}
                  </AppTextField>
                  </AppGridItem>
                  <AppGridItem size={{ xs: 6, sm: 3 }}>
                  <AppTextField name="serviceItems" type="number" label={t('Number of items')} inputProps={{ min: 1, max: 100000 }} value={line.items} onChange={event => {
                    const items = event.target.value === '' ? '' : Number(event.target.value)
                    setServiceLines(current => current.map((item, lineIndex) =>
                      lineIndex === index ? { ...item, items } : item,
                    ))
                  }} required />
                  </AppGridItem>
                  <AppGridItem size={{ xs: 5, sm: 2 }}><Typography fontWeight={700}>{formatCurrency(currentPrice * (line.items || 0), language)}</Typography></AppGridItem>
                  <AppGridItem size={{ xs: 1, sm: 1 }}>
                  <IconButton type="button" aria-label={`${t('Remove service')} ${index + 1}`} disabled={serviceLines.length <= 1} onClick={() => {
                    setServiceLines(current => current.filter((_, lineIndex) => lineIndex !== index))
                  }}><Trash2 size={15} /></IconButton>
                  </AppGridItem>
                </AppGrid>
              )
            })}
          </Stack>
      </Box>
      <AppGrid>
        <AppGridItem size={{ xs: 12, sm: 6 }}>
          <AppTextField type="datetime-local" label={t('Needed by')} value={neededBy} inputProps={{ min: minimumNeededBy }} onChange={event => setNeededBy(event.target.value)} required />
        </AppGridItem>
        <AppGridItem size={{ xs: 12, sm: 6 }}>
          <AppTextField select label={t('Delivery option')} value={fulfillmentMethod} onChange={event => setFulfillmentMethod(parseFulfillmentMethod(event.target.value))}>
            <MenuItem value="Store drop-off">{t('Store drop-off')}</MenuItem>
            <MenuItem value="Pickup & delivery">{t('Pickup & delivery')}</MenuItem>
          </AppTextField>
        </AppGridItem>
        {fulfillmentMethod === 'Pickup & delivery' && (
          <AppGridItem size={{ xs: 12 }}>
            <AppTextField label={t('Pickup / delivery address')} value={deliveryAddress} inputProps={{ maxLength: 400 }} onChange={event => setDeliveryAddress(event.target.value)} required />
          </AppGridItem>
        )}
        <AppGridItem size={{ xs: 12 }}>
          <Typography variant="body2" color="text.secondary">{t('Order total (₹)')}: <Typography component="span" color="text.primary" fontWeight={700}>{formatCurrency(total, language)}</Typography></Typography>
        </AppGridItem>
      </AppGrid>
      {errorMessage && <Alert severity="error" role="alert">{errorMessage}</Alert>}
      <Stack direction="row" justifyContent="flex-end" spacing={1.5}>
        <AppButton type="button" variant="outlined" color="inherit" onClick={onCancel} disabled={isSaving}>{t('Cancel')}</AppButton>
        <AppButton type="submit" disabled={isSaving}>{t('Save changes')}</AppButton>
      </Stack>
    </Box>
  )
}

function avatarColor(tone: string) {
  const colors: Record<string, string> = {
    plum: '#e8d9ef',
    mint: '#d9eedf',
    peach: '#f5dfd1',
    blue: '#dce8f6',
    gold: '#f4edcf',
    rose: '#f1dce3',
  }
  return colors[tone] ?? '#d9eedf'
}

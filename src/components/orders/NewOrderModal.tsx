import { useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Divider from '@mui/material/Divider'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Typography from '@mui/material/Typography'
import {
  Clock3,
  Minus,
  Plus,
} from 'lucide-react'
import { useLanguage } from '../../languageContext'
import { formatCurrency, turnaroundHours } from '../../lib/format'
import { serviceLabel } from '../../lib/serviceLabel'
import type { Branch, Customer, ServiceCatalogItem } from '../../types'
import { Modal } from '../Modal'
import { AppButton, AppGrid, AppGridItem, AppTextField } from '../ui/MuiComponents'

function toLocalDateTimeValue(date: Date) {
  const offset = date.getTimezoneOffset() * 60_000
  return new Date(date.getTime() - offset).toISOString().slice(0, 16)
}

function suggestedDueDate(service: string) {
  return toLocalDateTimeValue(
    new Date(Date.now() + turnaroundHours(service) * 60 * 60 * 1000),
  )
}

function serviceImage(service: ServiceCatalogItem): string {
  if (service.imageUrl) return service.imageUrl
  const name = service.name.toLowerCase()
  if (name.includes('shoe') || name.includes('boot')) {
    return '/service-images/shoe-cleaning.jpg'
  }
  if (name.includes('bed') || name.includes('linen')) {
    return '/service-images/bedding.jpg'
  }
  if (name.includes('saree')) {
    return '/service-images/saree-care.jpg'
  }
  if (name.includes('alter')) {
    return '/service-images/alterations.jpg'
  }
  if (name.includes('dry')) {
    return '/service-images/dry-cleaning.jpg'
  }
  if (name.includes('iron')) {
    return name.includes('only')
      ? '/service-images/iron-only.jpg'
      : '/service-images/wash-iron.jpg'
  }
  return '/service-images/wash-fold.jpg'
}

export function NewOrderModal({
  customers,
  branches,
  services,
  selectedBranch,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: {
  customers: Customer[]
  branches: Branch[]
  services: ServiceCatalogItem[]
  selectedBranch: string
  isSubmitting: boolean
  errorMessage: string
  onClose: () => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void | Promise<void>
}) {
  const { t, language } = useLanguage()
  const [fulfillmentMethod, setFulfillmentMethod] = useState('Store drop-off')
  const [customerSelection, setCustomerSelection] = useState('')
  const [quantities, setQuantities] = useState<Record<string, number>>({})
  const [neededBy, setNeededBy] = useState('')
  const [minimumNeededBy] = useState(() => toLocalDateTimeValue(new Date()))
  const activeServices = services.filter(service => service.isActive)
  const selectedLines = activeServices
    .filter(service => (quantities[service.id] ?? 0) > 0)
    .map(service => ({ serviceId: service.id, items: quantities[service.id] }))
  const selectedService = selectedLines.length > 0
    ? activeServices.find(service => service.id === selectedLines[0].serviceId)
    : undefined
  const suggestedNeededBy = suggestedDueDate(selectedService?.name ?? 'Wash & fold')
  const total = selectedLines.reduce((sum, line) => {
    const service = activeServices.find(item => item.id === line.serviceId)
    return sum + (service?.pricePerItem ?? 0) * line.items
  }, 0)
  const itemCount = selectedLines.reduce((sum, line) => sum + line.items, 0)
  const selectedCustomer = customers.find(
    (customer) => customer.id === customerSelection,
  )

  function changeQuantity(service: ServiceCatalogItem, delta: number) {
    setQuantities(current => {
      const nextQuantity = Math.max(0, Math.min(100000, (current[service.id] ?? 0) + delta))
      const next = { ...current, [service.id]: nextQuantity }
      if (nextQuantity === 0) delete next[service.id]
      return next
    })
    if (delta > 0 && neededBy === '') setNeededBy(suggestedDueDate(service.name))
  }

  return (
    <Modal onClose={onClose} title={t('Create a new order')} subtitle={t('Choose services, quantities, and customer details.')} icon={<Plus size={18} />} maxWidth="lg">
      <Box component="form" onSubmit={onSubmit} sx={{ display: 'grid', gap: 2.5 }}>
        <Box>
          <Typography variant="overline" color="text.secondary" fontWeight={700}>{t('CUSTOMER DETAILS')}</Typography>
          <AppGrid>
          <AppGridItem size={{ xs: 12 }}>
            <AppTextField
              select
              name="customerSelection"
              label={t('Customer')}
              value={customerSelection}
              onChange={(event) => setCustomerSelection(event.target.value)}
              required
              autoFocus
            >
              <MenuItem value="">{t('Select existing customer')}</MenuItem>
              <MenuItem value="new">{t('Add new customer')}</MenuItem>
              {[...customers].sort((a, b) => a.name.localeCompare(b.name)).map((customer) => (
                <MenuItem value={customer.id} key={customer.id}>
                  {customer.name}{customer.localName ? ` · ${customer.localName}` : ''} · {customer.phone}
                </MenuItem>
              ))}
            </AppTextField>
          </AppGridItem>
          {customerSelection === 'new' ? (
            <>
              <AppGridItem size={{ xs: 12 }}>
                <AppTextField name="customerName" label={t('Customer name')} placeholder={t('e.g. Jamie Parker')} required />
              </AppGridItem>
              <AppGridItem size={{ xs: 12 }}>
                <AppTextField name="customerLocalName" label={t('Local language name')} placeholder={t('Enter name in customer’s local language')} inputProps={{ maxLength: 150 }} />
              </AppGridItem>
              <AppGridItem size={{ xs: 12 }}>
                <AppTextField name="phone" label={t('Phone number')} placeholder="+91 98765 43210" inputProps={{ inputMode: 'tel', pattern: '([+]91 ?)?[0-9]{5} ?[0-9]{5}', title: t('Enter an Indian phone number, including +91 if needed.') }} required />
              </AppGridItem>
            </>
          ) : selectedCustomer ? (
            <>
              <input type="hidden" name="customerName" value={selectedCustomer.name} />
              <input type="hidden" name="phone" value={selectedCustomer.phone} />
              <AppGridItem size={{ xs: 12 }}>
                <Alert severity="info" icon={false}>{selectedCustomer.name} · {selectedCustomer.phone}</Alert>
              </AppGridItem>
            </>
          ) : null}
          </AppGrid>
        </Box>
        <Box>
          {selectedLines.map(line => (
            <Box key={`hidden-${line.serviceId}`}>
              <input type="hidden" name="serviceId" value={line.serviceId} />
              <input type="hidden" name="serviceItems" value={line.items} />
            </Box>
          ))}
          <Stack direction="row" justifyContent="space-between" alignItems="flex-end" spacing={1} sx={{ mb: 1.5 }}>
            <Box>
              <Typography variant="subtitle1" fontWeight={750}>{t('Choose services')}</Typography>
              <Typography variant="body2" color="text.secondary">{t('Tap + or - to set the garment quantity.')}</Typography>
            </Box>
            {itemCount > 0 && (
              <Typography variant="caption" sx={{ px: 1.25, py: 0.5, borderRadius: 5, bgcolor: 'primary.light', color: 'primary.main', fontWeight: 750, whiteSpace: 'nowrap' }}>
                {itemCount} {t('items')}
              </Typography>
            )}
          </Stack>
          <AppGrid spacing={1.25}>
            {activeServices.map(service => {
              const quantity = quantities[service.id] ?? 0
              const lineTotal = service.pricePerItem * quantity
              const image = serviceImage(service)
              return (
                <AppGridItem key={service.id} size={{ xs: 12, sm: 6, md: 4, lg: 3 }}>
                  <Paper
                    variant="outlined"
                    sx={{
                      height: '100%',
                      p: 1,
                      borderRadius: 2,
                      borderColor: quantity > 0 ? 'primary.main' : 'divider',
                      bgcolor: quantity > 0 ? 'rgba(49,91,71,.035)' : 'background.paper',
                      transition: 'border-color 120ms ease, background 120ms ease',
                    }}
                  >
                    <Stack spacing={0.75}>
                      <Stack direction="row" alignItems="center" spacing={1}>
                        <Box
                          sx={{
                            width: 44,
                            height: 44,
                            flex: 'none',
                            display: 'grid',
                            placeItems: 'center',
                            borderRadius: 1.75,
                            overflow: 'hidden',
                            bgcolor: '#f7f9f7',
                          }}
                        >
                          <Box
                            component="img"
                            src={image}
                            alt={serviceLabel(service.name, services, language, t)}
                            sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
                          />
                        </Box>
                        <Box sx={{ minWidth: 0, flex: 1 }}>
                          <Typography variant="body2" fontWeight={750}>{serviceLabel(service.name, services, language, t)}</Typography>
                          <Typography variant="caption" color="text.secondary">
                            {formatCurrency(service.pricePerItem, language)} / {t('item')}
                          </Typography>
                        </Box>
                        {quantity > 0 && (
                          <Typography variant="caption" fontWeight={750} color="primary.main" sx={{ whiteSpace: 'nowrap' }}>
                            {formatCurrency(lineTotal, language)}
                          </Typography>
                        )}
                      </Stack>
                      <Divider />
                      <Stack direction="row" justifyContent="space-between" alignItems="center">
                        <Typography variant="caption" color="text.secondary">{t('Quantity')}</Typography>
                        <Stack direction="row" alignItems="center" spacing={0.75}>
                          <IconButton
                            type="button"
                            size="small"
                            aria-label={`${t('Remove')} ${serviceLabel(service.name, services, language, t)}`}
                            onClick={() => changeQuantity(service, -1)}
                            disabled={quantity === 0}
                            sx={{ width: 34, height: 34, border: '1px solid', borderColor: 'divider' }}
                          >
                            <Minus size={15} />
                          </IconButton>
                          <Typography sx={{ minWidth: 28, textAlign: 'center', fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{quantity}</Typography>
                          <IconButton
                            type="button"
                            size="small"
                            aria-label={`${t('Add')} ${serviceLabel(service.name, services, language, t)}`}
                            onClick={() => changeQuantity(service, 1)}
                            disabled={quantity >= 100000}
                            sx={{ width: 34, height: 34, color: 'primary.main', border: '1px solid', borderColor: 'primary.light', bgcolor: 'primary.light' }}
                          >
                            <Plus size={16} />
                          </IconButton>
                        </Stack>
                      </Stack>
                    </Stack>
                  </Paper>
                </AppGridItem>
              )
            })}
          </AppGrid>
        </Box>
        <AppGrid>
          <AppGridItem size={{ xs: 12, sm: 6 }}>
            <AppTextField name="neededBy" type="datetime-local" label={t('Needed by')} value={neededBy || suggestedNeededBy} inputProps={{ min: minimumNeededBy }} onChange={(event) => setNeededBy(event.target.value)} required />
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6 }}>
            <AppTextField type="number" label={t('Order total (₹)')} value={total.toFixed(2)} InputProps={{ readOnly: true }} required />
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6 }}>
            <AppTextField name="paid" type="number" label={t('Paid now (₹)')} inputProps={{ min: 0, step: 0.01 }} defaultValue="0" />
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6 }}>
            <AppTextField select name="paymentMethod" label={t('Payment method')} defaultValue="UPI">
              {(['UPI', 'Cash', 'Card', 'Online'] as const).map(method => <MenuItem key={method} value={method}>{t(method)}</MenuItem>)}
            </AppTextField>
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6 }}>
            <AppTextField select name="fulfillmentMethod" label={t('Delivery option')} value={fulfillmentMethod} onChange={(event) => setFulfillmentMethod(event.target.value)}>
              <MenuItem value="Store drop-off">{t('Store drop-off')}</MenuItem>
              <MenuItem value="Pickup & delivery">{t('Pickup & delivery')}</MenuItem>
            </AppTextField>
          </AppGridItem>
          {fulfillmentMethod === 'Pickup & delivery' && (
            <AppGridItem size={{ xs: 12 }}>
              <AppTextField name="deliveryAddress" label={t('Pickup / delivery address')} placeholder={t('Enter pickup or delivery address')} required />
            </AppGridItem>
          )}
          {selectedBranch === 'all' && (
            <AppGridItem size={{ xs: 12 }}>
              <AppTextField select name="branchId" label={t('Branch')} defaultValue={branches[0]?.id ?? ''} required>
                <MenuItem value="" disabled>{t('Select branch')}</MenuItem>
                {branches.map((branch) => <MenuItem value={branch.id} key={branch.id}>{t(branch.name)}</MenuItem>)}
              </AppTextField>
            </AppGridItem>
          )}
        </AppGrid>
        {errorMessage && <Alert severity="error" role="alert">{errorMessage}</Alert>}
        {selectedService && <Alert severity="info" icon={<Clock3 size={16} />}>{t('The suggested needed-by time follows the selected service. You can change it before creating the order.')}</Alert>}
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          justifyContent="space-between"
          alignItems={{ xs: 'stretch', sm: 'center' }}
          spacing={1}
          sx={{ position: 'sticky', bottom: -24, zIndex: 2, mt: 0.5, p: { xs: 1.5, sm: 1.5 }, mx: { xs: -1.5, sm: -3 }, mb: { xs: -1.5, sm: -3 }, px: { xs: 1.5, sm: 3 }, borderTop: '1px solid', borderColor: 'divider', bgcolor: 'rgba(255,255,255,.96)', backdropFilter: 'blur(8px)' }}
        >
          <Box>
            <Typography variant="caption" color="text.secondary">{itemCount > 0 ? t('Selected') : t('No services selected')}</Typography>
            <Typography variant="h6" fontWeight={800} lineHeight={1.2}>
              {itemCount > 0 ? `${itemCount} ${t('items')} · ${formatCurrency(total, language)}` : '—'}
            </Typography>
          </Box>
          <Stack direction="row" justifyContent={{ xs: 'space-between', sm: 'flex-end' }} spacing={1}>
            <AppButton variant="outlined" color="inherit" type="button" onClick={onClose} disabled={isSubmitting}>{t('Cancel')}</AppButton>
            <AppButton type="submit" startIcon={<Plus size={16} />} disabled={isSubmitting || branches.length === 0 || itemCount === 0}>{isSubmitting ? t('Saving') : t('Create order')}</AppButton>
          </Stack>
        </Stack>
      </Box>
    </Modal>
  )
}

import ChevronLeft from '@mui/icons-material/ChevronLeft'
import ChevronRight from '@mui/icons-material/ChevronRight'
import Search from '@mui/icons-material/Search'
import { Alert, Box, Button, Chip, CircularProgress, Stack, Tab, Tabs, Typography } from '@mui/material'
import { Plus } from 'lucide-react'
import { useLanguage } from '../languageContext'
import { OrdersTable } from '../components/orders/OrdersTable'
import { AppPanel } from '../components/ui/MuiComponents'
import type { LaundryOrder, ServiceCatalogItem } from '../types'

export function OrdersPage({
  orders,
  services,
  totalCount,
  statusFilter,
  page,
  pageSize,
  isLoading,
  onStatusFilter,
  onPageChange,
  onOpenOrder,
  onOpenCustomer,
  onCreateOrder,
  createDisabled,
}: {
  orders: LaundryOrder[]
  services: ServiceCatalogItem[]
  totalCount: number
  statusFilter: string
  page: number
  pageSize: number
  isLoading: boolean
  onStatusFilter: (status: string) => void
  onPageChange: (page: number) => void
  onOpenOrder: (id: string) => void
  onOpenCustomer: (id: string) => void
  onCreateOrder: () => void
  createDisabled: boolean
}) {
  const { t } = useLanguage()
  const filters = ['All status', 'Received', 'In progress', 'Ready', 'Overdue', 'Completed']
  const pageCount = Math.max(1, Math.ceil(totalCount / pageSize))
  return (
    <Stack spacing={1}>
      <Box
        sx={{
          position: 'relative',
          overflow: 'hidden',
          minHeight: { xs: 104, sm: 104 },
          px: { xs: 2, sm: 3 },
          py: { xs: 2, sm: 2.25 },
          display: 'flex',
          alignItems: 'center',
          borderRadius: 3,
          border: '1px solid',
          borderColor: '#dfe9e1',
          background: 'linear-gradient(115deg, #eef6f0 0%, #f8fbf8 58%, #edf4ef 100%)',
          '@media (prefers-reduced-motion: no-preference)': {
            animation: 'welcomeEnter .65s cubic-bezier(.22,1,.36,1) both',
          },
          '@keyframes welcomeEnter': {
            from: { opacity: 0, transform: 'translateY(-8px)' },
            to: { opacity: 1, transform: 'translateY(0)' },
          },
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute',
            width: 180,
            height: 180,
            right: -60,
            top: -88,
            borderRadius: '50%',
            border: '18px solid rgba(49,91,71,.055)',
            '@media (prefers-reduced-motion: no-preference)': {
              animation: 'welcomeOrbit 8s ease-in-out infinite',
            },
            '@keyframes welcomeOrbit': {
              '0%, 100%': { transform: 'scale(1) translate(0, 0)' },
              '50%': { transform: 'scale(1.06) translate(-6px, 4px)' },
            },
          }}
        />
        <Stack
          direction="row"
          alignItems="center"
          spacing={{ xs: 1.25, sm: 2 }}
          sx={{ position: 'relative', minWidth: 0, flex: 1 }}
        >
          <Box
            component="img"
            src="/kedarnath-logo.png"
            alt="Kedarnath Drycleaners"
            sx={{
              width: { xs: 58, sm: 72 },
              height: { xs: 58, sm: 72 },
              flex: 'none',
              borderRadius: '50%',
              objectFit: 'cover',
              boxShadow: '0 8px 24px rgba(49,91,71,.12)',
              '@media (prefers-reduced-motion: no-preference)': {
                animation: 'logoFloat 3.6s ease-in-out 0.5s infinite',
              },
              '@keyframes logoFloat': {
                '0%, 100%': { transform: 'translateY(0)' },
                '50%': { transform: 'translateY(-4px)' },
              },
            }}
          />
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="overline"
              color="primary.main"
              fontWeight={800}
              lineHeight={1.2}
              sx={{ letterSpacing: '.12em' }}
            >
              {t('Welcome to')}
            </Typography>
            <Typography
              component="h2"
              fontWeight={800}
              letterSpacing={{ xs: -0.3, sm: -0.7 }}
              sx={{ mt: 0.25, fontSize: { xs: 20, sm: 24 }, lineHeight: 1.2 }}
            >
              {t('Kedarnath Drycleaners')}
            </Typography>
            <Typography
              variant="body2"
              color="text.secondary"
              sx={{ mt: 0.35, fontWeight: 550 }}
            >
              {t('Fresh, clean, and ready for you.')}
            </Typography>
          </Box>
        </Stack>
        <Button
          variant="contained"
          startIcon={<Plus size={17} />}
          onClick={onCreateOrder}
          disabled={createDisabled}
          sx={{
            position: 'relative',
            flex: 'none',
            ml: { xs: 1, sm: 2 },
            width: { xs: 44, sm: 'auto' },
            minWidth: { xs: 44, sm: 120 },
            px: { xs: 0, sm: 2 },
            '& .MuiButton-startIcon': {
              mr: { xs: 0, sm: 0.75 },
            },
          }}
        >
          <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
            {t('New order')}
          </Box>
        </Button>
      </Box>
      <AppPanel sx={{ overflow: 'hidden', borderRadius: { xs: 2, sm: 3 } }}>
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'flex-start', sm: 'center' }} spacing={1.5} sx={{ p: { xs: 2, sm: 2.5 }, pb: 2 }}>
        <Box>
          <Typography variant="h6" component="h2" fontWeight={750} letterSpacing={-0.3}>
            {t('All orders')} <Typography component="span" color="text.secondary" variant="body2" fontWeight={600}>({totalCount})</Typography>
          </Typography>
          <Typography variant="body2" color="text.secondary">{t('Orders stored in your database.')}</Typography>
        </Box>
        <Chip size="small" color="success" variant="outlined" label={t('Live data')} sx={{ fontWeight: 700, bgcolor: '#f5faf6' }} />
      </Stack>
      <Tabs
        value={statusFilter}
        onChange={(_, value: string) => onStatusFilter(value)}
        variant="scrollable"
        scrollButtons="auto"
        aria-label={t('Filter orders by status')}
        sx={{ px: 1.5, borderBottom: 1, borderColor: 'divider', minHeight: 46, bgcolor: '#fbfcfb', '& .MuiTab-root': { minHeight: 46, textTransform: 'none', fontSize: 12, fontWeight: 650 }, '& .Mui-selected': { color: 'primary.main', fontWeight: 750 } }}
      >
        {filters.map(filter => <Tab key={filter} value={filter} label={t(filter)} />)}
      </Tabs>
      {orders.length > 0 && (
        <OrdersTable
          orders={orders}
          services={services}
          onOpenOrder={onOpenOrder}
          onOpenCustomer={onOpenCustomer}
        />
      )}
      {isLoading && <Stack direction="row" justifyContent="center" alignItems="center" spacing={1} role="status" sx={{ py: 3 }}><CircularProgress size={18} /><Typography variant="body2">{t('Loading orders…')}</Typography></Stack>}
      {!isLoading && orders.length === 0 && (
        <Alert icon={<Search sx={{ fontSize: 18 }} />} severity="info" sx={{ m: 2.5, borderRadius: 2 }}>
          <Typography fontWeight={700}>{t('No orders found')}</Typography>
          <Typography variant="body2">{t('Try a different search or status filter.')}</Typography>
        </Alert>
      )}
      <Stack direction={{ xs: 'column', sm: 'row' }} justifyContent="space-between" alignItems={{ xs: 'stretch', sm: 'center' }} spacing={1} sx={{ p: { xs: 1.5, sm: 2 }, borderTop: 1, borderColor: 'divider', bgcolor: '#fcfdfc' }}>
        <Typography variant="body2" color="text.secondary">
          {t('Showing')} <strong>{totalCount === 0 ? 0 : (page - 1) * pageSize + 1}–{Math.min(page * pageSize, totalCount)}</strong> {t('of')} <strong>{totalCount}</strong> {t('orders')}
        </Typography>
        <Stack direction="row" spacing={1} justifyContent={{ xs: 'space-between', sm: 'flex-end' }}>
          <Button size="small" variant="outlined" startIcon={<ChevronLeft />} disabled={isLoading || page <= 1} aria-label={t('Previous page')} onClick={() => onPageChange(page - 1)}>{t('Previous')}</Button>
          <Button size="small" variant="outlined" endIcon={<ChevronRight />} disabled={isLoading || page >= pageCount} aria-label={t('Next page')} onClick={() => onPageChange(page + 1)}>{t('Next')}</Button>
        </Stack>
      </Stack>
      </AppPanel>
    </Stack>
  )
}

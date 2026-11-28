import { ArrowUpRight, Clock3 } from 'lucide-react'
import Avatar from '@mui/material/Avatar'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import IconButton from '@mui/material/IconButton'
import LinearProgress from '@mui/material/LinearProgress'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableContainer from '@mui/material/TableContainer'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'
import useMediaQuery from '@mui/material/useMediaQuery'
import { useTheme } from '@mui/material/styles'
import { useLanguage } from '../../languageContext'
import { formatCurrency, formatDate } from '../../lib/format'
import { initials } from '../../lib/avatar'
import { isOrderOverdue } from '../../lib/orderStatus'
import { serviceLabel } from '../../lib/serviceLabel'
import type { LaundryOrder, OrderStatus, ServiceCatalogItem } from '../../types'

export function OrdersTable({
  orders,
  onOpenOrder,
  onOpenCustomer,
  services = [],
  compact = false,
}: {
  orders: LaundryOrder[]
  onOpenOrder: (id: string) => void
  onOpenCustomer: (id: string) => void
  services?: ServiceCatalogItem[]
  compact?: boolean
}) {
  const { t, language } = useLanguage()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))
  if (isMobile) {
    return (
      <Stack spacing={1.25} sx={{ p: 1.5 }}>
        {orders.map(order => (
          <MobileOrderCard
            key={order.id}
            order={order}
            services={services}
            onOpenOrder={onOpenOrder}
            onOpenCustomer={onOpenCustomer}
          />
        ))}
      </Stack>
    )
  }

  return (
    <TableContainer component={Paper} variant="outlined" sx={{ overflowX: 'auto', borderRadius: 2, borderColor: '#e7ece8' }}>
      <Table size={compact ? 'small' : 'medium'} aria-label={t('All orders')} sx={{ minWidth: 970, '& .MuiTableCell-root': { borderColor: '#eef1ee' } }}>
        <TableHead>
          <TableRow sx={{ '& th': { bgcolor: '#f7f9f7', color: '#78857d', fontSize: 11, fontWeight: 750, letterSpacing: '.04em', textTransform: 'uppercase', whiteSpace: 'nowrap', py: 1.5 } }}>
            <TableCell>{t('Order')}</TableCell>
            <TableCell>{t('Customer')}</TableCell>
            <TableCell>{t('Work details')}</TableCell>
            <TableCell>{t('Due / pickup')}</TableCell>
            <TableCell>{t('Payment')}</TableCell>
            <TableCell>{t('Status')}</TableCell>
            <TableCell><span className="sr-only">{t('Open order')}</span></TableCell>
          </TableRow>
        </TableHead>
        <TableBody>
          {orders.map((order) => (
            <TableRow key={order.id} hover sx={{ '&:hover': { bgcolor: '#fbfdfb' }, '& td': { py: compact ? 1 : 1.75 } }}>
              <TableCell sx={{ minWidth: 125 }}>
                <Typography component="button" onClick={() => onOpenOrder(order.id)} sx={{ border: 0, bgcolor: 'transparent', color: 'primary.main', cursor: 'pointer', font: 'inherit', fontWeight: 750, '&:hover': { textDecoration: 'underline' } }}>
                  {order.orderNumber ?? order.id}
                </Typography>
                <Typography display="block" variant="caption" color="text.secondary">{formatDate(order.receivedAt, language)}</Typography>
                {order.branchName && <Typography display="block" variant="caption" color="text.secondary">{t(order.branchName)}</Typography>}
              </TableCell>
              <TableCell>
                <Stack direction="row" spacing={1.25} alignItems="center" minWidth={170}>
                  <Avatar sx={{ width: 36, height: 36, bgcolor: avatarColor(order.customerName), fontSize: 12, fontWeight: 750 }}>
                    {initials(order.customerName)}
                  </Avatar>
                  <Stack minWidth={0} spacing={0.15}>
                    <Typography component="button" onClick={() => onOpenCustomer(order.customerId)} sx={{ p: 0, textAlign: 'left', border: 0, bgcolor: 'transparent', color: 'text.primary', cursor: 'pointer', font: 'inherit', fontWeight: 650 }}>
                      {order.customerName}
                    </Typography>
                    {order.customerLocalName && <Typography variant="caption" color="text.secondary">{order.customerLocalName}</Typography>}
                    <Typography variant="caption" color="text.secondary" sx={{ fontVariantNumeric: 'tabular-nums' }}>{order.phone}</Typography>
                  </Stack>
                </Stack>
              </TableCell>
              <TableCell sx={{ minWidth: 180 }}>
                <Stack spacing={0.5}>
                  <Typography variant="body2" fontWeight={700} color="text.primary">
                    {serviceLabel(order.service, services, language, t)}
                  </Typography>
                  <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap">
                    <Chip size="small" variant="outlined" label={`${order.items} ${t('items')}`} sx={{ height: 22, borderColor: '#e6ebe7', fontSize: 11, fontWeight: 650 }} />
                    {(order.serviceLines?.length ?? 0) > 1 && (
                      <Typography variant="caption" color="text.secondary">
                        {order.serviceLines?.length} {t('services')}
                      </Typography>
                    )}
                  </Stack>
                  <Typography variant="caption" color="text.secondary">{t(order.fulfillmentMethod)}</Typography>
                </Stack>
              </TableCell>
              <TableCell sx={{ minWidth: 150 }}>
                <Stack direction="row" spacing={1} alignItems="flex-start">
                  <Clock3 size={15} color={isOrderOverdue(order) ? '#bd5149' : '#87938b'} style={{ marginTop: 2, flex: 'none' }} />
                  <Stack spacing={0.3}>
                    <Typography variant="body2" fontWeight={700} color={isOrderOverdue(order) ? 'error.main' : 'text.primary'}>
                      {formatDate(order.dueAt, language)}
                    </Typography>
                    <Typography variant="caption" color={isOrderOverdue(order) ? 'error.main' : 'text.secondary'}>
                      {isOrderOverdue(order) ? t('Past due') : order.status === 'Completed' ? t('Completed') : t('Due date')}
                    </Typography>
                  </Stack>
                </Stack>
              </TableCell>
              <TableCell sx={{ minWidth: 155 }}>
                <Stack spacing={0.65}>
                  <Stack direction="row" justifyContent="space-between" spacing={1}>
                    <Typography variant="caption" color="text.secondary">{t('Paid')} {formatCurrency(Math.min(order.paid, order.total), language)}</Typography>
                    <Typography variant="caption" fontWeight={750} color={order.total > order.paid ? 'error.main' : 'success.main'}>
                      {order.total > order.paid ? formatCurrency(order.total - order.paid, language) : t('Paid')}
                    </Typography>
                  </Stack>
                  <LinearProgress
                    variant="determinate"
                    value={order.total > 0 ? Math.min(100, Math.max(0, order.paid / order.total * 100)) : 0}
                    color={order.paid >= order.total ? 'success' : 'primary'}
                    sx={{ height: 5, borderRadius: 5, bgcolor: '#edf1ed' }}
                    aria-label={`${t('Payment progress')}: ${Math.round(order.total > 0 ? order.paid / order.total * 100 : 0)}%`}
                  />
                  <Typography variant="caption" color="text.secondary">{t('of')} {formatCurrency(order.total, language)}</Typography>
                </Stack>
              </TableCell>
              <TableCell><StatusBadge status={order.status} /></TableCell>
              <TableCell>
                <Tooltip title={t('Open order')}>
                  <IconButton size="small" aria-label={`${t('View')} ${order.orderNumber ?? order.id}`} onClick={() => onOpenOrder(order.id)} sx={{ color: 'primary.main', bgcolor: '#f0f6f1', '&:hover': { bgcolor: '#e3efe5' } }}>
                    <ArrowUpRight size={17} />
                  </IconButton>
                </Tooltip>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  )
}

function MobileOrderCard({
  order,
  services,
  onOpenOrder,
  onOpenCustomer,
}: {
  order: LaundryOrder
  services: ServiceCatalogItem[]
  onOpenOrder: (id: string) => void
  onOpenCustomer: (id: string) => void
}) {
  const { t, language } = useLanguage()
  const overdue = isOrderOverdue(order)
  const balance = Math.max(0, order.total - order.paid)
  const paidPercent = order.total > 0 ? Math.min(100, Math.max(0, order.paid / order.total * 100)) : 0

  return (
    <Paper variant="outlined" sx={{ p: 1.75, borderRadius: 2.5, borderColor: overdue ? '#efd5d2' : '#e7ece8', boxShadow: '0 2px 8px rgba(34,51,44,.035)' }}>
      <Stack spacing={1.4}>
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" spacing={1}>
          <Box>
            <Typography component="button" onClick={() => onOpenOrder(order.id)} sx={{ border: 0, p: 0, bgcolor: 'transparent', color: 'primary.main', cursor: 'pointer', font: 'inherit', fontWeight: 800, '&:hover': { textDecoration: 'underline' } }}>
              {order.orderNumber ?? order.id}
            </Typography>
            <Typography display="block" variant="caption" color="text.secondary">
              {order.branchName ? `${t(order.branchName)} · ` : ''}{formatDate(order.receivedAt, language)}
            </Typography>
          </Box>
          <StatusBadge status={order.status} />
        </Stack>

        <Stack direction="row" spacing={1.1} alignItems="center">
          <Avatar sx={{ width: 38, height: 38, bgcolor: avatarColor(order.customerName), fontSize: 12, fontWeight: 750 }}>
            {initials(order.customerName)}
          </Avatar>
          <Box sx={{ minWidth: 0 }}>
            <Typography component="button" onClick={() => onOpenCustomer(order.customerId)} sx={{ display: 'block', maxWidth: '100%', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', border: 0, p: 0, bgcolor: 'transparent', color: 'text.primary', cursor: 'pointer', font: 'inherit', fontWeight: 700, textAlign: 'left' }}>
              {order.customerName}
            </Typography>
            <Typography variant="caption" color="text.secondary">{order.phone}</Typography>
          </Box>
        </Stack>

        <Box sx={{ p: 1.25, borderRadius: 1.75, bgcolor: '#f8faf8' }}>
          <Typography variant="body2" fontWeight={700}>{serviceLabel(order.service, services, language, t)}</Typography>
          <Typography variant="caption" color="text.secondary">
            {order.items} {t('items')}{(order.serviceLines?.length ?? 0) > 1 ? ` · ${order.serviceLines?.length} ${t('services')}` : ''} · {t(order.fulfillmentMethod)}
          </Typography>
        </Box>

        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
          <Stack direction="row" spacing={0.75} alignItems="center">
            <Clock3 size={15} color={overdue ? '#bd5149' : '#87938b'} />
            <Box>
              <Typography variant="caption" display="block" fontWeight={700} color={overdue ? 'error.main' : 'text.primary'}>
                {formatDate(order.dueAt, language)}
              </Typography>
              <Typography variant="caption" color={overdue ? 'error.main' : 'text.secondary'}>
                {overdue ? t('Past due') : order.status === 'Completed' ? t('Completed') : t('Due date')}
              </Typography>
            </Box>
          </Stack>
          <Box sx={{ textAlign: 'right' }}>
            <Typography variant="body2" fontWeight={800} color={balance > 0 ? 'error.main' : 'success.main'}>
              {balance > 0 ? formatCurrency(balance, language) : t('Paid')}
            </Typography>
            <Typography variant="caption" color="text.secondary">{t('of')} {formatCurrency(order.total, language)}</Typography>
          </Box>
        </Stack>

        <LinearProgress
          variant="determinate"
          value={paidPercent}
          color={balance === 0 ? 'success' : 'primary'}
          sx={{ height: 5, borderRadius: 5, bgcolor: '#edf1ed' }}
          aria-label={`${t('Payment progress')}: ${Math.round(paidPercent)}%`}
        />
        <Button size="small" variant="outlined" onClick={() => onOpenOrder(order.id)} sx={{ alignSelf: 'stretch', borderRadius: 1.5, fontWeight: 700 }}>
          {t('View order')}
        </Button>
      </Stack>
    </Paper>
  )
}

export function StatusBadge({ status }: { status: OrderStatus }) {
  const { t } = useLanguage()
  const color = status === 'Completed' ? 'success' : status === 'Overdue' ? 'error' : status === 'Ready' ? 'info' : status === 'In progress' ? 'warning' : 'default'
  return <Chip size="small" color={color} variant={color === 'default' ? 'outlined' : 'filled'} label={t(status)} sx={{ fontWeight: 700, borderRadius: 1.5 }} />
}

function avatarColor(name: string) {
  const colors = ['#e8d9ef', '#d9eedf', '#f5dfd1', '#dce8f6', '#f4edcf', '#f1dce3']
  const index = [...name].reduce((sum, character) => sum + character.charCodeAt(0), 0) % colors.length
  return colors[index]
}

import { CalendarDays, ChevronDown, Plus } from 'lucide-react'
import { Button, Stack, Typography } from '@mui/material'
import { useLanguage } from '../../languageContext'
import type { WorkspacePage } from './WorkspaceSidebar'

interface PageHeadingProps {
  page: WorkspacePage
  title: string
  subtitle: string
  dateLabel: string
  onCreateOrder: () => void
  createDisabled?: boolean
}

export function PageHeading({
  page,
  title,
  subtitle,
  dateLabel,
  onCreateOrder,
  createDisabled = false,
}: PageHeadingProps) {
  const { t } = useLanguage()
  const canCreateOrder = page === 'Orders'

  return (
    <Stack component="section" direction={{ xs: 'column', sm: 'row' }} alignItems={{ xs: 'flex-start', sm: 'flex-end' }} justifyContent="space-between" spacing={2} sx={{ mb: { xs: 1.5, sm: 1.25 } }}>
      <Stack spacing={0.75}>
        <Typography variant="overline" color="text.secondary" fontWeight={700}>● {dateLabel}</Typography>
        <Typography variant="h4" component="h1" fontWeight={700} letterSpacing={-0.8}>{title}</Typography>
        <Typography variant="body2" color="text.secondary">{subtitle}</Typography>
      </Stack>
      <Stack direction="row" spacing={1}>
        {page === 'Overview' && (
          <Button variant="outlined" color="inherit" startIcon={<CalendarDays size={16} />} endIcon={<ChevronDown size={14} />} aria-label={t('Showing the last 7 days')}>
            {t('Last 7 days')}
          </Button>
        )}
        {canCreateOrder && (
          <Button variant="contained" startIcon={<Plus size={17} />} onClick={onCreateOrder} disabled={createDisabled}>{t('New order')}</Button>
        )}
      </Stack>
    </Stack>
  )
}

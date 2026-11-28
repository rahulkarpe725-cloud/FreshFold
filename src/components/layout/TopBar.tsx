import { Bell, ChevronRight, Menu, Search } from 'lucide-react'
import { Badge, Breadcrumbs, IconButton, InputAdornment, MenuItem, Stack, TextField, Typography } from '@mui/material'
import { useLanguage } from '../../languageContext'
import type { Language } from '../../i18n'
import type { WorkspacePage } from './WorkspaceSidebar'

interface TopBarProps {
  page: WorkspacePage
  search: string
  language: Language
  onSearchChange: (value: string) => void
  onLanguageChange: (language: Language) => void
  onOpenNavigation: () => void
  onSearchFocus: () => void
}

export function TopBar({
  page,
  search,
  language,
  onSearchChange,
  onLanguageChange,
  onOpenNavigation,
  onSearchFocus,
}: TopBarProps) {
  const { t } = useLanguage()
  const searchLabel = t(page === 'Customers' ? 'Search customers' : 'Search orders')

  return (
    <Stack
      component="header"
      direction="row"
      alignItems="center"
      justifyContent="space-between"
      sx={{ minHeight: { xs: 58, sm: 68 }, px: { xs: 1, sm: 2, md: 4 }, gap: { xs: 0.75, sm: 2 }, borderBottom: '1px solid #e9ece8', bgcolor: 'rgba(255,255,255,.92)' }}
    >
      <Stack direction="row" alignItems="center" spacing={{ xs: 0.25, sm: 2 }} sx={{ minWidth: 0 }}>
        <IconButton size="small" aria-label={t('Open navigation')} onClick={onOpenNavigation} sx={{ display: { md: 'none' }, flex: 'none' }}><Menu /></IconButton>
        <Breadcrumbs separator={<ChevronRight size={14} />} aria-label={t('Workspace')} sx={{ minWidth: 0, '& .MuiBreadcrumbs-ol': { flexWrap: 'nowrap' }, '& .MuiBreadcrumbs-li:first-of-type': { display: { xs: 'none', sm: 'flex' } } }}>
          <Typography variant="body2" color="text.secondary" noWrap>{t('Workspace')}</Typography>
          <Typography variant="body2" fontWeight={650} color="text.primary" noWrap>{t(page)}</Typography>
        </Breadcrumbs>
      </Stack>
      <Stack direction="row" alignItems="center" spacing={{ xs: 0.5, sm: 1.5 }} sx={{ minWidth: 0 }}>
        {page !== 'Services' && (
          <TextField
            size="small"
            placeholder={searchLabel}
            aria-label={searchLabel}
            value={search}
            onChange={event => onSearchChange(event.target.value)}
            onFocus={onSearchFocus}
            sx={{ width: { xs: 'clamp(82px, 27vw, 130px)', sm: 220 }, '& .MuiInputBase-root': { fontSize: { xs: 12, sm: 14 } } }}
            InputProps={{ startAdornment: <InputAdornment position="start"><Search size={17} /></InputAdornment> }}
          />
        )}
        <TextField
          select
          size="small"
          label={t('Language')}
          value={language}
          onChange={event => onLanguageChange(event.target.value === 'mr' ? 'mr' : 'en')}
          sx={{ width: { xs: 88, sm: 130 }, '& .MuiInputBase-root': { fontSize: { xs: 12, sm: 14 } }, '& .MuiInputLabel-root': { fontSize: { xs: 12, sm: 14 } } }}
        >
          <MenuItem value="en">English</MenuItem>
          <MenuItem value="mr">मराठी</MenuItem>
        </TextField>
        <IconButton aria-label={t('Notifications')} sx={{ display: { xs: 'none', sm: 'inline-flex' } }}>
          <Badge variant="dot" color="error"><Bell size={18} /></Badge>
        </IconButton>
      </Stack>
    </Stack>
  )
}

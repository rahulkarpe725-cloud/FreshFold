import { Settings2, MapPin, Shirt, Sparkles } from 'lucide-react'
import Close from '@mui/icons-material/Close'
import { Box, Drawer, List, ListItemButton, ListItemIcon, ListItemText, MenuItem, Select, Stack, Typography, useMediaQuery, useTheme } from '@mui/material'
import { useLanguage } from '../../languageContext'
import type { Branch } from '../../types'
import IconButton from '@mui/material/IconButton'

export type WorkspacePage = 'Overview' | 'Orders' | 'Customers' | 'Analytics' | 'Team' | 'Services'

const navigation = [
  { name: 'Orders' as const, icon: Shirt },
  { name: 'Services' as const, icon: Settings2 },
]

interface WorkspaceSidebarProps {
  open: boolean
  page: WorkspacePage
  selectedBranch: string
  branches: Branch[]
  onClose: () => void
  onNavigate: (page: WorkspacePage) => void
  onBranchChange: (branchId: string) => void
}

export function WorkspaceSidebar({
  open,
  page,
  selectedBranch,
  branches,
  onClose,
  onNavigate,
  onBranchChange,
}: WorkspaceSidebarProps) {
  const { t, language } = useLanguage()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('md'))

  return (
    <Drawer
      variant={isMobile ? 'temporary' : 'permanent'}
      open={isMobile ? open : true}
      onClose={onClose}
      sx={{
        width: 248,
        flexShrink: 0,
        '& .MuiDrawer-paper': {
          width: 248,
          boxSizing: 'border-box',
          p: 2,
          bgcolor: '#172a26',
          color: '#e9f1ed',
          border: 0,
        },
      }}
    >
      <Stack sx={{ height: '100%' }} spacing={3}>
        <Stack direction="row" alignItems="center" spacing={1.25} sx={{ px: 0.5, pt: 1 }}>
          <Box
            component="img"
            src="/kedarnath-logo.png"
            alt="Kedarnath Drycleaners"
            sx={{ width: 34, height: 34, flex: 'none', borderRadius: '50%', objectFit: 'cover', border: '2px solid #d7eddb' }}
          />
          <Box sx={{
            minWidth: 0,
            color: '#f7fbf8',
            fontFamily: language === 'mr' ? "'Noto Sans Devanagari', 'Nirmala UI', sans-serif" : undefined,
            fontSize: language === 'mr' ? 15 : 14,
            fontWeight: 700,
            lineHeight: language === 'mr' ? 1.45 : 1.2,
            whiteSpace: language === 'mr' ? 'nowrap' : 'normal',
          }}>
            {language === 'mr'
              ? t('Kedarnath Drycleaners').split(' ').map((word) => (
                <Typography
                  key={word}
                  component="div"
                  sx={{ font: 'inherit', lineHeight: 'inherit', letterSpacing: 0 }}
                >
                  {word}
                </Typography>
              ))
              : t('Kedarnath Drycleaners')}
          </Box>
        </Stack>

        <Box>
          <Stack direction="row" spacing={1.25} alignItems="center" sx={{ p: 1.25, border: '1px solid rgba(219,237,228,.12)', borderRadius: 2, bgcolor: 'rgba(235,248,239,.055)' }}>
            <MapPin size={18} color="#a7d6b1" />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="caption" color="#9aada4">{t('Workspace')}</Typography>
              <Select
                size="small"
                variant="standard"
                disableUnderline
                value={selectedBranch}
                onChange={(event) => onBranchChange(event.target.value)}
                inputProps={{ 'aria-label': t('Select branch') }}
                sx={{ width: '100%', color: '#f3f8f4', fontSize: 13, fontWeight: 650, '& .MuiSvgIcon-root': { color: '#98aaa2' } }}
              >
                <MenuItem value="all">{t('All branches')}</MenuItem>
                {branches.map(branch => <MenuItem value={branch.id} key={branch.id}>{t(branch.name)}</MenuItem>)}
              </Select>
            </Box>
          </Stack>
        </Box>

        <Box component="nav" aria-label={t('Main navigation')}>
          <Typography variant="overline" sx={{ px: 1.25, color: '#82988d', fontWeight: 700 }}>{t('WORKSPACE')}</Typography>
          <List disablePadding sx={{ mt: 1, display: 'grid', gap: 0.5 }}>
            {navigation.map(({ name, icon: Icon }) => (
              <ListItemButton
                key={name}
                selected={page === name}
                onClick={() => onNavigate(name)}
                sx={{
                  minHeight: 42, borderRadius: 1.5, color: '#a8bbb0',
                  '&.Mui-selected': { color: '#f1f8f2', bgcolor: '#294239' },
                  '&.Mui-selected:hover': { bgcolor: '#294239' },
                  '&:hover': { bgcolor: 'rgba(244,250,245,.07)', color: '#f4faf5' },
                }}
              >
                <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}><Icon size={18} /></ListItemIcon>
                <ListItemText primary={t(name)} primaryTypographyProps={{ fontSize: 13, fontWeight: 550 }} />
              </ListItemButton>
            ))}
          </List>
        </Box>

        <Box sx={{ flex: 1 }} />
        <Stack spacing={1.25} sx={{ p: 1.5, mb: 1, border: '1px solid rgba(212,236,218,.11)', borderRadius: 2, bgcolor: 'rgba(233,247,237,.055)' }}>
          <Sparkles size={17} color="#a5d6af" />
          <Typography variant="body2" fontWeight={650} color="#e9f3eb">{t('Small steps, brighter days.')}</Typography>
          <Typography variant="caption" color="#9bb0a4">{t('Manage daily laundry orders and payments.')}</Typography>
        </Stack>
      </Stack>
      {isMobile && <IconButton aria-label={t('Close navigation')} onClick={onClose} sx={{ position: 'absolute', top: 8, right: 8, color: 'inherit' }}><Close /></IconButton>}
    </Drawer>
  )
}

import type { ReactNode } from 'react'
import Close from '@mui/icons-material/Close'
import { Box, Dialog, DialogContent, DialogTitle, IconButton, Typography, useMediaQuery, useTheme } from '@mui/material'
import { useLanguage } from '../languageContext'

export function Modal({
  onClose,
  title,
  subtitle,
  icon,
  children,
  maxWidth = 'md',
}: {
  onClose: () => void
  title: string
  subtitle: string
  icon: ReactNode
  children: ReactNode
  maxWidth?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | false
}) {
  const { t } = useLanguage()
  const theme = useTheme()
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'))
  return (
    <Dialog
      open
      onClose={onClose}
      fullWidth
      fullScreen={isMobile}
      maxWidth={maxWidth}
      aria-labelledby="modal-title"
      aria-describedby="modal-subtitle"
      PaperProps={{ sx: { borderRadius: { xs: 0, sm: 2.5 }, maxHeight: { xs: '100%', sm: 'calc(100% - 32px)' } } }}
    >
      <DialogTitle component="div" sx={{ display: 'flex', alignItems: 'center', gap: 1.25, px: { xs: 2, sm: 3 }, py: { xs: 1.75, sm: 2 }, pr: 7 }}>
        <Box sx={{ width: 36, height: 36, borderRadius: 1.5, display: 'grid', placeItems: 'center', bgcolor: 'primary.light', color: 'primary.main', flex: 'none' }}>
          {icon}
        </Box>
        <Box minWidth={0}>
          <Typography variant="h6" component="h2" fontWeight={700}>{title}</Typography>
          <Typography id="modal-subtitle" variant="body2" color="text.secondary">{subtitle}</Typography>
        </Box>
        <IconButton aria-label={t('Close dialog')} onClick={onClose} sx={{ position: 'absolute', right: 12, top: 12 }}>
          <Close />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers sx={{ p: { xs: 1.5, sm: 3 }, overscrollBehavior: 'contain' }}>
        {children}
      </DialogContent>
    </Dialog>
  )
}

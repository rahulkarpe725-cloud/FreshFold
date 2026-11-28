import { useEffect, useState, type FormEvent } from 'react'
import Alert from '@mui/material/Alert'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Paper from '@mui/material/Paper'
import Stack from '@mui/material/Stack'
import Switch from '@mui/material/Switch'
import Typography from '@mui/material/Typography'
import { ArrowDown, ArrowUp, GripVertical, ImagePlus, Plus, Save, Tags } from 'lucide-react'
import { createService, reorderServices, updateService } from '../api/laundryApi'
import { useLanguage } from '../languageContext'
import { formatCurrency } from '../lib/format'
import type { ServiceCatalogItem } from '../types'
import { AppButton, AppGrid, AppGridItem, AppTextField } from '../components/ui/MuiComponents'

export function ServicesAdminPage({
  services,
  isLoading,
  loadError,
  onRetry,
  onServiceSaved,
}: {
  services: ServiceCatalogItem[]
  isLoading: boolean
  loadError: string
  onRetry: () => void
  onServiceSaved: (service: ServiceCatalogItem) => void
}) {
  const { t, language } = useLanguage()
  const [drafts, setDrafts] = useState<Record<string, ServiceCatalogItem>>({})
  const [name, setName] = useState('')
  const [localName, setLocalName] = useState('')
  const [pricePerItem, setPricePerItem] = useState('')
  const [createImage, setCreateImage] = useState<File | undefined>()
  const [createImagePreview, setCreateImagePreview] = useState('')
  const [draftImages, setDraftImages] = useState<Record<string, File>>({})
  const [draftPreviews, setDraftPreviews] = useState<Record<string, string>>({})
  const [savingId, setSavingId] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const [draggedId, setDraggedId] = useState<string | null>(null)
  const [orderedServices, setOrderedServices] = useState<ServiceCatalogItem[]>(services)

  useEffect(() => {
    setOrderedServices(services)
  }, [services])

  async function persistOrder(next: ServiceCatalogItem[]) {
    setOrderedServices(next)
    try {
      await reorderServices(next.map(service => service.id))
      setSuccessMessage(t('Service order saved.'))
    } catch (error) {
      setOrderedServices(services)
      setErrorMessage(error instanceof Error ? error.message : t('Unable to change service order.'))
    }
  }

  async function dropService(targetId: string) {
    if (!draggedId || draggedId === targetId) return
    const next = [...orderedServices]
    const fromIndex = next.findIndex(service => service.id === draggedId)
    const toIndex = next.findIndex(service => service.id === targetId)
    if (fromIndex < 0 || toIndex < 0) return
    const [moved] = next.splice(fromIndex, 1)
    next.splice(toIndex, 0, moved)
    void persistOrder(next)
    setDraggedId(null)
    setSuccessMessage(t('Service order saved.'))
  }

  function moveService(serviceId: string, direction: -1 | 1) {
    const next = [...orderedServices]
    const index = next.findIndex(service => service.id === serviceId)
    const target = index + direction
    if (index < 0 || target < 0 || target >= next.length) return
    const [moved] = next.splice(index, 1)
    next.splice(target, 0, moved)
    void persistOrder(next)
    setSuccessMessage(t('Service order saved.'))
  }

  function getDraft(service: ServiceCatalogItem) {
    return drafts[service.id] ?? service
  }

  function updateDraft(service: ServiceCatalogItem, changes: Partial<ServiceCatalogItem>) {
    setDrafts(current => ({
      ...current,
      [service.id]: { ...(current[service.id] ?? service), ...changes },
    }))
    setSuccessMessage('')
  }

  async function saveService(event: FormEvent<HTMLFormElement>, service: ServiceCatalogItem) {
    event.preventDefault()
    const draft = getDraft(service)
    setSavingId(service.id)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const saved = await updateService(service.id, {
        localName: draft.localName,
        pricePerItem: draft.pricePerItem,
        isActive: draft.isActive,
        image: draftImages[service.id],
      })
      onServiceSaved(saved)
      setDrafts(current => {
        const next = { ...current }
        delete next[service.id]
        return next
      })
      setDraftImages(current => {
        const next = { ...current }
        delete next[service.id]
        return next
      })
      setDraftPreviews(current => {
        const next = { ...current }
        delete next[service.id]
        return next
      })
      setSuccessMessage(t('Service saved.'))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('Unable to save service.'))
    } finally {
      setSavingId('')
    }
  }

  async function addService(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsCreating(true)
    setErrorMessage('')
    setSuccessMessage('')
    try {
      const saved = await createService({
        name: name.trim(),
        localName: localName.trim(),
        pricePerItem: Number(pricePerItem),
        image: createImage,
      })
      onServiceSaved(saved)
      setName('')
      setLocalName('')
      setPricePerItem('')
      setCreateImage(undefined)
      setCreateImagePreview('')
      setSuccessMessage(t('Service added.'))
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : t('Unable to add service.'))
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <Stack spacing={2}>
      <Paper elevation={0} sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 2 }}>
        <Box sx={{ width: 42, height: 42, display: 'grid', placeItems: 'center', borderRadius: 2, color: 'primary.main', bgcolor: 'primary.light' }}><Tags size={20} /></Box>
        <Box>
          <Typography variant="h6" component="h2" fontWeight={700}>{t('Service catalog')}</Typography>
          <Typography variant="body2" color="text.secondary">{t('Set the per-item price and optional local-language service name used throughout the order workflow.')}</Typography>
        </Box>
      </Paper>

      {isLoading && <Alert severity="info" role="status">{t('Loading services…')}</Alert>}
      {loadError && (
        <Alert severity="error" action={<AppButton color="inherit" onClick={onRetry}>{t('Retry')}</AppButton>} role="alert">{loadError}</Alert>
      )}
      {errorMessage && <Alert severity="error" role="alert">{errorMessage}</Alert>}
      {successMessage && <Alert severity="success" role="status">{successMessage}</Alert>}

      {!isLoading && !loadError && <Stack spacing={1} component="section" aria-label={t('Laundry services')}>
        {orderedServices.map((service, index) => {
          const draft = getDraft(service)
          return (
            <Paper
              component="form"
              elevation={0}
              draggable
              onDragStart={() => setDraggedId(service.id)}
              onDragOver={event => event.preventDefault()}
              onDrop={event => {
                event.preventDefault()
                void dropService(service.id)
              }}
              onDragEnd={() => setDraggedId(null)}
              sx={{ p: 1.25, opacity: draft.isActive ? 1 : 0.72, cursor: draggedId === service.id ? 'grabbing' : 'grab', borderRadius: 2, bgcolor: draggedId === service.id ? '#f3f7f4' : 'background.paper' }}
              key={service.id}
              onSubmit={event => void saveService(event, service)}
            >
              <AppGrid>
              <AppGridItem size={{ xs: 12, sm: 12, md: 3.5 }}>
                <Stack direction="row" spacing={0.75} alignItems="center">
                  <Stack spacing={0}>
                    <IconButton size="small" aria-label={t('Move up')} disabled={index === 0} onClick={() => moveService(service.id, -1)} sx={{ width: 24, height: 20 }}>
                      <ArrowUp size={14} />
                    </IconButton>
                    <IconButton size="small" aria-label={t('Move down')} disabled={index === orderedServices.length - 1} onClick={() => moveService(service.id, 1)} sx={{ width: 24, height: 20 }}>
                      <ArrowDown size={14} />
                    </IconButton>
                  </Stack>
                  <Box sx={{ cursor: 'grab', color: '#94a098', display: 'grid', placeItems: 'center' }} title={t('Drag to reorder')}><GripVertical size={18} /></Box>
                  <Box sx={{ width: 44, height: 44, flex: 'none', borderRadius: 1.5, overflow: 'hidden', bgcolor: 'grey.100', border: '1px solid', borderColor: 'divider' }}>
                    {(draftPreviews[service.id] || draft.imageUrl) && (
                      <Box component="img" src={draftPreviews[service.id] || draft.imageUrl} alt={service.name} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                    )}
                  </Box>
                  <Box sx={{ minWidth: 0 }}>
                    <Typography fontWeight={700}>{service.name}</Typography>
                    <Typography variant="caption" color="text.secondary" sx={{ display: 'block', maxWidth: 150 }} noWrap>{t('Orders keep original price.')}</Typography>
                    <Button
                      component="label"
                      size="small"
                      variant="outlined"
                      startIcon={<ImagePlus size={14} />}
                      sx={{ mt: 0.5, minHeight: 32, px: 1, fontSize: 11, whiteSpace: 'nowrap' }}
                    >
                      {t('Change image')}
                      <input
                        hidden
                        type="file"
                        accept="image/png,image/jpeg,image/webp"
                        onChange={event => {
                          const file = event.target.files?.[0]
                          if (!file) return
                          setDraftImages(current => ({ ...current, [service.id]: file }))
                          setDraftPreviews(current => ({ ...current, [service.id]: URL.createObjectURL(file) }))
                        }}
                      />
                    </Button>
                  </Box>
                </Stack>
              </AppGridItem>
              <AppGridItem size={{ xs: 12, sm: 6, md: 2.5 }}>
                <AppTextField
                  label={t('Local language name')}
                  value={draft.localName ?? ''}
                  inputProps={{ maxLength: 100 }}
                  onChange={event => updateDraft(service, { localName: event.target.value })}
                />
              </AppGridItem>
              <AppGridItem size={{ xs: 12, sm: 6, md: 2 }}>
                <AppTextField
                  type="number"
                  label={t('Price per item (₹)')}
                  inputProps={{ min: 0.01, step: 0.01, max: '9999999999.99' }}
                  value={draft.pricePerItem || ''}
                  required
                  onChange={event => updateDraft(service, { pricePerItem: Number(event.target.value) })}
                />
                <Typography variant="caption" color="text.secondary">{formatCurrency(draft.pricePerItem, language)} / {t('item')}</Typography>
              </AppGridItem>
              <AppGridItem size={{ xs: 6, sm: 6, md: 1.5 }}>
                <Stack direction="row" alignItems="center">
                <Switch
                  size="small"
                  checked={draft.isActive}
                  onChange={event => updateDraft(service, { isActive: event.target.checked })}
                />
                <Typography variant="body2">{draft.isActive ? t('Active') : t('Inactive')}</Typography>
                </Stack>
              </AppGridItem>
              <AppGridItem size={{ xs: 6, sm: 6, md: 1.5 }}>
                <AppButton fullWidth variant="outlined" type="submit" disabled={savingId !== ''} startIcon={<Save size={15} />}>
                  {savingId === service.id ? t('Saving') : t('Save')}
                </AppButton>
              </AppGridItem>
              </AppGrid>
            </Paper>
          )
        })}
      </Stack>}

      <Paper elevation={0} sx={{ p: 2.5 }}>
        <Typography variant="h6" component="h2" fontWeight={700}>{t('Add a service')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>{t('New services are immediately available for new orders.')}</Typography>
        <Box component="form" onSubmit={event => void addService(event)}>
          <AppGrid>
          <AppGridItem size={{ xs: 12, sm: 6, md: 3 }}>
            <AppTextField label={t('English name')} value={name} inputProps={{ maxLength: 50 }} required onChange={event => setName(event.target.value)} />
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6, md: 3 }}>
            <AppTextField label={t('Local language name')} value={localName} inputProps={{ maxLength: 100 }} onChange={event => setLocalName(event.target.value)} />
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6, md: 2.5 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ minHeight: 40 }}>
              {createImagePreview && (
                <Box sx={{ width: 48, height: 48, flex: 'none', borderRadius: 1.5, overflow: 'hidden', bgcolor: 'grey.100' }}>
                  <Box component="img" src={createImagePreview} alt={name || t('Service')} sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
                </Box>
              )}
              <Button
                component="label"
                size="small"
                variant="outlined"
                startIcon={<ImagePlus size={15} />}
                sx={{ minHeight: 40, flex: 1, whiteSpace: 'nowrap' }}
              >
                {t('Service image')}
                <input
                  hidden
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={event => {
                    const file = event.target.files?.[0]
                    setCreateImage(file)
                    setCreateImagePreview(file ? URL.createObjectURL(file) : '')
                  }}
                />
              </Button>
            </Stack>
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6, md: 3 }}>
            <AppTextField
              type="number"
              label={t('Price per item (₹)')}
              inputProps={{ min: 0.01, step: 0.01, max: '9999999999.99' }}
              value={pricePerItem}
              required
              onChange={event => setPricePerItem(event.target.value)}
            />
          </AppGridItem>
          <AppGridItem size={{ xs: 12, sm: 6, md: 1.5 }}>
            <AppButton fullWidth type="submit" disabled={isCreating} startIcon={<Plus size={16} />}>{isCreating ? t('Saving') : t('Add service')}</AppButton>
          </AppGridItem>
          </AppGrid>
        </Box>
      </Paper>
    </Stack>
  )
}

import type { Language } from '../i18n'
import type { ServiceCatalogItem } from '../types'

export function serviceLabel(
  service: string,
  services: ServiceCatalogItem[],
  language: Language,
  translate: (text: string) => string,
) {
  const catalogService = services.find(item => item.id === service || item.name === service)
  if (!catalogService) return translate(service)
  return language === 'mr' ? catalogService.localName || catalogService.name : catalogService.name
}

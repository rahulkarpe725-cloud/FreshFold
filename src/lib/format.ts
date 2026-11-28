import type { Language } from '../i18n'

export function formatCurrency(amount: number, language: Language) {
  return new Intl.NumberFormat(language === 'mr' ? 'mr-IN' : 'en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

export function formatDate(date: string, language: Language) {
  return new Intl.DateTimeFormat(language === 'mr' ? 'mr-IN' : 'en-IN', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZone: 'Asia/Kolkata',
  }).format(new Date(date))
}

export function getGreeting(date: Date) {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: 'Asia/Kolkata',
    }).format(date),
  )

  if (hour < 12) return 'Good morning'
  if (hour < 18) return 'Good afternoon'
  return 'Good evening'
}

export function turnaroundHours(service: string) {
  if (service === 'Dry cleaning' || service === 'Saree care') return 72
  if (service === 'Shoe cleaning') return 120
  if (service === 'Iron only' || service === 'Alterations') return 24
  return 48
}

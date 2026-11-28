import { currencyFormatter } from '@/lib/currency'

export { currencyFormat, currencySymbol, useDisplayCurrency } from '@/lib/currency'

export const currency = (value: number, maximumFractionDigits?: number) =>
  currencyFormatter(maximumFractionDigits).format(value)

export const money0 = (value: number) => currency(value, 0)

export const number = (value: number) => new Intl.NumberFormat('en-US').format(value)

export const percent = (value: number) => `${Math.round(value)}%`

export const bytes = (value: number) => {
  if (!value) return '0 GB'
  const gb = value / 1024 ** 3
  if (gb >= 1) return `${gb.toFixed(gb >= 10 ? 0 : 1)} GB`
  return `${(value / 1024 ** 2).toFixed(0)} MB`
}

export const uptime = (seconds: number) => {
  const days = Math.floor(seconds / 86400)
  const hours = Math.floor((seconds % 86400) / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  if (days) return `${days}d ${hours}h`
  if (hours) return `${hours}h ${minutes}m`
  return `${minutes}m`
}

export const clockTime = (date: Date) =>
  new Intl.DateTimeFormat('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }).format(date)

export const longDate = (date: Date) =>
  new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(date)

export const shortTime = (iso: string) => {
  const date = new Date(iso)
  const now = new Date('2026-11-26T14:35:00')
  const diff = Math.max(0, (now.getTime() - date.getTime()) / 60000)
  if (diff < 60) return `${Math.max(1, Math.round(diff))}m ago`
  if (diff < 1440) return `${Math.round(diff / 60)}h ago`
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
}

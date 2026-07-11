export function cn(...classes: Array<string | false | null | undefined>) {
  return classes.filter(Boolean).join(' ')
}

export function formatCurrency(value: number, decimals = 0) {
  const formatted = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: decimals,
    minimumFractionDigits: decimals,
  }).format(Math.round(value * 10 ** decimals) / 10 ** decimals)
  return `Rs. ${formatted}`
}

export function formatCompactCurrency(value: number) {
  if (Math.abs(value) >= 100000) return `Rs. ${(value / 100000).toFixed(1)}L`
  if (Math.abs(value) >= 1000) return `Rs. ${(value / 1000).toFixed(value >= 10000 ? 0 : 1)}k`
  return formatCurrency(value)
}

export function formatDate(date: string) {
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${date}T12:00:00`))
}

export function formatTime(date: string) {
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit' }).format(new Date(date))
}

export function roundPrice(value: number, rounding: 'exact' | '10' | '50' | '100' | '500' | '1000') {
  if (rounding === 'exact') return Math.ceil(value)
  const step = Number(rounding)
  return Math.ceil(value / step) * step
}

export function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`
}

export function readStorage<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback
  try {
    const value = window.localStorage.getItem(key)
    return value ? (JSON.parse(value) as T) : fallback
  } catch {
    return fallback
  }
}

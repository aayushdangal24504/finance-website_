import type { Product, Transaction } from '../types'
import { formatCurrency } from './utils'

export interface DateRange {
  from: string
  to: string
}

export const allTimeRange: DateRange = { from: '', to: '' }

export function isInDateRange(date: string, range: DateRange) {
  if (range.from && date < range.from) return false
  if (range.to && date > range.to) return false
  return true
}

export function filterTransactions(transactions: Transaction[], range: DateRange) {
  return transactions.filter((transaction) => isInDateRange(transaction.date, range))
}

export function presetDateRange(preset: string, now = new Date()): DateRange {
  const today = now.toISOString().slice(0, 10)
  if (preset === 'All time') return allTimeRange
  if (preset === 'Today') return { from: today, to: today }
  if (preset === 'This week') {
    const start = new Date(now)
    const day = start.getDay()
    start.setDate(start.getDate() - (day === 0 ? 6 : day - 1))
    return { from: start.toISOString().slice(0, 10), to: today }
  }
  if (preset === 'This year') return { from: `${now.getFullYear()}-01-01`, to: today }
  if (preset === 'Last month') {
    const first = new Date(now.getFullYear(), now.getMonth() - 1, 1)
    const last = new Date(now.getFullYear(), now.getMonth(), 0)
    return { from: first.toISOString().slice(0, 10), to: last.toISOString().slice(0, 10) }
  }
  return { from: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`, to: today }
}

export function dateRangeLabel(range: DateRange) {
  if (!range.from && !range.to) return 'All time'
  const format = (value: string) => new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${value}T12:00:00`))
  if (range.from === range.to) return format(range.from)
  return `${format(range.from)} — ${format(range.to)}`
}

export function dailyPerformance(transactions: Transaction[], range: DateRange) {
  const groups = new Map<string, { date: string; name: string; income: number; expense: number; profit: number }>()
  filterTransactions(transactions, range).forEach((transaction) => {
    const current = groups.get(transaction.date) ?? { date: transaction.date, name: '', income: 0, expense: 0, profit: 0 }
    if (transaction.type === 'income') current.income += transaction.amount
    else current.expense += transaction.amount
    current.profit = current.income - current.expense
    current.name = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(new Date(`${transaction.date}T12:00:00`))
    groups.set(transaction.date, current)
  })
  return Array.from(groups.values()).sort((a, b) => a.date.localeCompare(b.date))
}

const breakdownColors = ['#ee6b7a', '#9b8afb', '#f3b35b', '#6dcbb3', '#6da7ff', '#687484']

export function expenseBreakdown(transactions: Transaction[], range: DateRange) {
  const totals = new Map<string, number>()
  filterTransactions(transactions, range).filter((transaction) => transaction.type === 'expense').forEach((transaction) => totals.set(transaction.category, (totals.get(transaction.category) ?? 0) + transaction.amount))
  const total = Array.from(totals.values()).reduce((sum, value) => sum + value, 0)
  if (!total) return []
  return Array.from(totals.entries()).sort((a, b) => b[1] - a[1]).map(([name, amount], index) => ({ name, amount, value: Math.round((amount / total) * 100), color: breakdownColors[index % breakdownColors.length] }))
}

export function productProfitData(products: Product[]) {
  return [...products].sort((a, b) => b.profit - a.profit).map((product) => ({ name: product.name.length > 16 ? `${product.name.slice(0, 16)}…` : product.name, profit: product.profit, price: product.price, cost: product.cost }))
}

export function sumTransactions(transactions: Transaction[], type: 'income' | 'expense') {
  return transactions.filter((transaction) => transaction.type === type).reduce((sum, transaction) => sum + transaction.amount, 0)
}

export function largestTransaction(transactions: Transaction[], type: 'income' | 'expense') {
  return transactions.filter((transaction) => transaction.type === type).sort((a, b) => b.amount - a.amount)[0]
}

export function formatMetric(value: number) {
  return formatCurrency(value)
}

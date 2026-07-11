import type { Product, Transaction } from '../types'

export const demoTransactions: Transaction[] = [
  { id: 'txn-1', type: 'income', amount: 7800, category: 'Order', description: 'Nimble Studio · 2 bouquets', date: '2025-04-17', method: 'eSewa', notes: 'Spring collection' },
  { id: 'txn-2', type: 'expense', amount: 1240, category: 'Materials', description: 'Rose yarn · wholesale', date: '2025-04-16', method: 'Bank transfer' },
  { id: 'txn-3', type: 'income', amount: 3200, category: 'Order', description: 'Maya Shrestha · crochet bouquet', date: '2025-04-15', method: 'Cash' },
  { id: 'txn-4', type: 'expense', amount: 850, category: 'Packaging', description: 'Kraft boxes & cards', date: '2025-04-14', method: 'Card' },
  { id: 'txn-5', type: 'income', amount: 5400, category: 'Order', description: 'Studio N · 3 gift sets', date: '2025-04-12', method: 'Bank transfer' },
  { id: 'txn-6', type: 'expense', amount: 640, category: 'Shipping', description: 'Courier · Kathmandu', date: '2025-04-11', method: 'eSewa' },
  { id: 'txn-7', type: 'income', amount: 2500, category: 'Order', description: 'Aarav K. · custom bouquet', date: '2025-04-09', method: 'Cash' },
  { id: 'txn-8', type: 'expense', amount: 2200, category: 'Advertising', description: 'Instagram promotion', date: '2025-04-08', method: 'Card' },
  { id: 'txn-9', type: 'income', amount: 4600, category: 'Order', description: 'The Paper Room · 2 hampers', date: '2025-04-07', method: 'Bank transfer' },
  { id: 'txn-10', type: 'expense', amount: 480, category: 'Fuel', description: 'Delivery run', date: '2025-04-06', method: 'Cash' },
  { id: 'txn-11', type: 'income', amount: 6800, category: 'Order', description: 'Mina & Co. · event favors', date: '2025-04-05', method: 'eSewa' },
]

export const demoProducts: Product[] = [
  { id: 'prod-1', name: 'Sunset Bloom Bouquet', category: 'Bouquets', description: 'A warm, textural bouquet for slow Sundays.', image: 'https://images.unsplash.com/photo-1523438885200-e635ba2c371e?auto=format&fit=crop&w=900&q=80', price: 3850, cost: 1660, profit: 2190, margin: 57, minutes: 135, materials: [{ id: 'm1', name: 'Terracotta yarn', cost: 480, quantity: '3 balls' }, { id: 'm2', name: 'Dried florals', cost: 620, quantity: '1 set' }, { id: 'm3', name: 'Ribbon + wrap', cost: 240, quantity: '1 set' }] },
  { id: 'prod-2', name: 'Cloud Nine Gift Set', category: 'Gift sets', description: 'Soft textures and small joys, bundled together.', image: 'https://images.unsplash.com/photo-1549465220-1a8b9238cd48?auto=format&fit=crop&w=900&q=80', price: 2950, cost: 1210, profit: 1740, margin: 59, minutes: 90, materials: [{ id: 'm4', name: 'Cotton yarn', cost: 360, quantity: '2 balls' }, { id: 'm5', name: 'Gift box', cost: 420, quantity: '1 box' }] },
  { id: 'prod-3', name: 'Mini Daisy Pair', category: 'Small gifts', description: 'The tiny thank-you that always lands well.', image: 'https://images.unsplash.com/photo-1526047932273-341f2a7631f9?auto=format&fit=crop&w=900&q=80', price: 1550, cost: 550, profit: 1000, margin: 65, minutes: 50, materials: [{ id: 'm6', name: 'Yarn', cost: 220, quantity: '1 ball' }, { id: 'm7', name: 'Wrap', cost: 110, quantity: '1 set' }] },
  { id: 'prod-4', name: 'Garden Party Garland', category: 'Home decor', description: 'A playful row of blooms for the everyday wall.', image: 'https://images.unsplash.com/photo-1518882605630-8ebf8b0d63e1?auto=format&fit=crop&w=900&q=80', price: 4900, cost: 1830, profit: 3070, margin: 63, minutes: 210, materials: [{ id: 'm8', name: 'Mixed yarn', cost: 920, quantity: '6 balls' }, { id: 'm9', name: 'Wooden rod', cost: 360, quantity: '1 rod' }] },
]

export const chartData = [
  { name: '11 Apr', income: 4200, expense: 800, profit: 3400 },
  { name: '12 Apr', income: 5400, expense: 1280, profit: 4120 },
  { name: '13 Apr', income: 3100, expense: 600, profit: 2500 },
  { name: '14 Apr', income: 0, expense: 850, profit: -850 },
  { name: '15 Apr', income: 3200, expense: 420, profit: 2780 },
  { name: '16 Apr', income: 6100, expense: 1240, profit: 4860 },
  { name: '17 Apr', income: 7800, expense: 440, profit: 7360 },
]

export const expenseBreakdown = [
  { name: 'Materials', value: 42, color: '#ee6b7a' },
  { name: 'Advertising', value: 24, color: '#9b8afb' },
  { name: 'Shipping', value: 15, color: '#f3b35b' },
  { name: 'Packaging', value: 11, color: '#6dcbb3' },
  { name: 'Other', value: 8, color: '#687484' },
]

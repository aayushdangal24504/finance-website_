export type View = 'Dashboard' | 'Income' | 'Expenses' | 'Products' | 'Calculator' | 'Reports' | 'Transactions' | 'Settings'
export type TransactionType = 'income' | 'expense'
export type PaymentMethod = 'Bank transfer' | 'Cash' | 'eSewa' | 'Card'

export interface Transaction {
  id: string
  type: TransactionType
  amount: number
  category: string
  description: string
  date: string
  method?: PaymentMethod
  notes?: string
}

export interface Material {
  id: string
  name: string
  cost: number
  quantity: string
}

export interface OtherCost {
  id: string
  name: string
  cost: number
}

export interface Product {
  id: string
  name: string
  category: string
  description: string
  image: string
  price: number
  cost: number
  profit: number
  margin: number
  minutes: number
  materials: Material[]
}

export interface WorkspaceSettings {
  hourlyRate: number
  defaultMargin: number
  rounding: CalculatorState['rounding']
  currency: string
  notifications: boolean
}

export interface CalculatorState {
  name: string
  category: string
  materials: Material[]
  laborHours: number
  laborMinutes: number
  hourlyRate: number
  otherCosts: OtherCost[]
  margin: number
  units: number
  rounding: 'exact' | '10' | '50' | '100' | '500' | '1000'
}

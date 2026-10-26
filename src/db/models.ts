export type PaymentMethod = 'cash' | 'card' | 'transfer'
export type SyncStatus = 'synced' | 'pending_sync'

export interface AppSetting {
  key: string
  value: number
}

export interface Product {
  id: string
  sku: string
  name: string
  category: string
  price: number
  cost: number
  stock: number
  active: boolean
  updatedAt: string
  /** Cambio manual local aún no enviado a Supabase. */
  dirty?: boolean
}

export interface SaleItem {
  productId: string
  sku: string
  productName: string
  unitPrice: number
  quantity: number
  discountPercent: number
  subtotal: number
}

export interface Sale {
  id: string
  items: SaleItem[]
  subtotal: number
  discount: number
  taxRate: number
  tax: number
  total: number
  paymentMethod: PaymentMethod
  amountReceived: number
  change: number
  createdAt: string
  syncStatus: SyncStatus
}
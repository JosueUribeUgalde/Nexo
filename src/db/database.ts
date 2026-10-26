import Dexie, { type Table } from 'dexie'
import type { AppSetting, Product, Sale } from './models'

class NexoDatabase extends Dexie {
  products!: Table<Product, string>
  sales!: Table<Sale, string>
  settings!: Table<AppSetting, string>

  constructor() {
    super('nexopos')
    this.version(1).stores({
      products: 'id, sku, name, category',
      sales: 'id, createdAt, syncStatus, paymentMethod',
      settings: 'key',
    })
  }
}

export const database = new NexoDatabase()

const initialProducts: Product[] = [
  { id: 'prod-001', sku: '75010001', name: 'Café de la casa', category: 'Bebidas', price: 42, cost: 18, stock: 24, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
  { id: 'prod-002', sku: '75010002', name: 'Cappuccino', category: 'Bebidas', price: 58, cost: 24, stock: 18, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
  { id: 'prod-003', sku: '75010003', name: 'Té chai', category: 'Bebidas', price: 54, cost: 22, stock: 15, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
  { id: 'prod-004', sku: '75010004', name: 'Agua mineral', category: 'Bebidas', price: 32, cost: 14, stock: 30, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
  { id: 'prod-005', sku: '75010005', name: 'Croissant de mantequilla', category: 'Panadería', price: 48, cost: 20, stock: 12, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
  { id: 'prod-006', sku: '75010006', name: 'Panqué de limón', category: 'Panadería', price: 39, cost: 16, stock: 10, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
  { id: 'prod-007', sku: '75010007', name: 'Sándwich de pavo', category: 'Cocina', price: 96, cost: 43, stock: 8, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
  { id: 'prod-008', sku: '75010008', name: 'Ensalada de temporada', category: 'Cocina', price: 112, cost: 51, stock: 6, active: true, updatedAt: '2026-10-09T08:00:00.000Z' },
]

export async function initializeDatabase(): Promise<Product[]> {
  await database.open()
  if (import.meta.env.VITE_SEED_DEMO === 'true' && await database.products.count() === 0) {
    await database.products.bulkAdd(initialProducts)
  }
  if (!(await database.settings.get('taxRate'))) {
    await database.settings.put({ key: 'taxRate', value: 0.16 })
  }
  return (await database.products.toArray()).filter((product) => product.active)
}

export async function getTaxRate(): Promise<number> {
  return (await database.settings.get('taxRate'))?.value ?? 0.16
}

export async function saveTaxRate(value: number): Promise<void> {
  await database.settings.put({ key: 'taxRate', value })
}
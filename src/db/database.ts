import Dexie, { type Table } from 'dexie'
import type { AppSetting, Product, Sale } from './models'

class NexoDatabase extends Dexie {
  products!: Table<Product, string>
  sales!: Table<Sale, string>
  settings!: Table<AppSetting, string>

  constructor(name: string) {
    super(name)
    this.version(1).stores({
      products: 'id, sku, name, category',
      sales: 'id, createdAt, syncStatus, paymentMethod',
      settings: 'key',
    })
  }
}

const LEGACY_DB = 'nexopos'
const LEGACY_CLAIMED_KEY = 'nexopos.legacyClaimedBy'
const DEMO_DB = 'nexopos-demo-preview'

let activeUserId: string | null = null
let current = new NexoDatabase(LEGACY_DB)
let demoMode = false

/** Cada cuenta tiene su propia base IndexedDB; se cambia antes de renderizar las páginas. */
export function setActiveUser(userId: string | null) {
  if (userId === activeUserId && !demoMode) return
  demoMode = false
  activeUserId = userId
  current = new NexoDatabase(userId ? `${LEGACY_DB}-${userId}` : LEGACY_DB)
}

export function setDemoDatabase() {
  if (demoMode) return
  demoMode = true
  activeUserId = null
  current = new NexoDatabase(DEMO_DB)
}

// Proxy para que el resto del código siga usando `database.products`, etc.
export const database = new Proxy({} as NexoDatabase, {
  get(_target, prop) {
    const value = Reflect.get(current, prop)
    return typeof value === 'function' ? value.bind(current) : value
  },
})

/** La primera cuenta en entrar adopta los datos de la base antigua compartida (una sola vez). */
async function claimLegacyData() {
  if (!activeUserId || localStorage.getItem(LEGACY_CLAIMED_KEY)) return
  localStorage.setItem(LEGACY_CLAIMED_KEY, activeUserId)
  if (!(await Dexie.exists(LEGACY_DB))) return
  const legacy = new Dexie(LEGACY_DB)
  try {
    await legacy.open()
    const read = async <T,>(table: string) => (legacy.tables.some((t) => t.name === table) ? ((await legacy.table(table).toArray()) as T[]) : [])
    const [products, sales, settings] = await Promise.all([read<Product>('products'), read<Sale>('sales'), read<AppSetting>('settings')])
    await current.open()
    await current.transaction('rw', current.products, current.sales, current.settings, async () => {
      await current.products.bulkPut(products.map((product) => ({ ...product, dirty: true })))
      await current.sales.bulkPut(sales)
      await current.settings.bulkPut(settings)
    })
  } finally {
    legacy.close()
  }
}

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
  if (demoMode) {
    await database.transaction('rw', database.products, database.settings, async () => {
      if (!(await database.settings.get('demoInitialized'))) {
        await database.products.bulkAdd(initialProducts)
        await database.settings.put({ key: 'demoInitialized', value: 1 })
      }
    })
  } else {
    await claimLegacyData()
  }
  if (!demoMode && import.meta.env.VITE_SEED_DEMO === 'true' && await database.products.count() === 0) {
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
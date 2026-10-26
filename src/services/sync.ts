import { database } from '../db/database'
import type { Product, Sale } from '../db/models'
import { supabase } from '../lib/supabase'

const BATCH_SIZE = 50
let running = false

function saleToRow(sale: Sale) {
  return {
    id: sale.id,
    items: sale.items,
    subtotal: sale.subtotal,
    discount: sale.discount,
    tax_rate: sale.taxRate,
    tax: sale.tax,
    total: sale.total,
    payment_method: sale.paymentMethod,
    amount_received: sale.amountReceived,
    change: sale.change,
    created_at: sale.createdAt,
  }
}

function productToRow(product: Product) {
  return {
    id: product.id,
    sku: product.sku,
    name: product.name,
    category: product.category,
    price: product.price,
    cost: product.cost,
    stock: product.stock,
    active: product.active,
    updated_at: product.updatedAt,
  }
}

interface ProductRow {
  id: string
  sku: string
  name: string
  category: string
  price: number | string
  cost: number | string
  stock: number
  active: boolean
  updated_at: string
}

function rowToProduct(row: ProductRow): Product {
  return {
    id: row.id,
    sku: row.sku,
    name: row.name,
    category: row.category,
    price: Number(row.price),
    cost: Number(row.cost),
    stock: row.stock,
    active: row.active,
    updatedAt: row.updated_at,
  }
}

/** Orden: ventas pendientes, cambios locales de catálogo y, al final, catálogo remoto. */
export async function syncNow(): Promise<void> {
  if (!supabase || running || !navigator.onLine) return
  running = true
  try {
    const pendingSales = await database.sales.where('syncStatus').equals('pending_sync').toArray()
    for (let i = 0; i < pendingSales.length; i += BATCH_SIZE) {
      const batch = pendingSales.slice(i, i + BATCH_SIZE)
      const { error } = await supabase
        .from('sales')
        .upsert(batch.map(saleToRow), { onConflict: 'id', ignoreDuplicates: true })
      if (error) throw new Error(error.message)
      await database.sales.bulkUpdate(batch.map((sale) => ({ key: sale.id, changes: { syncStatus: 'synced' as const } })))
    }

    const dirtyProducts = (await database.products.toArray()).filter((product) => product.dirty)
    if (dirtyProducts.length > 0) {
      const { error } = await supabase.from('products').upsert(dirtyProducts.map(productToRow), { onConflict: 'id' })
      if (error) throw new Error(error.message)
      await database.products.bulkUpdate(dirtyProducts.map((product) => ({ key: product.id, changes: { dirty: false } })))
    }

    const { data, error } = await supabase.from('products').select('*')
    if (error) throw new Error(error.message)
    await database.transaction('rw', database.products, database.sales, async () => {
      const stillPending = await database.sales.where('syncStatus').equals('pending_sync').count()
      const stillDirty = (await database.products.toArray()).some((product) => product.dirty)
      // Una venta o edición local nueva no debe ser pisada por el catálogo remoto.
      if (stillPending > 0 || stillDirty) return
      await database.products.clear()
      await database.products.bulkPut((data as ProductRow[]).map(rowToProduct))
    })
  } finally {
    running = false
  }
}

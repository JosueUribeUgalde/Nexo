import { database } from './database'
import type { PaymentMethod, Product, Sale, SaleItem } from './models'
import type { CartItem } from '../store/useCartStore'

export const TAX_RATE = 0.16

export interface SaleTotals {
  subtotal: number
  itemDiscount: number
  orderDiscount: number
  discount: number
  taxableAmount: number
  tax: number
  total: number
}

function roundMoney(amount: number): number {
  return Math.round((amount + Number.EPSILON) * 100) / 100
}

export function calculateSaleTotals(items: CartItem[], orderDiscountPercent: number, taxRate = TAX_RATE): SaleTotals {
  const subtotal = roundMoney(items.reduce((sum, item) => sum + roundMoney(item.price * item.quantity), 0))
  const itemDiscount = roundMoney(items.reduce((sum, item) => {
    const lineSubtotal = roundMoney(item.price * item.quantity)
    return sum + roundMoney(lineSubtotal * item.discountPercent / 100)
  }, 0))
  const afterItemDiscount = Math.max(0, subtotal - itemDiscount)
  const orderDiscount = roundMoney(afterItemDiscount * orderDiscountPercent / 100)
  const discount = roundMoney(itemDiscount + orderDiscount)
  const taxableAmount = Math.max(0, subtotal - discount)
  const tax = roundMoney(taxableAmount * taxRate)

  return { subtotal, itemDiscount, orderDiscount, discount, taxableAmount, tax, total: roundMoney(taxableAmount + tax) }
}

export async function completeSale(input: {
  items: CartItem[]
  orderDiscountPercent: number
  taxRate: number
  paymentMethod: PaymentMethod
  amountReceived: number
}): Promise<Sale> {
  const taxRate = Math.max(0, Math.min(1, input.taxRate))
  const totals = calculateSaleTotals(input.items, input.orderDiscountPercent, taxRate)
  if (input.items.length === 0) throw new Error('Agrega al menos un producto a la venta.')
  if (input.paymentMethod === 'cash' && (!Number.isFinite(input.amountReceived) || input.amountReceived < totals.total)) {
    throw new Error('El monto recibido no cubre el total de la venta.')
  }

  const sale: Sale = {
    id: crypto.randomUUID(),
    items: [],
    subtotal: totals.subtotal,
    discount: totals.discount,
    taxRate,
    tax: totals.tax,
    total: totals.total,
    paymentMethod: input.paymentMethod,
    amountReceived: input.paymentMethod === 'cash' ? roundMoney(input.amountReceived) : totals.total,
    change: input.paymentMethod === 'cash' ? roundMoney(input.amountReceived - totals.total) : 0,
    createdAt: new Date().toISOString(),
    syncStatus: 'pending_sync',
  }

  await database.transaction('rw', database.products, database.sales, async () => {
    const saleItems: SaleItem[] = []
    const stockChanges: Array<{ product: Product; quantity: number }> = []

    for (const item of input.items) {
      const product = await database.products.get(item.id)
      if (!product || !product.active) throw new Error(`${item.name} ya no está disponible.`)
      if (product.stock < item.quantity) throw new Error(`Stock insuficiente para ${product.name}.`)

      const lineSubtotal = roundMoney(item.price * item.quantity * (1 - item.discountPercent / 100))
      saleItems.push({
        productId: product.id,
        sku: product.sku,
        productName: product.name,
        unitPrice: item.price,
        quantity: item.quantity,
        discountPercent: item.discountPercent,
        subtotal: lineSubtotal,
      })
      stockChanges.push({ product, quantity: item.quantity })
    }

    for (const { product, quantity } of stockChanges) {
      await database.products.update(product.id, { stock: product.stock - quantity, updatedAt: sale.createdAt })
    }

    sale.items = saleItems
    await database.sales.add(sale)
  })

  return sale
}
import { create } from 'zustand'

export interface CartItem {
  id: string
  sku: string
  name: string
  price: number
  quantity: number
  stock: number
  discountPercent: number
}

interface CartState {
  items: CartItem[]
  addItem: (item: Omit<CartItem, 'quantity' | 'discountPercent'>) => void
  removeItem: (id: string) => void
  updateQuantity: (id: string, quantity: number) => void
  setItemDiscount: (id: string, discountPercent: number) => void
  clear: () => void
  total: () => number
}

/**
 * Store global del carrito de venta actual.
 * Ejemplo de referencia para futuros stores de Zustand (inventario, sesión, etc.).
 */
export const useCartStore = create<CartState>((set, get) => ({
  items: [],

  addItem: (item) =>
    set((state) => {
      const existing = state.items.find((i) => i.id === item.id)
      if (existing) {
        if (existing.quantity >= existing.stock) return state
        return {
          items: state.items.map((i) =>
            i.id === item.id ? { ...i, quantity: i.quantity + 1 } : i,
          ),
        }
      }
      if (item.stock < 1) return state
      return { items: [...state.items, { ...item, quantity: 1, discountPercent: 0 }] }
    }),

  removeItem: (id) =>
    set((state) => ({ items: state.items.filter((i) => i.id !== id) })),

  updateQuantity: (id, quantity) =>
    set((state) => ({
      items:
        quantity <= 0
          ? state.items.filter((i) => i.id !== id)
          : state.items.map((i) => (i.id === id ? { ...i, quantity: Math.min(quantity, i.stock) } : i)),
    })),

  setItemDiscount: (id, discountPercent) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id
          ? { ...item, discountPercent: Math.max(0, Math.min(100, discountPercent)) }
          : item,
      ),
    })),

  clear: () => set({ items: [] }),

  total: () =>
    get().items.reduce((sum, item) => sum + item.price * item.quantity, 0),
}))

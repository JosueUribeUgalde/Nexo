import { useCartStore } from '../store/useCartStore'
import './VentasPage.css'

const SAMPLE_PRODUCTS = [
  { id: '1', name: 'Café americano', price: 2.5 },
  { id: '2', name: 'Croissant', price: 3.0 },
  { id: '3', name: 'Jugo natural', price: 2.0 },
]

/**
 * Pantalla principal de ventas (POS): selección de productos y carrito.
 * Sirve como ejemplo de uso del store global de Zustand (useCartStore).
 */
function VentasPage() {
  const items = useCartStore((state) => state.items)
  const addItem = useCartStore((state) => state.addItem)
  const removeItem = useCartStore((state) => state.removeItem)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const total = useCartStore((state) => state.total())

  return (
    <div className="ventas-page">
      <section className="ventas-page__products">
        <h1>Ventas</h1>
        <div className="product-grid">
          {SAMPLE_PRODUCTS.map((product) => (
            <button
              key={product.id}
              type="button"
              className="product-card"
              onClick={() => addItem(product)}
            >
              <span className="product-card__name">{product.name}</span>
              <span className="product-card__price">${product.price.toFixed(2)}</span>
            </button>
          ))}
        </div>
      </section>

      <aside className="ventas-page__cart">
        <h2>Carrito</h2>
        {items.length === 0 ? (
          <p className="cart-empty">No hay productos en el carrito.</p>
        ) : (
          <ul className="cart-list">
            {items.map((item) => (
              <li key={item.id} className="cart-item">
                <div className="cart-item__info">
                  <span>{item.name}</span>
                  <span className="cart-item__subtotal">
                    ${(item.price * item.quantity).toFixed(2)}
                  </span>
                </div>
                <div className="cart-item__controls">
                  <button type="button" onClick={() => updateQuantity(item.id, item.quantity - 1)}>
                    -
                  </button>
                  <span>{item.quantity}</span>
                  <button type="button" onClick={() => updateQuantity(item.id, item.quantity + 1)}>
                    +
                  </button>
                  <button type="button" className="cart-item__remove" onClick={() => removeItem(item.id)}>
                    ✕
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        <div className="cart-total">
          <span>Total</span>
          <strong>${total.toFixed(2)}</strong>
        </div>
      </aside>
    </div>
  )
}

export default VentasPage

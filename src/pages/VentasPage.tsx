import { useEffect, useState, type KeyboardEvent } from 'react'
import {
  ArrowLeftRight,
  Banknote,
  Boxes,
  CircleAlert,
  CircleCheck,
  CreditCard,
  Minus,
  Plus,
  Printer,
  ReceiptText,
  Search,
  Trash2,
  X,
} from 'lucide-react'
import { getTaxRate, initializeDatabase, saveTaxRate } from '../db/database'
import { calculateSaleTotals, completeSale } from '../db/sales'
import type { PaymentMethod, Product, Sale } from '../db/models'
import { useCartStore } from '../store/useCartStore'
import './VentasPage.css'

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const paymentMethods: Array<{ id: PaymentMethod; label: string; icon: typeof Banknote }> = [
  { id: 'cash', label: 'Efectivo', icon: Banknote },
  { id: 'card', label: 'Tarjeta', icon: CreditCard },
  { id: 'transfer', label: 'Transferencia', icon: ArrowLeftRight },
]

function VentasPage() {
  const items = useCartStore((state) => state.items)
  const addItem = useCartStore((state) => state.addItem)
  const removeItem = useCartStore((state) => state.removeItem)
  const updateQuantity = useCartStore((state) => state.updateQuantity)
  const setItemDiscount = useCartStore((state) => state.setItemDiscount)
  const clearCart = useCartStore((state) => state.clear)
  const [products, setProducts] = useState<Product[]>([])
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Todas')
  const [orderDiscount, setOrderDiscount] = useState(0)
  const [taxRate, setTaxRate] = useState(0.16)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash')
  const [amountReceived, setAmountReceived] = useState('')
  const [saleError, setSaleError] = useState('')
  const [databaseError, setDatabaseError] = useState('')
  const [saving, setSaving] = useState(false)
  const [lastSale, setLastSale] = useState<Sale | null>(null)

  useEffect(() => {
    let mounted = true
    Promise.all([initializeDatabase(), getTaxRate()])
      .then(([loadedProducts, loadedTaxRate]) => {
        if (!mounted) return
        setProducts(loadedProducts)
        setTaxRate(loadedTaxRate)
      })
      .catch(() => {
        if (mounted) setDatabaseError('No se pudo abrir el almacenamiento local de este dispositivo.')
      })
    return () => { mounted = false }
  }, [])

  const categories = ['Todas', ...new Set(products.map((product) => product.category))]
  const normalizedQuery = query.trim().toLocaleLowerCase('es-MX')
  const visibleProducts = products.filter((product) =>
    (category === 'Todas' || product.category === category)
      && (!normalizedQuery
        || product.name.toLocaleLowerCase('es-MX').includes(normalizedQuery)
        || product.sku.toLocaleLowerCase('es-MX').includes(normalizedQuery)),
  )
  const totals = calculateSaleTotals(items, orderDiscount, taxRate)
  const receivedValue = amountReceived.trim() === '' ? totals.total : Number(amountReceived)
  const change = Math.max(0, receivedValue - totals.total)

  function addProduct(product: Product) {
    addItem({ id: product.id, sku: product.sku, name: product.name, price: product.price, stock: product.stock })
    setSaleError('')
  }

  function handleSearchKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key !== 'Enter') return
    const code = query.trim().toLocaleLowerCase('es-MX')
    const matchedProduct = products.find((product) => product.sku.toLocaleLowerCase('es-MX') === code)
    if (matchedProduct) {
      event.preventDefault()
      addProduct(matchedProduct)
      setQuery('')
    }
  }

  async function handleTaxRateChange(value: number) {
    const nextRate = Math.max(0, Math.min(100, value)) / 100
    setTaxRate(nextRate)
    await saveTaxRate(nextRate)
  }

  async function handleCompleteSale() {
    setSaleError('')
    setSaving(true)
    try {
      const sale = await completeSale({ items, orderDiscountPercent: orderDiscount, taxRate, paymentMethod, amountReceived: receivedValue })
      setLastSale(sale)
      clearCart()
      setOrderDiscount(0)
      setAmountReceived('')
      setProducts((currentProducts) => currentProducts.map((product) => {
        const soldItem = sale.items.find((item) => item.productId === product.id)
        return soldItem
          ? { ...product, stock: product.stock - soldItem.quantity, updatedAt: sale.createdAt }
          : product
      }))
    } catch (error) {
      setSaleError(error instanceof Error ? error.message : 'No se pudo guardar la venta.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="sales-screen">
      <header className="sales-heading">
        <div>
          <p className="sales-eyebrow">PUNTO DE VENTA <span>/</span> TURNO ACTUAL</p>
          <h1>Ventas</h1>
          <p className="sales-subtitle">Busca un producto o escanea su código para empezar.</p>
        </div>
        <div className="local-badge"><span /> Guardado en este dispositivo</div>
      </header>

      {databaseError && <div className="sales-alert sales-alert--error" role="alert"><CircleAlert size={18} />{databaseError}</div>}

      <div className="sales-workspace">
        <section className="catalog-panel" aria-label="Catálogo de productos">
          <div className="catalog-toolbar">
            <label className="catalog-search">
              <Search size={19} aria-hidden="true" />
              <input aria-label="Buscar por nombre o código SKU" autoComplete="off" autoFocus onChange={(event) => setQuery(event.target.value)} onKeyDown={handleSearchKeyDown} placeholder="Nombre o código de barras" type="search" value={query} />
              <kbd>↵</kbd>
            </label>
          </div>

          <div className="category-tabs" role="group" aria-label="Filtrar por categoría">
            {categories.map((item) => <button aria-pressed={category === item} className={category === item ? 'category-tab category-tab--active' : 'category-tab'} key={item} onClick={() => setCategory(item)} type="button">{item}</button>)}
          </div>

          <div className="catalog-summary"><span>{visibleProducts.length} productos</span><span>Precios en MXN</span></div>

          {visibleProducts.length > 0 ? (
            <div className="product-grid">
              {visibleProducts.map((product, index) => (
                <button aria-label={`Agregar ${product.name}, ${currency.format(product.price)}, ${product.stock} disponibles`} className="product-card" disabled={product.stock === 0} key={product.id} onClick={() => addProduct(product)} style={{ animationDelay: `${index * 35}ms` }} type="button">
                  <span className="product-card__icon"><Boxes size={21} strokeWidth={1.7} /></span>
                  <span className="product-card__category">{product.category}</span>
                  <span className="product-card__name">{product.name}</span>
                  <span className="product-card__footer"><strong>{currency.format(product.price)}</strong><span>{product.stock} disp.</span></span>
                  <span className="product-card__add"><Plus size={17} /></span>
                </button>
              ))}
            </div>
          ) : <div className="catalog-empty"><Boxes size={28} /><p>No encontramos productos con esa búsqueda.</p></div>}
        </section>

        <aside className="checkout-panel" aria-label="Carrito y cobro">
          <div className="checkout-heading">
            <div><p className="checkout-kicker">VENTA EN CURSO</p><h2>Tu pedido</h2></div>
            <span className="item-count">{items.reduce((sum, item) => sum + item.quantity, 0)} artículos</span>
          </div>

          <div className="cart-content">
            {items.length === 0 ? (
              <div className="cart-empty"><ReceiptText size={30} strokeWidth={1.5} /><p>El carrito está vacío</p><span>Agrega productos para iniciar una venta.</span></div>
            ) : (
              <ul className="cart-list">
                {items.map((item) => (
                  <li className="cart-item" key={item.id}>
                    <div className="cart-item__top">
                      <div className="cart-item__info"><strong>{item.name}</strong><span>{currency.format(item.price)} c/u · SKU {item.sku}</span></div>
                      <button aria-label={`Quitar ${item.name}`} className="icon-button cart-remove" onClick={() => removeItem(item.id)} title="Quitar producto" type="button"><Trash2 size={17} /></button>
                    </div>
                    <div className="cart-item__bottom">
                      <div className="quantity-control" aria-label={`Cantidad de ${item.name}`}>
                        <button aria-label="Restar una unidad" disabled={item.quantity <= 1} onClick={() => updateQuantity(item.id, item.quantity - 1)} type="button"><Minus size={15} /></button>
                        <span>{item.quantity}</span>
                        <button aria-label="Agregar una unidad" disabled={item.quantity >= item.stock} onClick={() => updateQuantity(item.id, item.quantity + 1)} type="button"><Plus size={15} /></button>
                      </div>
                      <label className="item-discount">Desc. <input aria-label={`Descuento porcentual para ${item.name}`} max="100" min="0" onChange={(event) => setItemDiscount(item.id, Number(event.target.value))} type="number" value={item.discountPercent} /><span>%</span></label>
                      <strong className="cart-item__subtotal">{currency.format(item.price * item.quantity * (1 - item.discountPercent / 100))}</strong>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="checkout-settings">
            <label className="setting-row">Descuento de la venta <span><input aria-label="Descuento global porcentual" max="100" min="0" onChange={(event) => setOrderDiscount(Math.max(0, Math.min(100, Number(event.target.value))))} type="number" value={orderDiscount} /> %</span></label>
            <label className="setting-row">Impuesto <span><input aria-label="Tasa de impuesto porcentual" max="100" min="0" onChange={(event) => void handleTaxRateChange(Number(event.target.value))} type="number" value={Number((taxRate * 100).toFixed(2))} /> %</span></label>
          </div>

          <div className="sale-totals">
            <div><span>Subtotal</span><span>{currency.format(totals.subtotal)}</span></div>
            <div><span>Descuentos</span><span className="discount-value">−{currency.format(totals.discount)}</span></div>
            <div><span>Impuesto ({(taxRate * 100).toFixed(2)}%)</span><span>{currency.format(totals.tax)}</span></div>
            <div className="sale-grand-total"><strong>Total</strong><strong>{currency.format(totals.total)}</strong></div>
          </div>

          <div className="payment-section">
            <p className="payment-label">Método de pago</p>
            <div className="payment-options" role="group" aria-label="Método de pago">
              {paymentMethods.map(({ id, label, icon: Icon }) => <button aria-pressed={paymentMethod === id} className={paymentMethod === id ? 'payment-option payment-option--active' : 'payment-option'} key={id} onClick={() => setPaymentMethod(id)} type="button"><Icon size={17} />{label}</button>)}
            </div>
            {paymentMethod === 'cash' && (
              <div className="cash-fields">
                <label htmlFor="cash-received">Recibido</label>
                <div className="cash-input"><span>$</span><input id="cash-received" min="0" onChange={(event) => setAmountReceived(event.target.value)} placeholder={totals.total.toFixed(2)} step="0.01" type="number" value={amountReceived} /></div>
                <div className="change-row"><span>Cambio</span><strong>{currency.format(change)}</strong></div>
              </div>
            )}
          </div>

          {saleError && <div className="sales-alert sales-alert--error" role="alert"><CircleAlert size={17} />{saleError}</div>}
          <button className="checkout-button" disabled={items.length === 0 || saving || Boolean(databaseError) || (paymentMethod === 'cash' && receivedValue < totals.total)} onClick={() => void handleCompleteSale()} type="button"><span>{saving ? 'Guardando venta…' : 'Cobrar venta'}</span><strong>{currency.format(totals.total)}</strong></button>
          <p className="offline-note">La venta se guarda en el dispositivo, incluso sin conexión.</p>
        </aside>
      </div>

      {lastSale && (
        <div className="receipt-backdrop" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setLastSale(null) }}>
          <section aria-labelledby="receipt-title" aria-modal="true" className="receipt-dialog" role="dialog">
            <button aria-label="Cerrar comprobante" className="icon-button receipt-close" onClick={() => setLastSale(null)} type="button"><X size={20} /></button>
            <div className="receipt-print">
              <div className="receipt-success"><CircleCheck size={36} /><span>Venta guardada</span></div>
              <h2 id="receipt-title">Comprobante</h2>
              <p className="receipt-number">Folio {lastSale.id.slice(0, 8).toUpperCase()}</p>
              <p className="receipt-date">{new Date(lastSale.createdAt).toLocaleString('es-MX')}</p>
              <div className="receipt-items">{lastSale.items.map((item) => <div key={item.productId}><span>{item.quantity} × {item.productName}</span><strong>{currency.format(item.subtotal)}</strong></div>)}</div>
              <div className="receipt-total"><span>Total pagado</span><strong>{currency.format(lastSale.total)}</strong></div>
              <div className="receipt-payment"><span>{paymentMethods.find((method) => method.id === lastSale.paymentMethod)?.label}</span>{lastSale.paymentMethod === 'cash' && <span>Recibido {currency.format(lastSale.amountReceived)} · Cambio {currency.format(lastSale.change)}</span>}</div>
              <p className="receipt-sync">Pendiente de sincronización</p>
              <div className="receipt-actions"><button className="print-button" onClick={() => window.print()} type="button"><Printer size={18} /> Imprimir / Guardar PDF</button><button className="new-sale-button" onClick={() => setLastSale(null)} type="button">Nueva venta</button></div>
            </div>
          </section>
        </div>
      )}
    </div>
  )
}

export default VentasPage

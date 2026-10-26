import { useEffect, useState, type FormEvent } from 'react'
import { CircleAlert, CircleCheck, Package, Pencil, Plus, Search, X } from 'lucide-react'
import { database } from '../db/database'
import type { Product } from '../db/models'
import './InventarioPage.css'

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
type ProductForm = { sku: string; name: string; category: string; price: string; cost: string; stock: string }
const emptyForm: ProductForm = { sku: '', name: '', category: '', price: '', cost: '', stock: '' }

function InventarioPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [query, setQuery] = useState('')
  const [editing, setEditing] = useState<Product | null>(null)
  const [form, setForm] = useState<ProductForm>(emptyForm)
  const [formOpen, setFormOpen] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)

  async function loadProducts() {
    setProducts(await database.products.orderBy('name').toArray())
    setLoading(false)
  }

  useEffect(() => {
    let mounted = true
    database.products.orderBy('name').toArray()
      .then((loadedProducts) => {
        if (!mounted) return
        setProducts(loadedProducts)
        setLoading(false)
      })
      .catch(() => {
        if (!mounted) return
        setError('No se pudo abrir el inventario local.')
        setLoading(false)
      })
    return () => { mounted = false }
  }, [])

  const normalizedQuery = query.trim().toLocaleLowerCase('es-MX')
  const filteredProducts = products.filter((product) =>
    product.name.toLocaleLowerCase('es-MX').includes(normalizedQuery)
      || product.sku.toLocaleLowerCase('es-MX').includes(normalizedQuery),
  )

  function openCreateForm() {
    setEditing(null)
    setForm(emptyForm)
    setError('')
    setFormOpen(true)
  }

  function openEditForm(product: Product) {
    setEditing(product)
    setForm({ sku: product.sku, name: product.name, category: product.category, price: String(product.price), cost: String(product.cost), stock: String(product.stock) })
    setError('')
    setFormOpen(true)
  }

  async function saveProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const sku = form.sku.trim()
    const price = Number(form.price)
    const cost = Number(form.cost)
    const stock = Number(form.stock)
    if (!sku || !form.name.trim() || !form.category.trim() || ![price, cost, stock].every(Number.isFinite) || price < 0 || cost < 0 || stock < 0) {
      setError('Revisa los campos: precios y existencias deben ser números positivos.')
      return
    }

    try {
      const duplicateSku = await database.products.where('sku').equals(sku).first()
      if (duplicateSku && duplicateSku.id !== editing?.id) {
        setError('Ya existe un producto con ese SKU.')
        return
      }

      const product: Product = {
        id: editing?.id ?? crypto.randomUUID(),
        sku,
        name: form.name.trim(),
        category: form.category.trim(),
        price,
        cost,
        stock: Math.floor(stock),
        active: editing?.active ?? true,
        updatedAt: new Date().toISOString(),
        dirty: true,
      }
      await database.products.put(product)
      await loadProducts()
      setFormOpen(false)
    } catch {
      setError('No se pudo guardar el producto en este dispositivo.')
    }
  }

  async function toggleProduct(product: Product) {
    try {
      await database.products.update(product.id, { active: !product.active, updatedAt: new Date().toISOString(), dirty: true })
      await loadProducts()
    } catch {
      setError('No se pudo actualizar el estado del producto.')
    }
  }

  return (
    <section className="inventory-page">
      <header className="inventory-heading">
        <div><p className="inventory-eyebrow">CATÁLOGO LOCAL</p><h1>Inventario</h1><p>Productos, precios y existencias disponibles para la venta.</p></div>
        <button className="inventory-add" onClick={openCreateForm} type="button"><Plus size={18} /> Agregar producto</button>
      </header>

      <div className="inventory-toolbar">
        <label className="inventory-search"><Search size={18} /><input aria-label="Buscar producto por nombre o SKU" onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre o SKU" type="search" value={query} /></label>
        <span>{products.filter((product) => product.active).length} activos · {products.length} en total</span>
      </div>

      {error && <div className="sales-alert sales-alert--error" role="alert"><CircleAlert size={18} />{error}</div>}

      {loading ? <div className="inventory-empty">Cargando inventario local…</div> : filteredProducts.length ? (
        <div className="inventory-table-wrap">
          <table className="inventory-table">
            <thead><tr><th>Producto</th><th>SKU / código</th><th>Categoría</th><th>Precio</th><th>Costo</th><th>Stock</th><th>Estado</th><th><span className="visually-hidden">Acciones</span></th></tr></thead>
            <tbody>
              {filteredProducts.map((product) => (
                <tr className={product.active ? '' : 'inventory-row--inactive'} key={product.id}>
                  <td><strong>{product.name}</strong></td><td>{product.sku}</td><td>{product.category}</td><td>{currency.format(product.price)}</td><td>{currency.format(product.cost)}</td><td>{product.stock}</td>
                  <td><span className={product.active ? 'product-status product-status--active' : 'product-status'}>{product.active ? 'Activo' : 'Desactivado'}</span></td>
                  <td><div className="inventory-actions"><button aria-label={`Editar ${product.name}`} className="inventory-icon-button" onClick={() => openEditForm(product)} title="Editar" type="button"><Pencil size={17} /></button><button aria-label={product.active ? `Desactivar ${product.name}` : `Activar ${product.name}`} className="inventory-icon-button" onClick={() => void toggleProduct(product)} title={product.active ? 'Desactivar producto' : 'Activar producto'} type="button">{product.active ? <X size={18} /> : <CircleCheck size={18} />}</button></div></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : <div className="inventory-empty"><Package size={30} /><strong>No hay productos para mostrar</strong><span>Agrega uno nuevo o cambia tu búsqueda.</span></div>}

      {formOpen && (
        <div className="inventory-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setFormOpen(false) }} role="presentation">
          <section aria-labelledby="product-form-title" aria-modal="true" className="inventory-dialog" role="dialog">
            <div className="inventory-dialog__heading"><div><p className="inventory-eyebrow">CATÁLOGO</p><h2 id="product-form-title">{editing ? 'Editar producto' : 'Nuevo producto'}</h2></div><button aria-label="Cerrar formulario" className="inventory-icon-button" onClick={() => setFormOpen(false)} type="button"><X size={20} /></button></div>
            <form onSubmit={(event) => void saveProduct(event)}>
              <label>Nombre<input autoFocus maxLength={100} onChange={(event) => setForm({ ...form, name: event.target.value })} required value={form.name} /></label>
              <div className="inventory-form-row"><label>SKU / código de barras<input maxLength={64} onChange={(event) => setForm({ ...form, sku: event.target.value })} required value={form.sku} /></label><label>Categoría<input maxLength={50} onChange={(event) => setForm({ ...form, category: event.target.value })} required value={form.category} /></label></div>
              <div className="inventory-form-row"><label>Precio de venta (MXN)<input min="0" onChange={(event) => setForm({ ...form, price: event.target.value })} required step="0.01" type="number" value={form.price} /></label><label>Costo (MXN)<input min="0" onChange={(event) => setForm({ ...form, cost: event.target.value })} required step="0.01" type="number" value={form.cost} /></label></div>
              <label>Existencias<input min="0" onChange={(event) => setForm({ ...form, stock: event.target.value })} required step="1" type="number" value={form.stock} /></label>
              {error && <div className="sales-alert sales-alert--error" role="alert"><CircleAlert size={17} />{error}</div>}
              <div className="inventory-form-actions"><button className="inventory-cancel" onClick={() => setFormOpen(false)} type="button">Cancelar</button><button className="inventory-save" type="submit"><Plus size={17} />{editing ? 'Guardar cambios' : 'Crear producto'}</button></div>
            </form>
          </section>
        </div>
      )}
    </section>
  )
}

export default InventarioPage

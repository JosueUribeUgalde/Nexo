import { useEffect, useState } from 'react'
import { CalendarDays, CircleAlert, ReceiptText } from 'lucide-react'
import { database } from '../db/database'
import type { PaymentMethod, Sale, SyncStatus } from '../db/models'
import { isDemoMode } from '../lib/demo'
import './HistorialPage.css'

const currency = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN' })
const paymentLabels: Record<PaymentMethod, string> = { cash: 'Efectivo', card: 'Tarjeta', transfer: 'Transferencia' }

function HistorialPage() {
  const demo = isDemoMode()
  const [sales, setSales] = useState<Sale[]>([])
  const [date, setDate] = useState('')
  const [syncStatus, setSyncStatus] = useState<SyncStatus | 'all'>('all')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod | 'all'>('all')
  const [error, setError] = useState('')

  useEffect(() => {
    database.sales.orderBy('createdAt').reverse().toArray()
      .then(setSales)
      .catch(() => setError('No se pudo leer el historial local de ventas.'))
  }, [])

  const filteredSales = sales.filter((sale) =>
    (!date || sale.createdAt.slice(0, 10) === date)
      && (syncStatus === 'all' || sale.syncStatus === syncStatus)
      && (paymentMethod === 'all' || sale.paymentMethod === paymentMethod),
  )
  const pendingCount = filteredSales.filter((sale) => sale.syncStatus === 'pending_sync').length
  const filteredTotal = filteredSales.reduce((sum, sale) => sum + sale.total, 0)

  return (
    <section className="history-page">
      <header className="history-heading">
        <div><p className="history-eyebrow">OPERACIÓN LOCAL</p><h1>Historial de ventas</h1><p>Comprobantes disponibles en este dispositivo.</p></div>
        <div className="history-count"><ReceiptText size={18} /><span>{sales.length} ventas</span></div>
      </header>

      {error && <div className="sales-alert sales-alert--error" role="alert"><CircleAlert size={18} />{error}</div>}

      <div className="history-summary">
        <div><span>Ventas filtradas</span><strong>{filteredSales.length}</strong></div>
        <div><span>Total vendido</span><strong>{currency.format(filteredTotal)}</strong></div>
        <div><span>{demo ? 'Ventas de prueba locales' : 'Pendientes de sincronizar'}</span><strong className={!demo && pendingCount ? 'pending-count' : ''}>{demo ? filteredSales.length : pendingCount}</strong></div>
      </div>

      <div className="history-filters">
        <label><CalendarDays size={16} /><span>Fecha</span><input aria-label="Filtrar por fecha" onChange={(event) => setDate(event.target.value)} type="date" value={date} /></label>
        {!demo && <label><span>Sincronización</span><select aria-label="Filtrar por estado de sincronización" onChange={(event) => setSyncStatus(event.target.value as SyncStatus | 'all')} value={syncStatus}><option value="all">Todos los estados</option><option value="pending_sync">Pendiente</option><option value="synced">Sincronizada</option></select></label>}
        <label><span>Pago</span><select aria-label="Filtrar por método de pago" onChange={(event) => setPaymentMethod(event.target.value as PaymentMethod | 'all')} value={paymentMethod}><option value="all">Todos los métodos</option><option value="cash">Efectivo</option><option value="card">Tarjeta</option><option value="transfer">Transferencia</option></select></label>
        <button className="history-reset" onClick={() => { setDate(''); setSyncStatus('all'); setPaymentMethod('all') }} type="button">Limpiar filtros</button>
      </div>

      {filteredSales.length > 0 ? (
        <div className="history-table-wrap">
          <table className="history-table">
            <thead><tr><th>Folio / fecha</th><th>Artículos</th><th>Método</th><th>Estado</th><th className="history-money">Total</th></tr></thead>
            <tbody>
              {filteredSales.map((sale) => (
                <tr key={sale.id}>
                  <td><strong>{sale.id.slice(0, 8).toUpperCase()}</strong><span>{new Date(sale.createdAt).toLocaleString('es-MX')}</span></td>
                  <td><details className="history-detail"><summary>{sale.items.reduce((sum, item) => sum + item.quantity, 0)} artículos</summary><ul>{sale.items.map((item) => <li key={item.productId}>{item.quantity} × {item.productName}<span>{currency.format(item.subtotal)}</span></li>)}</ul></details></td>
                  <td>{paymentLabels[sale.paymentMethod]}</td>
                  <td><span className={sale.syncStatus === 'synced' ? 'sync-pill sync-pill--done' : 'sync-pill'}>{demo ? 'Solo demo' : sale.syncStatus === 'synced' ? 'Sincronizada' : 'Pendiente'}</span></td>
                  <td className="history-money"><strong>{currency.format(sale.total)}</strong></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="history-empty"><ReceiptText size={34} /><strong>{sales.length ? 'No hay ventas con estos filtros' : 'Aún no hay ventas'}</strong><span>{sales.length ? 'Prueba limpiando alguno de los filtros.' : 'Las ventas completadas aparecerán aquí, incluso sin conexión.'}</span></div>
      )}
    </section>
  )
}

export default HistorialPage
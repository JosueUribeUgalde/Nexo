import { useEffect, useState } from 'react'
import { Wifi, WifiOff } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import './MainLayout.css'

const navItems = [
  { to: '/', label: 'Ventas', end: true },
  { to: '/inventario', label: 'Inventario' },
  { to: '/historial', label: 'Historial' },
]

/**
 * Layout principal de la aplicación: barra lateral de navegación + contenido
 * de la ruta activa (Outlet). Todas las páginas se renderizan dentro de él.
 */
function MainLayout() {
  const [isOnline, setIsOnline] = useState(navigator.onLine)

  useEffect(() => {
    const updateNetworkStatus = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateNetworkStatus)
    window.addEventListener('offline', updateNetworkStatus)
    return () => {
      window.removeEventListener('online', updateNetworkStatus)
      window.removeEventListener('offline', updateNetworkStatus)
    }
  }, [])

  return (
    <div className="app-shell">
      <aside className="app-sidebar">
        <div className="app-sidebar__brand">NexoPOS</div>
        <nav className="app-sidebar__nav">
          {navItems.map(({ to, label, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                isActive ? 'app-sidebar__link app-sidebar__link--active' : 'app-sidebar__link'
              }
            >
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
      <main className="app-content">
        <div aria-live="polite" className={isOnline ? 'network-status' : 'network-status network-status--offline'}>
          {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
          <span>{isOnline ? 'En línea' : 'Sin conexión'}</span>
          <i />
          <span>{isOnline ? 'Datos locales protegidos' : 'Las ventas siguen disponibles'}</span>
        </div>
        <Outlet />
      </main>
    </div>
  )
}

export default MainLayout

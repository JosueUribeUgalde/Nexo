import { NavLink, Outlet } from 'react-router-dom'
import './MainLayout.css'

const navItems = [
  { to: '/', label: 'Ventas', end: true },
  { to: '/inventario', label: 'Inventario' },
  { to: '/reportes', label: 'Reportes' },
]

/**
 * Layout principal de la aplicación: barra lateral de navegación + contenido
 * de la ruta activa (Outlet). Todas las páginas se renderizan dentro de él.
 */
function MainLayout() {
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
        <Outlet />
      </main>
    </div>
  )
}

export default MainLayout

import { useEffect, useState } from 'react'
import { LogOut, RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useSession } from '../hooks/useSession'
import { useSync } from '../hooks/useSync'
import { supabase } from '../lib/supabase'
import { hasLocalPin, setLocalPin } from '../lib/localAccess'
import LoginPage from '../pages/LoginPage'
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
  const { session, ready, localUnlocked, unlockLocal, lock } = useSession()
  const [pinDraft, setPinDraft] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [pinMsg, setPinMsg] = useState('')
  const hasAccess = Boolean(session) || localUnlocked
  const { syncing, error: syncError, run: runSync } = useSync(Boolean(supabase && session))

  async function savePin() {
    if (!/^\d{4,8}$/.test(pinDraft)) return setPinMsg('El PIN debe tener de 4 a 8 dígitos.')
    await setLocalPin(pinDraft)
    setPinDraft('')
    setShowPin(false)
    setPinMsg('PIN guardado')
  }

  function logout() {
    lock()
    void supabase?.auth.signOut()
  }

  useEffect(() => {
    const updateNetworkStatus = () => setIsOnline(navigator.onLine)
    window.addEventListener('online', updateNetworkStatus)
    window.addEventListener('offline', updateNetworkStatus)
    return () => {
      window.removeEventListener('online', updateNetworkStatus)
      window.removeEventListener('offline', updateNetworkStatus)
    }
  }, [])

  if (!ready) return null
  if (supabase && !hasAccess) return <LoginPage onLocalUnlock={unlockLocal} />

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
        {supabase && session && (
          <button className="app-sidebar__link" onClick={() => setShowPin((value) => !value)} title={pinMsg} type="button">
            {hasLocalPin() ? 'Cambiar PIN offline' : 'Crear PIN offline'}
          </button>
        )}
        {showPin && (
          <div className="pin-setup">
            <input inputMode="numeric" maxLength={8} onChange={(event) => setPinDraft(event.target.value)} placeholder="4-8 dígitos" type="password" value={pinDraft} />
            <button onClick={() => void savePin()} type="button">OK</button>
          </div>
        )}
        {pinMsg && <small className="app-sidebar__hint">{pinMsg}</small>}
        {supabase && (
          <button className="app-sidebar__link app-sidebar__logout" onClick={logout} type="button">
            <LogOut size={16} /> Cerrar sesión
          </button>
        )}
      </aside>
      <main className="app-content">
        <div aria-live="polite" className={isOnline ? 'network-status' : 'network-status network-status--offline'}>
          {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
          <span>{isOnline ? 'En línea' : 'Sin conexión'}</span>
          <i />
          <span>{isOnline ? 'Datos locales protegidos' : 'Las ventas siguen disponibles'}</span>
          {supabase && (
            <button aria-label="Sincronizar ahora" className="sync-button" disabled={syncing || !isOnline} onClick={() => void runSync()} title={syncError || 'Sincronizar ahora'} type="button">
              <RefreshCw className={syncing ? 'spin' : ''} size={15} />
              {syncError ? 'Error de sync' : syncing ? 'Sincronizando' : 'Sincronizar'}
            </button>
          )}
        </div>
        {syncError && <div className="sales-alert sales-alert--error" role="alert">Error de sincronización: {syncError}</div>}
        <Outlet />
      </main>
    </div>
  )
}

export default MainLayout

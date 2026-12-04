import { useEffect, useState } from 'react'
import { LogOut, RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { NavLink, Outlet } from 'react-router-dom'
import { useSession } from '../hooks/useSession'
import { useSync } from '../hooks/useSync'
import { supabase } from '../lib/supabase'
import { hasLocalPin, setLocalPin, verifyLocalPin } from '../lib/localAccess'
import { initializeDatabase, setActiveUser, setDemoDatabase } from '../db/database'
import { enterDemo, exitDemo, isDemoMode } from '../lib/demo'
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
  const [demo] = useState(isDemoMode)
  const [demoReady, setDemoReady] = useState(false)
  const [demoError, setDemoError] = useState('')
  const [isOnline, setIsOnline] = useState(navigator.onLine)
  const { session, ready, localUnlocked, unlockLocal, lock, recovery, finishRecovery } = useSession()
  const [pinDraft, setPinDraft] = useState('')
  const [currentPin, setCurrentPin] = useState('')
  const [showPin, setShowPin] = useState(false)
  const [pinMsg, setPinMsg] = useState('')
  const activeUserId = session?.user.id ?? localUnlocked
  const hasAccess = Boolean(activeUserId)
  const { syncing, error: syncError, run: runSync } = useSync(Boolean(supabase && session))

  useEffect(() => {
    if (!demo) return
    let mounted = true
    setDemoDatabase()
    initializeDatabase()
      .then(() => { if (mounted) setDemoReady(true) })
      .catch(() => { if (mounted) setDemoError('No se pudo abrir el almacenamiento de la demo.') })
    return () => { mounted = false }
  }, [demo])

  async function savePin() {
    if (!activeUserId) return
    if (!/^\d{4,8}$/.test(pinDraft)) return setPinMsg('El PIN debe tener de 4 a 8 dígitos.')
    // Sin sesión en línea, cambiar el PIN exige el actual.
    if (!session && (await verifyLocalPin(activeUserId, currentPin)) !== 'ok') return setPinMsg('El PIN actual es incorrecto.')
    await setLocalPin(activeUserId, pinDraft)
    setPinDraft('')
    setCurrentPin('')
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
  if (demo && demoError) return <div className="sales-alert sales-alert--error" role="alert">{demoError} <button onClick={exitDemo} type="button">Salir de la demo</button></div>
  if (demo && !demoReady) return <div role="status">Preparando demo…</div>
  if (supabase && (recovery || !hasAccess)) {
    return <LoginPage onLocalUnlock={unlockLocal} onRecoveryDone={finishRecovery} recovery={recovery} />
  }

  // La base local cambia con la cuenta activa antes de renderizar las páginas.
  if (!demo) setActiveUser(supabase ? activeUserId : null)
  const userHasPin = !demo && activeUserId ? hasLocalPin(activeUserId) : true

  return (
    <div className="app-shell" key={activeUserId ?? 'local'}>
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
        {!supabase && !demo && (
          <button className="app-sidebar__link app-sidebar__demo" onClick={enterDemo} type="button">Probar demo</button>
        )}
        {supabase && activeUserId && (
          <button className="app-sidebar__link" onClick={() => setShowPin((value) => !value)} title={pinMsg} type="button">
            {userHasPin ? 'Cambiar PIN offline' : 'Crear PIN offline'}
          </button>
        )}
        {!userHasPin && !showPin && <small className="app-sidebar__hint">Crea un PIN para poder entrar sin internet.</small>}
        {showPin && (
          <div className="pin-setup">
            {!session && <input inputMode="numeric" maxLength={8} onChange={(event) => setCurrentPin(event.target.value)} placeholder="PIN actual" type="password" value={currentPin} />}
            <input inputMode="numeric" maxLength={8} onChange={(event) => setPinDraft(event.target.value)} placeholder="Nuevo PIN (4-8 dígitos)" type="password" value={pinDraft} />
            <button onClick={() => void savePin()} type="button">OK</button>
          </div>
        )}
        {pinMsg && <small className="app-sidebar__hint">{pinMsg}</small>}
        {supabase && (
          <button className="app-sidebar__link app-sidebar__logout" onClick={logout} type="button">
            <LogOut size={16} /> Cerrar sesión
          </button>
        )}
        {demo && (
          <button className="app-sidebar__link app-sidebar__logout" onClick={exitDemo} type="button">
            <LogOut size={16} /> Salir de la demo
          </button>
        )}
      </aside>
      <main className="app-content">
        {demo && <div className="demo-notice" role="status"><strong>Modo demo:</strong> datos de ejemplo guardados solo en este navegador; no se sincronizan con Supabase.</div>}
        <div aria-live="polite" className={isOnline ? 'network-status' : 'network-status network-status--offline'}>
          {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
          <span>{isOnline ? 'En línea' : 'Sin conexión'}</span>
          <i />
          <span>{demo ? 'Datos de ejemplo' : isOnline ? 'Datos locales protegidos' : 'Las ventas siguen disponibles'}</span>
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

import { useState, type FormEvent } from 'react'
import PasswordInput from '../components/PasswordInput'
import { supabase } from '../lib/supabase'
import { GRACE_DAYS, getPinProfiles, graceDaysLeft, verifyLocalPin } from '../lib/localAccess'
import { enterDemo } from '../lib/demo'
import './LoginPage.css'

type Mode = 'login' | 'register' | 'forgot'

interface LoginPageProps {
  onLocalUnlock: (userId: string) => void
  recovery: boolean
  onRecoveryDone: () => void
}

const OFFLINE_MSG = 'Necesitas conexión a internet para esta acción.'

function LoginPage({ onLocalUnlock, recovery, onRecoveryDone }: LoginPageProps) {
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')
  const [loading, setLoading] = useState(false)
  const pinProfiles = getPinProfiles()
  const [selectedPinUser, setSelectedPinUser] = useState('')
  const pinUserId = pinProfiles.some((item) => item.userId === selectedPinUser) ? selectedPinUser : (pinProfiles[0]?.userId ?? '')
  const pinProfile = pinProfiles.find((item) => item.userId === pinUserId)
  const canUsePin = pinProfiles.length > 0

  function switchMode(next: Mode) {
    setMode(next)
    setError('')
    setInfo('')
    setPassword('')
    setConfirm('')
  }

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setError('')
    if (!navigator.onLine) return setError(`${OFFLINE_MSG} Si ya creaste un PIN, úsalo arriba.`)
    setLoading(true)
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) {
      setError(signInError.message.toLowerCase().includes('email not confirmed')
        ? 'Confirma tu correo antes de entrar (revisa tu bandeja).'
        : 'Correo o contraseña incorrectos.')
    }
    setLoading(false)
  }

  async function handleRegister(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setError('')
    if (!navigator.onLine) return setError(OFFLINE_MSG)
    if (password !== confirm) return setError('Las contraseñas no coinciden.')
    setLoading(true)
    const { data, error: signUpError } = await supabase.auth.signUp({ email, password })
    setLoading(false)
    if (signUpError) return setError(signUpError.message)
    // Con confirmación de correo activa no hay sesión hasta confirmar.
    if (!data.session) {
      setInfo('Cuenta creada. Revisa tu correo y confirma tu cuenta para iniciar sesión.')
      setMode('login')
      setPassword('')
      setConfirm('')
    }
  }

  async function handleForgot(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setError('')
    if (!navigator.onLine) return setError(OFFLINE_MSG)
    setLoading(true)
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin })
    setLoading(false)
    if (resetError) return setError(resetError.message)
    setInfo('Si el correo existe, te enviamos un enlace para restablecer tu contraseña.')
  }

  async function handleNewPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setError('')
    if (password !== confirm) return setError('Las contraseñas no coinciden.')
    setLoading(true)
    const { error: updateError } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (updateError) return setError(updateError.message)
    onRecoveryDone()
  }

  async function handlePin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const result = await verifyLocalPin(pinUserId, pin)
    setPin('')
    if (result === 'ok') return onLocalUnlock(pinUserId)
    if (result === 'expired') setError(`Pasaron más de ${GRACE_DAYS} días sin validar en línea. Conéctate a internet e inicia sesión.`)
    else setError('PIN incorrecto.')
  }

  const feedback = (
    <>
      {error && <div className="sales-alert sales-alert--error" role="alert">{error}</div>}
      {info && <div className="login-info" role="status">{info}</div>}
    </>
  )

  if (recovery) {
    return (
      <main className="login-page">
        <form className="login-card" onSubmit={(event) => void handleNewPassword(event)}>
          <h1>NexoPOS</h1>
          <p>Elige tu nueva contraseña.</p>
          <label>Nueva contraseña<PasswordInput autoComplete="new-password" minLength={6} onChange={setPassword} value={password} /></label>
          <label>Confirmar contraseña<PasswordInput autoComplete="new-password" minLength={6} onChange={setConfirm} value={confirm} /></label>
          {feedback}
          <button disabled={loading} type="submit">{loading ? 'Guardando…' : 'Guardar contraseña'}</button>
        </form>
      </main>
    )
  }

  return (
    <main className="login-page">
      {mode === 'login' && canUsePin && (
        <form className="login-card" onSubmit={(event) => void handlePin(event)}>
          <h1>NexoPOS</h1>
          <p>Acceso rápido sin internet</p>
          {pinProfiles.length > 1 ? (
            <label>Cuenta
              <select onChange={(event) => setSelectedPinUser(event.target.value)} value={pinUserId}>
                {pinProfiles.map((item) => <option key={item.userId} value={item.userId}>{item.email}</option>)}
              </select>
            </label>
          ) : <small>{pinProfile?.email}</small>}
          <label>PIN<PasswordInput autoComplete="current-password" onChange={setPin} value={pin} /></label>
          <button type="submit">Entrar con PIN</button>
          <small>Días de acceso offline restantes: {pinProfile ? graceDaysLeft(pinProfile) : 0}</small>
        </form>
      )}

      {mode === 'login' && (
        <form className="login-card" onSubmit={(event) => void handleLogin(event)}>
          <h1>NexoPOS</h1>
          <p>Inicia sesión para sincronizar tus datos.</p>
          <label>Correo<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
          <label>Contraseña<PasswordInput autoComplete="current-password" onChange={setPassword} value={password} /></label>
          {feedback}
          <button disabled={loading} type="submit">{loading ? 'Entrando…' : 'Entrar'}</button>
          <button className="login-demo" onClick={enterDemo} type="button">Probar demo sin iniciar sesión</button>
          <small>Datos de ejemplo guardados solo en este navegador.</small>
          <div className="login-links">
            <button onClick={() => switchMode('forgot')} type="button">¿Olvidaste tu contraseña?</button>
            <button onClick={() => switchMode('register')} type="button">Crear cuenta</button>
          </div>
        </form>
      )}

      {mode === 'register' && (
        <form className="login-card" onSubmit={(event) => void handleRegister(event)}>
          <h1>Crear cuenta</h1>
          <p>Regístrate para respaldar y sincronizar tus datos.</p>
          <label>Correo<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
          <label>Contraseña<PasswordInput autoComplete="new-password" minLength={6} onChange={setPassword} value={password} /></label>
          <label>Confirmar contraseña<PasswordInput autoComplete="new-password" minLength={6} onChange={setConfirm} value={confirm} /></label>
          {feedback}
          <button disabled={loading} type="submit">{loading ? 'Creando…' : 'Crear cuenta'}</button>
          <div className="login-links"><button onClick={() => switchMode('login')} type="button">Ya tengo cuenta</button></div>
        </form>
      )}

      {mode === 'forgot' && (
        <form className="login-card" onSubmit={(event) => void handleForgot(event)}>
          <h1>Recuperar contraseña</h1>
          <p>Te enviaremos un enlace a tu correo.</p>
          <label>Correo<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
          {feedback}
          <button disabled={loading} type="submit">{loading ? 'Enviando…' : 'Enviar enlace'}</button>
          <div className="login-links"><button onClick={() => switchMode('login')} type="button">Volver al inicio de sesión</button></div>
        </form>
      )}
    </main>
  )
}

export default LoginPage

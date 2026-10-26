import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { GRACE_DAYS, getLocalProfile, graceDaysLeft, hasLocalPin, verifyLocalPin } from '../lib/localAccess'
import './LoginPage.css'

interface LoginPageProps {
  onLocalUnlock: () => void
}

function LoginPage({ onLocalUnlock }: LoginPageProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [pin, setPin] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const profile = getLocalProfile()
  const canUsePin = hasLocalPin()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!supabase) return
    setLoading(true)
    setError('')
    if (!navigator.onLine) {
      setError('Sin conexión: usa tu PIN local. Para iniciar sesión por primera vez necesitas internet.')
      setLoading(false)
      return
    }
    const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
    if (signInError) setError('Correo o contraseña incorrectos, o sin conexión.')
    setLoading(false)
  }

  async function handlePin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    const result = await verifyLocalPin(pin)
    setPin('')
    if (result === 'ok') return onLocalUnlock()
    if (result === 'expired') setError(`Pasaron más de ${GRACE_DAYS} días sin validar en línea. Conéctate a internet e inicia sesión.`)
    else setError('PIN incorrecto.')
  }

  return (
    <main className="login-page">
      {canUsePin && (
        <form className="login-card" onSubmit={(event) => void handlePin(event)}>
          <h1>NexoPOS</h1>
          <p>Acceso rápido sin internet{profile ? ` · ${profile.email}` : ''}</p>
          <label>PIN<input autoComplete="off" inputMode="numeric" minLength={4} onChange={(event) => setPin(event.target.value)} required type="password" value={pin} /></label>
          <button type="submit">Entrar con PIN</button>
          <small>Días de acceso offline restantes: {graceDaysLeft()}</small>
        </form>
      )}
      <form className="login-card" onSubmit={(event) => void handleSubmit(event)}>
        <h1>NexoPOS</h1>
        <p>Inicia sesión para sincronizar tus datos.</p>
        <label>Correo<input autoComplete="email" onChange={(event) => setEmail(event.target.value)} required type="email" value={email} /></label>
        <label>Contraseña<input autoComplete="current-password" onChange={(event) => setPassword(event.target.value)} required type="password" value={password} /></label>
        {error && <div className="sales-alert sales-alert--error" role="alert">{error}</div>}
        <button disabled={loading} type="submit">{loading ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}

export default LoginPage

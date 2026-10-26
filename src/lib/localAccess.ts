// Acceso local sin internet: perfil + PIN (hash PBKDF2) guardado en el dispositivo.
const KEY = 'nexopos.localAccess'
const UNLOCK_KEY = 'nexopos.localUnlocked'
export const GRACE_DAYS = 30
const DAY_MS = 24 * 60 * 60 * 1000

export interface LocalProfile {
  userId: string
  email: string
  lastOnlineAt: number
  pinHash?: string
  pinSalt?: string
}

const toHex = (buffer: ArrayBuffer) =>
  Array.from(new Uint8Array(buffer)).map((byte) => byte.toString(16).padStart(2, '0')).join('')

async function hashPin(pin: string, salt: string) {
  const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 150_000, salt: new TextEncoder().encode(salt) },
    material,
    256,
  )
  return toHex(bits)
}

export function getLocalProfile(): LocalProfile | null {
  try {
    const raw = localStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as LocalProfile) : null
  } catch {
    return null
  }
}

function saveProfile(profile: LocalProfile) {
  localStorage.setItem(KEY, JSON.stringify(profile))
}

/** Registra que el usuario validó con el servidor ahora (reinicia el periodo de gracia). */
export function touchOnline(userId: string, email: string) {
  const current = getLocalProfile()
  const keep = current && current.userId === userId ? current : undefined
  saveProfile({ ...keep, userId, email, lastOnlineAt: Date.now() })
}

export async function setLocalPin(pin: string) {
  const profile = getLocalProfile()
  if (!profile) throw new Error('Inicia sesión con internet antes de crear un PIN.')
  const pinSalt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  saveProfile({ ...profile, pinSalt, pinHash: await hashPin(pin, pinSalt) })
}

export function hasLocalPin() {
  return Boolean(getLocalProfile()?.pinHash)
}

export function graceDaysLeft() {
  const profile = getLocalProfile()
  if (!profile) return 0
  return Math.max(0, Math.ceil(GRACE_DAYS - (Date.now() - profile.lastOnlineAt) / DAY_MS))
}

export type PinResult = 'ok' | 'wrong' | 'expired' | 'none'

export async function verifyLocalPin(pin: string): Promise<PinResult> {
  const profile = getLocalProfile()
  if (!profile?.pinHash || !profile.pinSalt) return 'none'
  if (graceDaysLeft() <= 0) return 'expired'
  return (await hashPin(pin, profile.pinSalt)) === profile.pinHash ? 'ok' : 'wrong'
}

export const isLocallyUnlocked = () => sessionStorage.getItem(UNLOCK_KEY) === '1'
export const setLocallyUnlocked = (value: boolean) =>
  value ? sessionStorage.setItem(UNLOCK_KEY, '1') : sessionStorage.removeItem(UNLOCK_KEY)

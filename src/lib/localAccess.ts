// Acceso local sin internet: perfiles (uno por cuenta) con PIN hasheado con PBKDF2.
const KEY = 'nexopos.localProfiles'
const LEGACY_KEY = 'nexopos.localAccess'
const UNLOCK_KEY = 'nexopos.localUnlockedUser'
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

function readProfiles(): Record<string, LocalProfile> {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return JSON.parse(raw) as Record<string, LocalProfile>
    const legacy = localStorage.getItem(LEGACY_KEY)
    if (legacy) {
      const profile = JSON.parse(legacy) as LocalProfile
      return { [profile.userId]: profile }
    }
  } catch {
    // almacenamiento corrupto: se ignora
  }
  return {}
}

function writeProfiles(profiles: Record<string, LocalProfile>) {
  localStorage.setItem(KEY, JSON.stringify(profiles))
}

export const getProfiles = (): LocalProfile[] => Object.values(readProfiles())
export const getPinProfiles = (): LocalProfile[] => getProfiles().filter((profile) => profile.pinHash)
export const getLocalProfile = (userId: string): LocalProfile | null => readProfiles()[userId] ?? null
export const hasLocalPin = (userId: string) => Boolean(getLocalProfile(userId)?.pinHash)

/** Registra que la cuenta validó con el servidor ahora (reinicia el periodo de gracia). */
export function touchOnline(userId: string, email: string) {
  const profiles = readProfiles()
  writeProfiles({ ...profiles, [userId]: { ...profiles[userId], userId, email, lastOnlineAt: Date.now() } })
}

export async function setLocalPin(userId: string, pin: string) {
  const profiles = readProfiles()
  const profile = profiles[userId]
  if (!profile) throw new Error('Inicia sesión con internet antes de crear un PIN.')
  const pinSalt = toHex(crypto.getRandomValues(new Uint8Array(16)).buffer)
  writeProfiles({ ...profiles, [userId]: { ...profile, pinSalt, pinHash: await hashPin(pin, pinSalt) } })
}

export function graceDaysLeft(profile: LocalProfile) {
  return Math.max(0, Math.ceil(GRACE_DAYS - (Date.now() - profile.lastOnlineAt) / DAY_MS))
}

export type PinResult = 'ok' | 'wrong' | 'expired' | 'none'

export async function verifyLocalPin(userId: string, pin: string): Promise<PinResult> {
  const profile = getLocalProfile(userId)
  if (!profile?.pinHash || !profile.pinSalt) return 'none'
  if (graceDaysLeft(profile) <= 0) return 'expired'
  return (await hashPin(pin, profile.pinSalt)) === profile.pinHash ? 'ok' : 'wrong'
}

/** Id de la cuenta desbloqueada localmente en esta pestaña, o null. */
export const getLocalUnlockedUser = () => sessionStorage.getItem(UNLOCK_KEY)
export const setLocalUnlockedUser = (userId: string | null) =>
  userId ? sessionStorage.setItem(UNLOCK_KEY, userId) : sessionStorage.removeItem(UNLOCK_KEY)

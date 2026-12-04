const DEMO_KEY = 'nexopos.demo'

export function isDemoMode(): boolean {
  return sessionStorage.getItem(DEMO_KEY) === '1'
}

export function enterDemo(): void {
  sessionStorage.setItem(DEMO_KEY, '1')
  window.location.assign('/')
}

export function exitDemo(): void {
  sessionStorage.removeItem(DEMO_KEY)
  window.location.assign('/')
}

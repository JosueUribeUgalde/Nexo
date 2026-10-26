import { useCallback, useEffect, useState } from 'react'
import { syncNow } from '../services/sync'

const SYNC_INTERVAL_MS = 60_000

export function useSync(enabled: boolean) {
  const [syncing, setSyncing] = useState(false)
  const [error, setError] = useState('')

  const run = useCallback(async () => {
    setSyncing(true)
    try {
      await syncNow()
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo sincronizar.')
    } finally {
      setSyncing(false)
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    const start = setTimeout(() => void run(), 0)
    const interval = setInterval(() => void run(), SYNC_INTERVAL_MS)
    const onOnline = () => void run()
    window.addEventListener('online', onOnline)
    return () => {
      clearTimeout(start)
      clearInterval(interval)
      window.removeEventListener('online', onOnline)
    }
  }, [enabled, run])

  return { syncing, error, run }
}

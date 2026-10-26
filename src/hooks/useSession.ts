import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { isLocallyUnlocked, setLocallyUnlocked, touchOnline } from '../lib/localAccess'

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [localUnlocked, setLocalUnlocked] = useState(isLocallyUnlocked)

  useEffect(() => {
    if (!supabase) return
    let mounted = true
    const apply = (next: Session | null) => {
      if (!mounted) return
      setSession(next)
      if (next?.user.email && navigator.onLine) touchOnline(next.user.id, next.user.email)
    }
    supabase.auth
      .getSession()
      .then(({ data }) => apply(data.session))
      .catch(() => apply(null))
      .finally(() => mounted && setReady(true))
    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => apply(nextSession))
    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  const unlockLocal = useCallback(() => {
    setLocallyUnlocked(true)
    setLocalUnlocked(true)
  }, [])

  const lock = useCallback(() => {
    setLocallyUnlocked(false)
    setLocalUnlocked(false)
  }, [])

  return { session, ready, localUnlocked, unlockLocal, lock }
}

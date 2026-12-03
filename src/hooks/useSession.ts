import { useCallback, useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { getLocalUnlockedUser, setLocalUnlockedUser, touchOnline } from '../lib/localAccess'

export function useSession() {
  const [session, setSession] = useState<Session | null>(null)
  const [ready, setReady] = useState(!supabase)
  const [localUnlocked, setLocalUnlocked] = useState<string | null>(getLocalUnlockedUser)
  const [recovery, setRecovery] = useState(false)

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
    const { data } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') setRecovery(true)
      apply(nextSession)
    })
    return () => {
      mounted = false
      data.subscription.unsubscribe()
    }
  }, [])

  const unlockLocal = useCallback((userId: string) => {
    setLocalUnlockedUser(userId)
    setLocalUnlocked(userId)
  }, [])

  const lock = useCallback(() => {
    setLocalUnlockedUser(null)
    setLocalUnlocked(null)
  }, [])

  const finishRecovery = useCallback(() => setRecovery(false), [])

  return { session, ready, localUnlocked, unlockLocal, lock, recovery, finishRecovery }
}

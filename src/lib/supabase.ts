import { createClient } from '@supabase/supabase-js'
import { isDemoMode } from './demo'

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// null cuando faltan las variables: la app sigue funcionando solo en modo local.
export const supabase = !isDemoMode() && url && anonKey ? createClient(url, anonKey) : null

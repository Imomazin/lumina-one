import {createContext,useContext} from 'react'
import {createClient,type User,type Session} from '@supabase/supabase-js'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
export const cloudConfigured = Boolean(supabaseUrl && publishableKey)
// Without configuration the client points at a reserved .invalid host that never resolves, and reads no session
// from the URL or storage, so nothing can reach a third-party host and no guest session can be simulated.
export const supabase = cloudConfigured
  ? createClient(supabaseUrl!, publishableKey!)
  : createClient('https://unconfigured.invalid', 'unconfigured', { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } })

interface AuthContextType {
  user: User | null
  session: Session | null
  loading: boolean
  signInWithEmail: (email: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

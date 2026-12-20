import {createContext,useContext} from 'react'
import {createClient,type SupabaseClient,type User,type Session} from '@supabase/supabase-js'
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || import.meta.env.VITE_SUPABASE_ANON_KEY
export const cloudConfigured = Boolean(supabaseUrl && publishableKey)
export const supabase: SupabaseClient = createClient(supabaseUrl || 'https://placeholder.supabase.co', publishableKey || 'placeholder-key')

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

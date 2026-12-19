import { createContext, useContext, useState, useEffect, type ReactNode } from 'react'
import { createClient, type SupabaseClient, type User, type Session } from '@supabase/supabase-js'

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

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(cloudConfigured)

  useEffect(() => {
    if (!cloudConfigured) return
    let active = true
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, next) => {
      if (active) { setSession(next); setLoading(false) }
    })
    void supabase.auth.getSession().then(({ data, error }) => {
      if (active) { if(!error) setSession(data.session); setLoading(false) }
    }).catch(() => { if(active) setLoading(false) })
    return () => { active = false; subscription.unsubscribe() }
  }, [])

  const signInWithEmail = async (email: string) => {
    if (!cloudConfigured) throw new Error('Cloud sign-in is unavailable in this deployment. Explore as a guest or use the main Lumina ONE site.')
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: window.location.origin + '/app/enterprise-workspace' },
    })
    if (error) throw error
  }

  const signOut = async () => {
    if (cloudConfigured) {
      const { error } = await supabase.auth.signOut({ scope: 'local' })
      if (error) { await supabase.auth.signOut({ scope: 'local' }); }
    }
    setSession(null)
    window.location.href = '/'
  }

  return <AuthContext.Provider value={{ user: session?.user ?? null, session, loading, signInWithEmail, signOut }}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) throw new Error('useAuth must be used within an AuthProvider')
  return context
}

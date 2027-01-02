import { useState, useEffect, type ReactNode } from 'react'
import { type Session } from '@supabase/supabase-js'
import {AuthContext,cloudConfigured,supabase} from './AuthContextData'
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


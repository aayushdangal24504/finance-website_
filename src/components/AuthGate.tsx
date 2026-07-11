import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import App from '../App'
import { supabase } from '../lib/supabase'
import AuthScreen from './AuthScreen'

export default function AuthGate() {
  // The out-of-the-box experience stays useful in demo mode. Adding Supabase env
  // vars switches the shell to a real persistent session automatically.
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))

  useEffect(() => {
    if (!supabase) return
    let mounted = true
    supabase.auth.getSession().then(({ data }) => {
      if (mounted) {
        setSession(data.session)
        setLoading(false)
      }
    })
    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      setLoading(false)
    })
    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [])

  if (!supabase && import.meta.env.PROD) return <div className="auth-loading"><div className="auth-config-card"><div className="auth-icon">!</div><h2>Connect your workspace</h2><p>Add <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code> to your Vercel environment before opening the production app.</p></div></div>
  if (!supabase) return <App />
  if (loading) return <div className="auth-loading"><div className="loading-orbit" /><span>Opening your studio...</span></div>
  return session ? <App /> : <AuthScreen />
}

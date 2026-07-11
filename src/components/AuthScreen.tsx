import { useState } from 'react'
import { ArrowRight, Check, Eye, EyeOff, KeyRound, Mail, Sparkles } from 'lucide-react'
import { supabase } from '../lib/supabase'

async function withTimeout<T>(promise: Promise<T>, milliseconds: number) {
  let timeoutId: number | undefined
  const timeout = new Promise<T>((_, reject) => {
    timeoutId = window.setTimeout(() => reject(new Error('The request is taking longer than expected. Check your Supabase connection and try again.')), milliseconds)
  })
  try {
    return await Promise.race([promise, timeout])
  } finally {
    if (timeoutId) window.clearTimeout(timeoutId)
  }
}

export default function AuthScreen() {
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [forgot, setForgot] = useState(false)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const submit = async () => {
    if (!supabase) return
    setBusy(true); setError(''); setMessage('')
    try {
      const request = (forgot
        ? supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` })
        : mode === 'signin'
          ? supabase.auth.signInWithPassword({ email, password })
          : supabase.auth.signUp({ email, password, options: { data: { full_name: email.split('@')[0] } } })) as Promise<{ error: { message: string } | null }>
      const result = await withTimeout(request, 15000)
      if (result.error) setError(result.error.message)
      else setMessage(forgot ? 'Check your inbox for a reset link.' : mode === 'signup' ? 'Your workspace is ready.' : '')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not connect to Supabase. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  const google = async () => {
    if (!supabase) return
    setBusy(true); setError('')
    const { error: authError } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin } })
    if (authError) { setError(authError.message); setBusy(false) }
  }

  return <main className="auth-shell"><div className="auth-art"><div className="auth-brand"><div className="brand-mark"><span /><span /><span /></div><span>loom</span></div><div className="auth-art-copy"><div className="eyebrow">A calmer way to run your studio</div><h1>Make beautiful things.<br /><em>Know their worth.</em></h1><p>One quiet workspace for your money, your products, and the little business you are building.</p><div className="auth-proof"><span><Check size={13} />Live pricing</span><span><Check size={13} />Simple finances</span><span><Check size={13} />Yours alone</span></div></div><div className="auth-art-orb orb-one" /><div className="auth-art-orb orb-two" /><div className="auth-art-card"><Sparkles size={15} /><span>This month’s note</span><strong>You are 18.4% up</strong><small>Keep going, gently.</small></div></div><section className="auth-form-side"><div className="auth-form-wrap"><div className="auth-mobile-brand"><div className="brand-mark"><span /><span /><span /></div><span>loom</span></div><div className="auth-form-header"><div className="auth-icon"><KeyRound size={17} /></div><div><div className="eyebrow">Welcome to loom</div><h2>{forgot ? 'Reset your password' : mode === 'signin' ? 'Good to see you.' : 'Make room for growth.'}</h2><p>{forgot ? 'We’ll send a secure reset link to your inbox.' : mode === 'signin' ? 'Your studio is waiting.' : 'Start your free workspace in a minute.'}</p></div></div>{error && <div className="auth-error">{error}</div>}{message && <div className="auth-message">{message}</div>}{!forgot && <button className="google-button" onClick={google} disabled={busy}><span className="google-g">G</span>Continue with Google</button>} {!forgot && <div className="auth-divider"><span>or continue with email</span></div>}<div className="auth-fields"><label className="field"><span>Email address</span><div className="auth-input"><Mail size={15} /><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" /></div></label>{!forgot && <label className="field"><span>Password</span><div className="auth-input"><KeyRound size={15} /><input type={showPassword ? 'text' : 'password'} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" /><button onClick={() => setShowPassword(!showPassword)}>{showPassword ? <EyeOff size={15} /> : <Eye size={15} />}</button></div></label>}</div><button className="auth-submit" disabled={busy || !email || (!forgot && !password)} onClick={submit}>{busy ? 'One moment...' : forgot ? 'Send reset link' : mode === 'signin' ? 'Sign in' : 'Create workspace'}<ArrowRight size={16} /></button>{mode === 'signin' && !forgot && <button className="forgot-button" onClick={() => setForgot(true)}>Forgot password?</button>}<div className="auth-switch">{forgot ? <><span>Remembered it?</span><button onClick={() => setForgot(false)}>Back to sign in</button></> : <><span>{mode === 'signin' ? 'New to loom?' : 'Already have a workspace?'}</span><button onClick={() => setMode(mode === 'signin' ? 'signup' : 'signin')}>{mode === 'signin' ? 'Create one' : 'Sign in'}</button></>}</div><small className="auth-legal">By continuing, you agree to loom’s Terms and Privacy Policy.</small></div></section></main>
}

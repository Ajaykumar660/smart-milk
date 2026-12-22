import { getSupabase } from './supabaseClient'

export interface CloudUser {
  id: string
  email: string
}

export type AuthListener = (user: CloudUser | null) => void

const listeners = new Set<AuthListener>()
let unsubscribeAuth: (() => void) | null = null

export async function getCurrentUser(): Promise<CloudUser | null> {
  const supabase = await getSupabase()
  const { data } = await supabase.auth.getSession()
  const u = data.session?.user
  return u ? { id: u.id, email: u.email ?? '' } : null
}

export async function signUp(email: string, password: string): Promise<CloudUser> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.auth.signUp({ email, password })
  if (error) throw new Error(friendly(error))
  const u = data.user
  if (!u) throw new Error('Sign-up succeeded but no user was returned. Check your email for a confirmation link.')
  return { id: u.id, email: u.email ?? email }
}

export async function signIn(email: string, password: string): Promise<CloudUser> {
  const supabase = await getSupabase()
  const { data, error } = await supabase.auth.signInWithPassword({ email, password })
  if (error) throw new Error(friendly(error))
  const u = data.user!
  return { id: u.id, email: u.email ?? email }
}

export async function signOut(): Promise<void> {
  const supabase = await getSupabase()
  await supabase.auth.signOut()
  notify(null)
}

export async function initAuthListener(): Promise<void> {
  if (unsubscribeAuth) return
  const supabase = await getSupabase()
  const { data } = supabase.auth.onAuthStateChange((_event, session) => {
    const u = session?.user
    notify(u ? { id: u.id, email: u.email ?? '' } : null)
  })
  unsubscribeAuth = () => data.subscription.unsubscribe()
}

export function onAuthChange(listener: AuthListener): () => void {
  listeners.add(listener)
  return () => listeners.delete(listener)
}

function notify(user: CloudUser | null) {
  listeners.forEach(l => l(user))
}

function friendly(err: { message: string }): string {
  const m = err.message || 'Unknown error'
  if (/invalid login credentials/i.test(m)) return 'Wrong email or password.'
  if (/already registered/i.test(m)) return 'This email is already registered. Try signing in.'
  if (/at least 6 characters/i.test(m)) return 'Password must be at least 6 characters.'
  if (/failed to fetch|network/i.test(m)) return 'No internet connection. Cloud features need internet.'
  if (/email not confirmed/i.test(m)) return 'Please confirm your email first (check your inbox).'
  return m
}
